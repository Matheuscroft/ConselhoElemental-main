import test,{before,after} from 'node:test';
import { grantXp } from '../support/grant-xp.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {webcrypto,randomUUID} from 'node:crypto';
import {createAccountDatabase,userQuery} from './load-account-db.mjs';
import {fixture} from './load-progress.mjs';
import {rpcSql,accountRows,draftTitles} from '../support/account-rpc.mjs';

// The account live sync, one record at a time (ADR-005, stage 4), on the same SQL as the server.
// Each test device is linked by the previous version (the single archive) and moves to rows on its first sync.
const bundled=await build({stdin:{contents:`export * from './src/lib/backup/account-live-sync';export * from './src/lib/backup/account-binding';export * from './src/lib/backup/account-intent';export * from './src/lib/backup/account-transport';export * from './src/lib/backup/account-transfer';export * from './src/lib/backup/workspace-preview';export * from './src/lib/backup/progress-startup';export * from './src/lib/backup/progress-mode';export * from './src/lib/backup/account-sync-base';export * from './src/lib/backup/unite-account-progress';export * from './src/lib/backup/account-switch';export * from './src/lib/sync/record-sync';export * from './src/lib/sync/sync-transport';export { createProgressBackup } from './src/lib/backup/progress-backup';export { validateStoredProgress } from './src/lib/backup/stored-progress';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,metafile:true,alias:{'@':`${process.cwd()}/src`},logLevel:'silent'});
function realm(){const mod={exports:{}};new Function('require','module','exports','crypto',bundled.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports,webcrypto);return mod.exports;}
let db;before(async()=>{db=await createAccountDatabase();});after(async()=>{await db?.close();});
async function setup(){
 const api=realm(),local=fixture(),origin='http://fixture.test',uid=randomUUID();await db.query('insert into auth.users(id) values($1)',[uid]);local.core.getState().addDraft('Arquivo original','');grantXp(local.core, 7, 'ar');
 const calls=[],writes=[];let identity=uid,exclusive=true,disposed=0,hook=async()=>{},writeHook=()=>{};
 const storage={getItem:k=>local.memory.get(k)??null,setItem:(k,v)=>{writeHook('before',k);local.memory.set(k,v);writes.push(k);writeHook('after',k);},removeItem:k=>{writeHook('before',k);local.memory.delete(k);writes.push(k);writeHook('after',k);}};
 const client={auth:{getUser:async()=>({data:{user:identity?{id:identity}:null},error:null})},rpc(name,args){return(async()=>{calls.push({name,args});const {sql,params}=rpcSql(name,args);
 try{await hook('before',name,args);const result=await userQuery(db,identity,sql,params);await hook('after',name,args);return {data:result.rows[0].value,error:null};}catch(e){return {data:null,error:{message:e.message}};}})();}};
 const transport=()=>api.createAccountTransport(client,{expectedUserId:uid,currentUserId:()=>identity,isCurrent:()=>true});
 const ctx={origin,storage:()=>storage,locks:{request:async(_,__,fn)=>fn({})},otherTabsClosed:true,isCurrent:()=>true};
 // Linked by the previous version: the whole progress went to the single archive.
 const copy=await api.createWorkspaceSafetyCopy(storage,origin),sent=await api.beginAccountTransfer(ctx,{baseline:copy.baseline,previousCopy:copy.text,allProfilesConfirmed:true,userId:uid},transport());await api.finishAccountTransferLocally(ctx,{raw:sent.raw,localUseConfirmed:true,bindAccountConfirmed:true},transport());
 calls.length=0;writes.length=0;
 const options={origin,storage,isExclusive:()=>exclusive,schedule:()=>()=>{},session:{client,userId:uid,bindingRaw:storage.getItem(api.ACCOUNT_BINDING_KEY),allProfilesConfirmed:true,dispose(){disposed++;}}};
 return {api,local,origin,uid,storage,calls,writes,options,ctx,transport,client,records:()=>api.createSyncTransport(client,uid),live:()=>api.createLiveAccountSync(options),hook(fn){hook=fn;},writeHook(fn){writeHook=fn;},identity(v){identity=v;},exclusive(v){exclusive=v;},get disposed(){return disposed;}};
}
const domain=f=>[f.storage.getItem(f.local.STORE_KEYS.core),f.storage.getItem(f.local.STORE_KEYS.fitness)];
const pushes=f=>f.calls.filter(c=>c.name==='sync_push').length;
const sentRows=f=>f.calls.filter(c=>c.name==='sync_push').reduce((n,c)=>n+c.args.p_changes.length,0);
const archiveCommits=f=>f.calls.filter(c=>c.name==='progress_account_commit').length;
const rows=f=>accountRows(db,f.uid);
/** The first sync of a device linked by the previous version: everything goes up once, as rows. */
async function cutover(f){const live=f.live();await live.flush();assert.equal(live.getSnapshot().status,'saved');live.stop();f.calls.length=0;f.writes.length=0;}

test('absent lease or consent refuse construction; the first sync sends everything once as rows, the next sends nothing',async()=>{
 const f=await setup();f.exclusive(false);assert.throws(f.live,/exclusiva/);f.exclusive(true);assert.throws(()=>f.api.createLiveAccountSync({...f.options,session:{...f.options.session,allProfilesConfirmed:false}}),/Confirme/);
 const before=domain(f),live=f.live();await live.flush();assert.equal(live.getSnapshot().status,'saved');
 assert.equal(pushes(f),1);assert.deepEqual(draftTitles(await rows(f)),['Arquivo original']);assert.ok((await rows(f)).some(r=>r.table==='profile'));
 assert.deepEqual(domain(f),before,'the progress here is not rewritten');assert.equal(archiveCommits(f),0,'the single archive is no longer written');
 await live.flush();assert.equal(pushes(f),1,'nothing new to send');live.stop();live.stop();assert.equal(f.disposed,1);
});

test('a live save sends only the records that changed and keeps the exact bytes here',async()=>{
 const f=await setup();await cutover(f);const live=f.live();
 f.local.core.getState().addDraft('Edição feita na sessão','');f.local.fitness.getState().addBodyMeasurement({weightKg:71});const before=domain(f);
 await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(pushes(f),1);
 const changes=f.calls.find(c=>c.name==='sync_push').args.p_changes;assert.deepEqual([...new Set(changes.map(c=>c.table))].sort(),['body_measurements','drafts']);assert.ok(changes.some(c=>c.data?.title==='Edição feita na sessão'));assert.ok(!changes.some(c=>c.table==='profile'),'the untouched profile does not go');
 assert.deepEqual(domain(f),before);assert.deepEqual(f.writes,[],'nothing came from elsewhere: nothing written here');assert.equal(f.local.core.getState().user.xp_air,7);
 assert.ok(Number.isFinite(Date.parse(live.getSnapshot().lastSavedAt)));live.stop();
});

test('edits made during a send stay here and go with the next sync',async()=>{
 const f=await setup();await cutover(f);const live=f.live();f.local.core.getState().addDraft('Primeiro envio','');let edited=false;
 f.hook(async(when,name)=>{if(!edited&&when==='after'&&name==='sync_push'){edited=true;f.local.core.getState().addDraft('Edição mais recente','');}});
 await live.flush();assert.doesNotMatch(JSON.stringify(f.calls.find(c=>c.name==='sync_push').args),/Edição mais recente/);
 await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.deepEqual(draftTitles(await rows(f)),['Arquivo original','Edição mais recente','Primeiro envio']);live.stop();
});

test('a send whose answer was lost is settled by the next sync without sending the record twice',async()=>{
 const f=await setup();await cutover(f);const live=f.live();f.local.core.getState().addDraft('Envio sem confirmação','');
 f.hook(async(when,name)=>{if(when==='after'&&name==='sync_push')throw Error('ack lost');});
 await live.flush();assert.equal(live.getSnapshot().status,'retrying');
 f.hook(async()=>{});await live.flush();assert.equal(live.getSnapshot().status,'saved');
 assert.deepEqual(draftTitles(await rows(f)),['Arquivo original','Envio sem confirmação']);
 const sends=pushes(f);await live.flush();assert.equal(pushes(f),sends,'settled: nothing left to send');live.stop();
});

test('a send that never reached the account goes on the next sync',async()=>{
 const f=await setup();await cutover(f);const live=f.live();f.local.core.getState().addDraft('Nunca chegou','');
 f.hook(async(when,name)=>{if(when==='before'&&name==='sync_push')throw Error('offline');});
 await live.flush();assert.equal(live.getSnapshot().status,'retrying');assert.deepEqual(draftTitles(await rows(f)),['Arquivo original']);
 f.hook(async()=>{});await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.deepEqual(draftTitles(await rows(f)),['Arquivo original','Nunca chegou']);live.stop();
});

test('stopping while a send is in flight keeps every edit here and acknowledges nothing late',async()=>{
 const f=await setup();await cutover(f);const live=f.live();f.local.core.getState().addDraft('Envio em andamento','');const before=domain(f);
 let release,arrived;const waiting=new Promise(r=>release=r),seen=new Promise(r=>arrived=r);f.hook(async(when,name)=>{if(when==='after'&&name==='sync_push'){arrived();await waiting;}});
 const disposed=f.disposed,running=live.flush();await seen;live.stop();release();await running;assert.equal(live.getSnapshot().status,'stopped');assert.equal(f.disposed,disposed+1);assert.deepEqual(domain(f),before);
});

test('wrong user, lost lease and foreign binding stop without sending anything',async()=>{
 for(const mode of ['user','lease','binding']){const f=await setup(),live=f.live();f.local.core.getState().addDraft('Edição protegida','');const before=domain(f);
 if(mode==='user')f.identity(randomUUID());else if(mode==='lease')f.exclusive(false);else f.local.memory.set(f.api.ACCOUNT_BINDING_KEY,'changed');
 await live.flush();assert.equal(live.getSnapshot().status,'blocked',mode);assert.equal(pushes(f),0);assert.deepEqual(domain(f),before);live.stop();}
});

test('the same flush is shared while it runs',async()=>{
 const f=await setup(),live=f.live();const first=live.flush();assert.equal(live.flush(),first);await first;assert.equal(pushes(f),1);live.stop();
});

test('a send of the single archive left halfway by the previous version is dropped; its edits go as rows',async()=>{
 const f=await setup();f.local.core.getState().addDraft('Edição do envio antigo','');f.storage.setItem(f.api.ACCOUNT_INTENT_KEY,'pending');
 const live=f.live();await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY),null);
 assert.deepEqual(draftTitles(await rows(f)),['Arquivo original','Edição do envio antigo']);live.stop();
});

test('page lifecycle disposal preserves remembered access; explicit forget and identity invalidation remove it separately',async()=>{
 for(const action of ['stop','forgetAccess','invalidate']){const f=await setup();let forgotten=0;f.options.session.forgetResume=()=>{forgotten++;};const live=f.live();live[action]();assert.equal(forgotten,action==='stop'?0:1);assert.equal(f.disposed,1);assert.equal(pushes(f),0);}
 const f=await setup();f.options.session.forgetResume=()=>{throw Error('storage denied');};const live=f.live();assert.equal(live.forgetAccess(),false);assert.equal(live.getSnapshot().status,'stopped');assert.equal(f.disposed,1);
});

test('offline use makes no network request; reconnecting sends the exact edits',async()=>{
 const f=await setup();await cutover(f);let online=false;const live=f.api.createLiveAccountSync({...f.options,isOnline:()=>online});f.local.core.getState().addDraft('Edição offline preservada','');const before=domain(f);
 await live.flush();assert.equal(live.getSnapshot().status,'offline');assert.equal(f.calls.length,0);assert.deepEqual(domain(f),before);
 online=true;await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.deepEqual(draftTitles(await rows(f)),['Arquivo original','Edição offline preservada']);assert.deepEqual(domain(f),before);live.stop();
});

// Two devices of the same account: each has its own browser storage, stores and base.
function deviceOf(f,dev,storage){
 const base=f.api.memoryBase();
 return ()=>f.api.createLiveAccountSync({...f.options,storage,records:{base:()=>base},session:{...f.options.session,bindingRaw:storage.getItem(f.api.ACCOUNT_BINDING_KEY)},apply:async()=>{await dev.core.persist.rehydrate();await dev.fitness.persist.rehydrate();}});
}
async function twoDevices(){
 const f=await setup();await cutover(f);
 const phone=fixture([...f.local.memory]);
 const phoneStorage={getItem:k=>phone.memory.get(k)??null,setItem:(k,v)=>phone.memory.set(k,v),removeItem:k=>phone.memory.delete(k)};
 const notebook=()=>f.api.createLiveAccountSync({...f.options,apply:async()=>{await f.local.core.persist.rehydrate();await f.local.fitness.persist.rehydrate();}});
 const cell=deviceOf(f,phone,phoneStorage);
 // The phone's first sync: it holds the same progress, so nothing moves.
 {const first=cell();await first.flush();first.stop();}
 f.calls.length=0;
 return {f,phone,phoneStorage,notebook,cell};
}
const titles=dev=>dev.core.getState().drafts.map(d=>d.title).sort();

test('edits made on two devices, even offline, converge on both without any review screen',async()=>{
 const {f,phone,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 f.local.core.getState().addDraft('Do notebook','');grantXp(f.local.core, 10, 'fogo');
 phone.core.getState().addDraft('Do celular','');grantXp(phone.core, 5, 'fogo');
 await pc.flush();assert.equal(pc.getSnapshot().status,'saved');
 await mobile.flush();assert.equal(mobile.getSnapshot().status,'saved');
 await pc.flush();assert.equal(pc.getSnapshot().status,'saved');
 assert.deepEqual(titles(f.local),['Arquivo original','Do celular','Do notebook']);assert.deepEqual(titles(phone),titles(f.local));
 assert.equal(f.local.core.getState().user.xp_fire,15);assert.equal(phone.core.getState().user.xp_fire,15);assert.equal(f.local.core.getState().user.xp_air,7);
 const sent=sentRows(f);await pc.flush();await mobile.flush();await pc.flush();assert.equal(sentRows(f),sent,'no ping-pong once both agree');
 pc.stop();mobile.stop();
});

test('a deletion on one device reaches the other; an untouched device just receives it',async()=>{
 const {f,phone,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 const gone=f.local.core.getState().drafts.find(d=>d.title==='Arquivo original');f.local.core.getState().deleteDraft(gone.id);
 await pc.flush();const sent=sentRows(f);await mobile.flush();
 assert.equal(mobile.getSnapshot().status,'saved');assert.deepEqual(titles(phone),[]);assert.equal(sentRows(f),sent,'receiving sends nothing back');pc.stop();mobile.stop();
});

test('a save that lands between reading and sending is merged on the next round',async()=>{
 const {f,phone,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 phone.core.getState().addDraft('Celular primeiro','');f.local.core.getState().addDraft('Notebook depois','');
 let raced=false;f.hook(async(when,name,args)=>{if(!raced&&when==='before'&&name==='sync_push'&&/Notebook depois/.test(JSON.stringify(args.p_changes))){raced=true;await mobile.flush();}});
 await pc.flush();assert.ok(raced);assert.equal(pc.getSnapshot().status,'saved');
 f.hook(async()=>{});await mobile.flush();assert.deepEqual(titles(f.local),['Arquivo original','Celular primeiro','Notebook depois']);assert.deepEqual(titles(phone),titles(f.local));pc.stop();mobile.stop();
});

test('the same record edited on both devices keeps each side\'s field',async()=>{
 const {f,phone,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 const id=f.local.core.getState().drafts[0].id;
 f.local.core.getState().updateDraft(id,{title:'Título do notebook'});phone.core.getState().updateDraft(id,{content:'Texto do celular'});
 await pc.flush();await mobile.flush();await pc.flush();
 for(const dev of [f.local,phone]){const d=dev.core.getState().drafts.find(x=>x.id===id);assert.equal(d.title,'Título do notebook');assert.equal(d.content,'Texto do celular');}
 pc.stop();mobile.stop();
});

test('an app opened offline connects later by itself and then syncs',async()=>{
 const f=await setup();let online=false,connects=0;
 const live=f.api.createLiveAccountSync({origin:f.origin,storage:f.storage,isExclusive:()=>true,schedule:()=>()=>{},isOnline:()=>online,
  identity:{userId:f.uid,bindingRaw:f.options.session.bindingRaw},connect:async()=>{connects++;return f.options.session;}});
 f.local.core.getState().addDraft('Feito sem internet','');await live.flush();assert.equal(live.getSnapshot().status,'offline');assert.equal(connects,0);assert.equal(f.calls.length,0);
 online=true;await live.flush();assert.equal(connects,1);assert.equal(live.getSnapshot().status,'saved');assert.ok(draftTitles(await rows(f)).includes('Feito sem internet'));live.stop();
});

test('an expired session while connecting pauses sync but keeps every local edit',async()=>{
 const f=await setup();const expired=Object.assign(new Error('expirou'),{name:'AccountAuthError',code:'refresh_token_not_found'});
 const live=f.api.createLiveAccountSync({origin:f.origin,storage:f.storage,isExclusive:()=>true,schedule:()=>()=>{},
  identity:{userId:f.uid,bindingRaw:f.options.session.bindingRaw},connect:async()=>{throw expired;}});
 f.local.core.getState().addDraft('Fica aqui','');const before=domain(f);await live.flush();assert.equal(live.getSnapshot().status,'blocked');assert.match(live.getSnapshot().message,/Entre novamente/);assert.deepEqual(domain(f),before);live.stop();
});

// Matheus, 01/12/2026: an account deleted on one device is erased on the others too — only when the server confirms it.
test('an account deleted on another device: only a yes from the server erases this device; a doubt keeps everything',async()=>{
 const expired=Object.assign(new Error('expirou'),{name:'AccountAuthError',code:'refresh_token_not_found'});
 for(const answer of [false,'error']){
  const f=await setup();let erased=0;
  const live=f.api.createLiveAccountSync({origin:f.origin,storage:f.storage,isExclusive:()=>true,schedule:()=>()=>{},
   identity:{userId:f.uid,bindingRaw:f.options.session.bindingRaw},connect:async()=>{throw expired;},
   accountDeleted:async()=>{if(answer==='error')throw new Error('offline');return answer;},onAccountDeleted:()=>{erased++;}});
  f.local.core.getState().addDraft('Fica aqui','');const before=domain(f);await live.flush();
  assert.equal(live.getSnapshot().status,'blocked',String(answer));assert.equal(erased,0);assert.deepEqual(domain(f),before);live.stop();
 }
 const f=await setup();let erased=0;
 const live=f.api.createLiveAccountSync({origin:f.origin,storage:f.storage,isExclusive:()=>true,schedule:()=>()=>{},
  identity:{userId:f.uid,bindingRaw:f.options.session.bindingRaw},connect:async()=>{throw expired;},
  accountDeleted:async()=>true,onAccountDeleted:()=>{erased++;}});
 await live.flush();
 assert.equal(erased,1);assert.equal(live.getSnapshot().status,'stopped');assert.match(live.getSnapshot().message,/excluída em outro aparelho/);
 await live.flush();assert.equal(erased,1,'it stops for good');
});

test('the account refusing this session while it still works: the deletion check runs there too',async()=>{
 const f=await setup();let asked=0,erased=0;await cutover(f);
 const rpc=f.options.session.client.rpc.bind(f.options.session.client);
 f.options.session.client.rpc=(name,args)=>name==='sync_pull'?Promise.resolve({data:null,error:{message:'progress_auth_required'}}):rpc(name,args);
 const live=f.api.createLiveAccountSync({...f.options,accountDeleted:async()=>{asked++;return true;},onAccountDeleted:()=>{erased++;}});
 await live.flush();
 assert.equal(asked,1);assert.equal(erased,1);assert.equal(live.getSnapshot().status,'stopped');
});

// Matheus, 30/11/2026: two air cycles completed on the phone, only one showed on the notebook.
async function airCycles(){
 const f=await setup();
 const a=f.local.core.getState().addHabit({name:'Respirar',elementId:'ar',recurrenceType:'DAILY',recurrenceConfig:{}});
 const b=f.local.core.getState().addHabit({name:'Caminhar ao ar livre',elementId:'ar',recurrenceType:'DAILY',recurrenceConfig:{}});
 await cutover(f);
 const phone=fixture([...f.local.memory]);
 const phoneStorage={getItem:k=>phone.memory.get(k)??null,setItem:(k,v)=>phone.memory.set(k,v),removeItem:k=>phone.memory.delete(k)};
 const mobile=deviceOf(f,phone,phoneStorage)();
 const pc=f.api.createLiveAccountSync({...f.options,apply:async()=>{await f.local.core.persist.rehydrate();await f.local.fitness.persist.rehydrate();}});
 await mobile.flush();
 return {f,phone,a,b,pc,mobile};
}
const doneToday=(dev,id)=>dev.core.getState().habits.find(h=>h.id===id).completions.some(c=>new Date(c.completionDate).toDateString()===new Date().toDateString());

test('cycles completed on the phone show as completed on the notebook, also when the notebook completed one of them first or edited one meanwhile',async()=>{
 for(const variant of ['phone-only','notebook-first','notebook-renamed']){
  const {f,phone,a,b,pc,mobile}=await airCycles();
  if(variant==='notebook-first'){f.local.core.getState().completeHabit(a.id,10);await pc.flush();}
  phone.core.getState().completeHabit(a.id,10);phone.core.getState().completeHabit(b.id,10);
  if(variant==='notebook-renamed')f.local.core.getState().updateHabit(b.id,{name:'Caminhar no parque'});
  await mobile.flush();await pc.flush();await mobile.flush();
  assert.deepEqual([doneToday(f.local,a.id),doneToday(f.local,b.id)],[true,true],variant+': notebook');
  assert.deepEqual([doneToday(phone,a.id),doneToday(phone,b.id)],[true,true],variant+': phone');
  if(variant==='notebook-renamed')assert.equal(phone.core.getState().habits.find(h=>h.id===b.id).name,'Caminhar no parque');
  pc.stop();mobile.stop();
 }
});

test('the same cycle completed today on both devices, each offline, ends with one completion and its XP once on both',async()=>{
 const {f,phone,a,pc,mobile}=await airCycles();
 const xpBefore=f.local.core.getState().user.xp_air;
 f.local.core.getState().completeHabit(a.id,10);phone.core.getState().completeHabit(a.id,10);
 const award=f.local.core.getState().user.xp_air-xpBefore;assert.ok(award>0);
 await mobile.flush();await pc.flush();await mobile.flush();
 const today=dev=>dev.core.getState().habits.find(h=>h.id===a.id).completions.filter(c=>new Date(c.completionDate).toDateString()===new Date().toDateString());
 assert.equal(today(f.local).length,1,'notebook');assert.equal(today(phone).length,1,'phone');
 assert.equal(today(f.local)[0].id,today(phone)[0].id,'the same completion on both');
 assert.equal(f.local.core.getState().user.xp_air,xpBefore+award,'notebook XP counts it once');
 assert.equal(phone.core.getState().user.xp_air,xpBefore+award,'phone XP counts it once');
 pc.stop();mobile.stop();
});

test('the cutover: what another device saved in the single archive since this one last synced comes along in the first upload',async()=>{
 const f=await setup();
 // The copy of the archive both last agreed on, as the previous version kept it after each sync.
 {const online=await f.transport().readProgress(f.uid);await f.api.saveSyncBase(f.storage,online.archive,await f.api.accountDigest(online.archive));}
 // Another device, still on the previous version, saved a new draft and removed nothing.
 const other=fixture([...f.local.memory]);other.core.getState().addDraft('Salvo pelo outro aparelho','');
 const binding=await f.api.inspectAccountBinding(f.storage.getItem(f.api.ACCOUNT_BINDING_KEY),f.origin);
 const t=f.transport(),archive=await f.api.createProgressBackup(f.api.validateStoredProgress({core:other.memory.get(f.local.STORE_KEYS.core),fitness:other.memory.get(f.local.STORE_KEYS.fitness)},f.origin));
 await t.commit(await t.prepare({archive,expectedRevision:binding.revision,allProfilesConfirmed:true}));
 // This device removed the original draft meanwhile.
 const gone=f.local.core.getState().drafts.find(d=>d.title==='Arquivo original');f.local.core.getState().deleteDraft(gone.id);
 const live=f.api.createLiveAccountSync({...f.options,apply:async()=>{await f.local.core.persist.rehydrate();await f.local.fitness.persist.rehydrate();}});
 await live.flush();assert.equal(live.getSnapshot().status,'saved');
 assert.deepEqual(titles(f.local),['Salvo pelo outro aparelho'],'merged against the copy both last agreed on: the removal holds, the other draft arrives');
 assert.deepEqual(draftTitles(await rows(f)),['Salvo pelo outro aparelho']);
 // Once the account holds rows, the archive is not read again.
 f.calls.length=0;await live.flush();assert.equal(f.calls.filter(c=>c.name==='progress_account_read').length,0);live.stop();
});

test('first sign-in of a device with its own progress unites it with the account, and the other device receives it',async()=>{
 const f=await setup();await cutover(f);
 const phone=fixture();phone.core.getState().addDraft('Feito no celular','');grantXp(phone.core, 3, 'fogo');
 const phoneStorage={getItem:k=>phone.memory.get(k)??null,setItem:(k,v)=>phone.memory.set(k,v),removeItem:k=>phone.memory.delete(k)};
 const ctx={origin:f.origin,storage:()=>phoneStorage,locks:{request:async(_,__,fn)=>fn({})},isCurrent:()=>true};
 const before=pushes(f);
 await f.api.uniteAccountProgress(ctx,{userId:f.uid},f.transport(),f.records());
 assert.equal(pushes(f),before,'linking writes nothing on the account');
 const mobile=deviceOf(f,phone,phoneStorage)();
 await mobile.flush();assert.equal(mobile.getSnapshot().status,'saved');
 assert.deepEqual(titles(phone),['Arquivo original','Feito no celular']);
 assert.equal(phone.core.getState().user.xp_air,7);assert.equal(phone.core.getState().user.xp_fire,3);
 const pc=f.api.createLiveAccountSync({...f.options,apply:async()=>{await f.local.core.persist.rehydrate();await f.local.fitness.persist.rehydrate();}});
 await pc.flush();assert.deepEqual(titles(f.local),['Arquivo original','Feito no celular']);assert.equal(f.local.core.getState().user.xp_fire,3);
 // A second link on a linked device is refused: it only happens once.
 await assert.rejects(f.api.uniteAccountProgress(ctx,{userId:f.uid},f.transport(),f.records()),/metade/);
 mobile.stop();pc.stop();
});

test('an empty device takes the account progress as it is, and the sync then has nothing to send',async()=>{
 const f=await setup();await cutover(f);const empty=fixture();for(const key of [...empty.memory.keys()])empty.memory.delete(key);
 const storage={getItem:k=>empty.memory.get(k)??null,setItem:(k,v)=>empty.memory.set(k,v),removeItem:k=>empty.memory.delete(k)};
 const ctx={origin:f.origin,storage:()=>storage,locks:{request:async(_,__,fn)=>fn({})},isCurrent:()=>true};
 await f.api.uniteAccountProgress(ctx,{userId:f.uid,keepLocal:false},f.transport(),f.records());
 assert.equal(storage.getItem('conselho-elemental-account-resolution-v1'),null,'no choice journal');
 await empty.core.persist.rehydrate();assert.deepEqual(empty.core.getState().drafts.map(d=>d.title),['Arquivo original']);assert.equal(empty.core.getState().user.xp_air,7);
 const live=deviceOf(f,empty,storage)();await live.flush();
 assert.equal(live.getSnapshot().status,'saved');assert.equal(sentRows(f),0,'nothing to send back');live.stop();
});

test('an empty device on an account with nothing anywhere starts a new journey and sends it',async()=>{
 const api=realm(),uid=randomUUID();await db.query('insert into auth.users(id) values($1)',[uid]);
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 const client={auth:{getUser:async()=>({data:{user:{id:uid}},error:null})},rpc:async(name,args)=>{const {sql,params}=rpcSql(name,args);try{return {data:(await userQuery(db,uid,sql,params)).rows[0].value,error:null};}catch(e){return {data:null,error:{message:e.message}};}}};
 const ctx={origin:'http://fixture.test',storage:()=>storage,locks:{request:async(_,__,fn)=>fn({})},isCurrent:()=>true};
 const {bindingRaw}=await api.uniteAccountProgress(ctx,{userId:uid,keepLocal:false},api.createAccountTransport(client,{expectedUserId:uid,currentUserId:()=>uid,isCurrent:()=>true}),api.createSyncTransport(client,uid));
 assert.ok(storage.getItem('conselho-elemental-storage'));
 const live=api.createLiveAccountSync({origin:ctx.origin,storage,isExclusive:()=>true,schedule:()=>()=>{},session:{client,userId:uid,bindingRaw,allProfilesConfirmed:true,dispose(){}}});
 await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.ok((await accountRows(db,uid)).some(r=>r.table==='profile'));live.stop();
});

test('deleting the account stops the sync for good; while it runs no save starts; a failure leaves the sync running',async()=>{
 const f=await setup();await cutover(f);const rpc=f.options.session.client.rpc.bind(f.options.session.client);let answer=null,release;
 f.options.session.client.rpc=(name,args)=>name==='account_delete_self'?new Promise(r=>{release=()=>r(answer);}):rpc(name,args);
 const live=f.live();f.local.core.getState().addDraft('Editado antes de excluir','');
 answer={data:null,error:{message:'synthetic failure'}};const failing=live.deleteAccount();await new Promise(r=>setImmediate(r));
 await live.flush();assert.equal(pushes(f),0,'no save while deleting');release();await assert.rejects(failing,/Nada foi excluído/);
 await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(pushes(f),1,'the sync continues after a failure');
 answer={data:{deleted:true},error:null};const ok=live.deleteAccount();await new Promise(r=>setImmediate(r));release();await ok;
 assert.equal(live.getSnapshot().status,'stopped');f.local.core.getState().addDraft('Depois de excluir','');await live.flush();assert.equal(pushes(f),1);
});

test('another account may take over a device only when the previous one already holds everything from it',async()=>{
 const f=await setup();await cutover(f);
 const settings='conselho-elemental-settings-sample';f.storage.setItem(settings,'kept');
 // A harmless rewrite of the same data (other bytes, same content) does not block.
 const core=JSON.parse(f.storage.getItem(f.local.STORE_KEYS.core));f.storage.setItem(f.local.STORE_KEYS.core,JSON.stringify(core,null,1));
 await f.api.releaseDeviceFromPreviousAccount(f.storage,f.origin);
 for(const key of [f.api.ACCOUNT_BINDING_KEY,f.api.ACCOUNT_SYNC_BASE_KEY,f.local.STORE_KEYS.core,f.local.STORE_KEYS.fitness])assert.equal(f.storage.getItem(key),null,key);
 assert.equal(f.storage.getItem(settings),'kept');
 // The previous account still has its progress online, untouched.
 assert.deepEqual(draftTitles(await rows(f)),['Arquivo original']);
});

test('an unsaved edit or a send left halfway keeps the device with the previous account, untouched',async()=>{
 const f=await setup();await cutover(f);
 f.local.core.getState().addDraft('Ainda não enviado','');const before=[...f.local.memory.entries()];
 await assert.rejects(f.api.releaseDeviceFromPreviousAccount(f.storage,f.origin),/ainda não foram salvas/);
 assert.deepEqual([...f.local.memory.entries()],before);
 f.storage.setItem(f.api.ACCOUNT_INTENT_KEY,'interrupted');
 await assert.rejects(f.api.releaseDeviceFromPreviousAccount(f.storage,f.origin),/ainda não foi confirmado/);
 assert.ok(f.storage.getItem(f.api.ACCOUNT_BINDING_KEY));
});

// Item 6: the copy of the single archive both sides last agreed on (still read by the cutover) lives in IndexedDB.
function fakeBox({failSet=false,failGet=false}={}){let value=null;const calls=[];return {calls,get value(){return value;},box:{get:async()=>{calls.push('get');if(failGet)throw Error('idb get');return value;},set:async v=>{calls.push('set');if(failSet)throw Error('quota');value=v;},clear:async()=>{calls.push('clear');value=null;}}};}
test('the agreed archive copy goes to IndexedDB, frees localStorage, and an older localStorage copy is still read once',async()=>{
 const f=await setup();const online=await f.transport().readProgress(f.uid);const sha=await f.api.accountDigest(online.archive);
 f.api.useSyncBaseBox(null);await f.api.saveSyncBase(f.storage,online.archive,sha);assert.ok(f.storage.getItem(f.api.ACCOUNT_SYNC_BASE_KEY));
 const idb=fakeBox();f.api.useSyncBaseBox(idb.box);
 assert.equal(await f.api.hasSyncBase(f.storage,sha),true,'the older copy is found');
 assert.ok(await f.api.loadSyncBase(f.storage,sha));
 await f.api.saveSyncBase(f.storage,online.archive,sha);
 assert.ok(idb.value,'now in IndexedDB');assert.equal(f.storage.getItem(f.api.ACCOUNT_SYNC_BASE_KEY),null,'and gone from localStorage');
 const base=await f.api.loadSyncBase(f.storage,sha);assert.ok(base);assert.equal(await f.api.hasSyncBase(f.storage,'0'.repeat(64)),false);
 await f.api.clearSyncBase(f.storage);assert.equal(idb.value,null);assert.equal(await f.api.loadSyncBase(f.storage,sha),null);
 f.api.useSyncBaseBox(undefined);
});
test('when IndexedDB refuses, the agreed archive copy falls back to localStorage; when it cannot be read, localStorage is tried',async()=>{
 const f=await setup();const online=await f.transport().readProgress(f.uid);const sha=await f.api.accountDigest(online.archive);
 f.api.useSyncBaseBox(fakeBox({failSet:true}).box);await f.api.saveSyncBase(f.storage,online.archive,sha);
 assert.ok(f.storage.getItem(f.api.ACCOUNT_SYNC_BASE_KEY),'kept in localStorage');
 f.api.useSyncBaseBox(fakeBox({failGet:true}).box);assert.ok(await f.api.loadSyncBase(f.storage,sha),'read from localStorage');
 f.api.useSyncBaseBox(undefined);
});
