import test,{before,after} from 'node:test';
import { grantXp } from '../support/grant-xp.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {webcrypto,randomUUID} from 'node:crypto';
import {createAccountDatabase,userQuery} from './load-account-db.mjs';
import {fixture} from './load-progress.mjs';
const bundled=await build({stdin:{contents:`export * from './src/lib/backup/account-live-sync';export * from './src/lib/backup/account-binding';export * from './src/lib/backup/account-intent';export * from './src/lib/backup/account-transport';export * from './src/lib/backup/account-transfer';export * from './src/lib/backup/workspace-preview';export * from './src/lib/backup/progress-startup';export * from './src/lib/backup/progress-mode';export * from './src/lib/backup/account-sync-base';export * from './src/lib/backup/unite-account-progress';export * from './src/lib/backup/account-switch';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,metafile:true,logLevel:'silent',plugins:[{name:'release',setup(b){b.onResolve({filter:/account-release$/},()=>({path:'test-release',external:true}));}}]});
function realm(released=true){const mod={exports:{}};new Function('require','module','exports','crypto',bundled.outputFiles[0].text)(name=>name==='test-release'?{ACCOUNT_TRANSFER_WRITES_RELEASED:released}:createRequire(import.meta.url)(name),mod,mod.exports,webcrypto);return mod.exports;}
let db;before(async()=>{db=await createAccountDatabase();});after(async()=>{await db?.close();});
async function setup(){
 const api=realm(),local=fixture(),origin='http://fixture.test',uid=randomUUID();await db.query('insert into auth.users(id) values($1)',[uid]);local.core.getState().addDraft('Arquivo original','');grantXp(local.core, 7, 'ar');
 const calls=[],writes=[];let identity=uid,exclusive=true,disposed=0,hook=async()=>{},writeHook=()=>{};
 const storage={getItem:k=>local.memory.get(k)??null,setItem:(k,v)=>{writeHook('before',k);local.memory.set(k,v);writes.push(k);writeHook('after',k);},removeItem:k=>{writeHook('before',k);local.memory.delete(k);writes.push(k);writeHook('after',k);}};
 const client={auth:{getUser:async()=>({data:{user:identity?{id:identity}:null},error:null})},rpc(name,args){return(async()=>{calls.push({name,args});const params=name==='progress_account_read'?[args.p_expected_user_id]:name==='progress_account_receipt'?[args.p_expected_user_id,args.p_operation_id]:[args.p_expected_user_id,args.p_expected_revision,args.p_operation_id,args.p_archive,args.p_all_profiles_confirmed];
 try{await hook('before',name,args);const result=await userQuery(db,identity,`select public.${name}(${params.map((_,i)=>'$'+(i+1)).join(',')}) as value`,params);await hook('after',name,args);return {data:result.rows[0].value,error:null};}catch(e){return {data:null,error:{message:e.message}};}})();}};
 const transport=()=>api.createAccountTransport(client,{expectedUserId:uid,currentUserId:()=>identity,isCurrent:()=>true});
 const ctx={origin,storage:()=>storage,locks:{request:async(_,__,fn)=>fn({})},otherTabsClosed:true,isCurrent:()=>true};
 const copy=await api.createWorkspaceSafetyCopy(storage,origin),sent=await api.beginAccountTransfer(ctx,{baseline:copy.baseline,previousCopy:copy.text,allProfilesConfirmed:true,userId:uid},transport());await api.finishAccountTransferLocally(ctx,{raw:sent.raw,localUseConfirmed:true,bindAccountConfirmed:true},transport());
 calls.length=0;writes.length=0;
 const options={origin,storage,isExclusive:()=>exclusive,schedule:()=>()=>{},session:{client,userId:uid,bindingRaw:storage.getItem(api.ACCOUNT_BINDING_KEY),allProfilesConfirmed:true,dispose(){disposed++;}}};
 return {api,local,origin,uid,storage,calls,writes,options,ctx,transport,live:()=>api.createLiveAccountSync(options),hook(fn){hook=fn;},writeHook(fn){writeHook=fn;},identity(v){identity=v;},exclusive(v){exclusive=v;},get disposed(){return disposed;}};
}
const domain=f=>[f.storage.getItem(f.local.STORE_KEYS.core),f.storage.getItem(f.local.STORE_KEYS.fitness)];
const commits=f=>f.calls.filter(c=>c.name==='progress_account_commit').length;

test('closed release and absent lease/consent refuse construction; a no-change check does not commit',async()=>{
 const f=await setup();assert.throws(()=>realm(false).createLiveAccountSync(f.options),/não foi liberada/);f.exclusive(false);assert.throws(f.live,/exclusiva/);f.exclusive(true);assert.throws(()=>f.api.createLiveAccountSync({...f.options,session:{...f.options.session,allProfilesConfirmed:false}}),/Confirme/);
 const live=f.live();await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),0);assert.deepEqual(f.writes.filter(k=>k!==f.api.ACCOUNT_SYNC_BASE_KEY),[]);live.stop();live.stop();assert.equal(f.disposed,1);
});

test('a live save keeps exact domain bytes, writes the intent first and confirms receipt before advancing the binding',async()=>{
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Edição feita na sessão','');f.local.fitness.getState().addBodyMeasurement({weightKg:71});const before=domain(f);
 f.hook(async(when,name)=>{if(when==='before'&&name==='progress_account_commit')assert.ok(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY));});await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),1);assert.deepEqual(domain(f),before);assert.equal(f.local.core.getState().user.xp_air,7);assert.equal(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY),null);
 assert.deepEqual(f.writes.filter(k=>k!==f.api.ACCOUNT_SYNC_BASE_KEY),[f.api.ACCOUNT_INTENT_KEY,f.api.LOCAL_PROGRESS_MODE_KEY,f.api.ACCOUNT_BINDING_KEY,f.api.ACCOUNT_INTENT_KEY]);assert.ok(f.storage.getItem(f.api.ACCOUNT_SYNC_BASE_KEY));await live.flush();assert.equal(commits(f),1);live.stop();
});

test('edits made during a commit stay local and are sent only in a later full revision',async()=>{
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Primeiro envio','');let edited=false;f.hook(async(when,name)=>{if(!edited&&when==='after'&&name==='progress_account_commit'){edited=true;f.local.core.getState().addDraft('Edição mais recente','');}});
 await live.flush();assert.equal(live.getSnapshot().status,'idle');assert.equal(commits(f),1);const first=f.calls.find(c=>c.name==='progress_account_commit').args.p_archive;assert.doesNotMatch(first,/Edição mais recente/);await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),2);assert.match(f.calls.filter(c=>c.name==='progress_account_commit').at(-1).args.p_archive,/Edição mais recente/);live.stop();
});

test('a lost response keeps the attempt and the next flush settles it by its receipt, without sending twice',async()=>{
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Envio sem confirmação','');f.hook(async(when,name)=>{if(when==='after'&&name==='progress_account_commit')throw Error('ack lost');});
 await live.flush();assert.equal(live.getSnapshot().status,'retrying');assert.ok(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY));assert.equal(commits(f),1);
 f.hook(async()=>{});await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),1);assert.equal(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY),null);
 const binding=await f.api.inspectAccountBinding(f.storage.getItem(f.api.ACCOUNT_BINDING_KEY),f.origin);assert.equal(binding.baselineDigest,await f.api.accountBaselineDigest(f.storage));live.stop();
});

test('an attempt that never reached the account is dropped and the edits it carried are sent once',async()=>{
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Nunca chegou','');f.hook(async(when,name)=>{if(when==='before'&&name==='progress_account_commit')throw Error('offline');});
 await live.flush();assert.equal(live.getSnapshot().status,'retrying');assert.equal(commits(f),1);assert.ok(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY));
 f.hook(async()=>{});await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),2);assert.equal(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY),null);
 assert.match(f.calls.filter(c=>c.name==='progress_account_commit').at(-1).args.p_archive,/Nunca chegou/);live.stop();
});

test('stop/logout while the request is in flight prevents late local acknowledgement and leaves the durable attempt',async()=>{
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Envio em andamento','');let release,arrived;const waiting=new Promise(r=>release=r),seen=new Promise(r=>arrived=r);f.hook(async(when,name)=>{if(when==='after'&&name==='progress_account_commit'){arrived();await waiting;}});
 const running=live.flush();await seen;live.stop();release();await running;assert.equal(live.getSnapshot().status,'stopped');assert.ok(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY));assert.equal(f.disposed,1);assert.equal(commits(f),1);
});

test('wrong user, lost lease and foreign binding stop without publishing local data',async()=>{
 for(const mode of ['user','lease','binding']){const f=await setup(),live=f.live();f.local.core.getState().addDraft('Edição protegida','');const before=domain(f);
 if(mode==='user')f.identity(randomUUID());else if(mode==='lease')f.exclusive(false);else f.local.memory.set(f.api.ACCOUNT_BINDING_KEY,'changed');
 await live.flush();assert.equal(live.getSnapshot().status,'blocked');assert.equal(commits(f),0);assert.deepEqual(domain(f),before);live.stop();}
});

test('interruption at each handoff write preserves either a pending barrier or a completed local binding',async()=>{
 for(const key of ['conselho-elemental-account-intent-v1','conselho-elemental-account-binding-v1','conselho-elemental-local-progress-mode-v1'])for(const side of ['before','after']){
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Edição durável','');let once=false;f.writeHook((when,k)=>{if(!once&&k===key&&when===side){once=true;throw Error('interrupted');}});const before=domain(f);await live.flush();assert.deepEqual(domain(f),before);assert.ok(['pending','blocked'].includes(live.getSnapshot().status));f.writeHook(()=>{});
 const fresh=realm(),events=[];await fresh.startProgressSession({origin:f.origin,storage:()=>f.storage,lifetime:Promise.resolve(),load:async()=>events.push('app'),blocked:r=>events.push(r)});if(events.includes('app'))assert.equal(fresh.isRestoredLocalDocument(),true);else assert.deepEqual(events,['pending-account']);live.stop();}
});

test('the same flush is serialized and a pending attempt blocks before any automatic network request',async()=>{
 const f=await setup(),live=f.live();f.local.core.getState().addDraft('Um envio','');const first=live.flush();assert.equal(live.flush(),first);await first;assert.equal(commits(f),1);live.stop();
 const g=await setup(),next=g.live();g.local.memory.set(g.api.ACCOUNT_INTENT_KEY,'pending');await next.flush();assert.equal(next.getSnapshot().status,'blocked');assert.equal(g.calls.length,0);next.stop();
});


test('a silently denied intent/binding write or interruption at final clearing never loses local edits or activates legacy startup',async()=>{
 for(const mode of ['intent','binding','clear-before','clear-after']){
 const f=await setup();f.local.core.getState().addDraft('Preservado em falha de storage','');const before=domain(f);
 const storage={...f.storage,setItem:(key,value)=>{if((mode==='intent'&&key===f.api.ACCOUNT_INTENT_KEY)||(mode==='binding'&&key===f.api.ACCOUNT_BINDING_KEY))return;f.storage.setItem(key,value);},removeItem:key=>{if(key===f.api.ACCOUNT_INTENT_KEY&&mode==='clear-before')throw Error('interrupted');f.storage.removeItem(key);if(key===f.api.ACCOUNT_INTENT_KEY&&mode==='clear-after')throw Error('interrupted');}};
 const live=f.api.createLiveAccountSync({...f.options,storage});await live.flush();assert.deepEqual(domain(f),before);assert.ok(['pending','blocked'].includes(live.getSnapshot().status));if(mode==='intent')assert.equal(commits(f),0);
 const fresh=realm(),events=[];await fresh.startProgressSession({origin:f.origin,storage:()=>f.storage,lifetime:Promise.resolve(),load:async()=>events.push('app'),blocked:r=>events.push(r)});if(events.includes('app'))assert.equal(fresh.isRestoredLocalDocument(),true);else assert.deepEqual(events,['pending-account']);live.stop();
 }
});


test('page lifecycle disposal preserves remembered access; explicit forget and identity invalidation remove it separately',async()=>{
 for(const action of ['stop','forgetAccess','invalidate']){const f=await setup();let forgotten=0;f.options.session.forgetResume=()=>{forgotten++;};const live=f.live();live[action]();assert.equal(forgotten,action==='stop'?0:1);assert.equal(f.disposed,1);assert.equal(commits(f),0);}
 const f=await setup();f.options.session.forgetResume=()=>{throw Error('storage denied');};const live=f.live();assert.equal(live.forgetAccess(),false);assert.equal(live.getSnapshot().status,'stopped');assert.equal(f.disposed,1);
});

test('offline use writes no intent or network request; reconnect saves exact edits and exposes the receipt timestamp',async()=>{
 const f=await setup();let online=false;const live=f.api.createLiveAccountSync({...f.options,isOnline:()=>online});f.local.core.getState().addDraft('Edição offline preservada','');const before=domain(f);
 await live.flush();assert.equal(live.getSnapshot().status,'offline');assert.equal(f.calls.length,0);assert.deepEqual(domain(f),before);assert.equal(f.storage.getItem(f.api.ACCOUNT_INTENT_KEY),null);
 online=true;await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),1);assert.ok(Number.isFinite(Date.parse(live.getSnapshot().lastSavedAt)));assert.deepEqual(domain(f),before);live.stop();
});

// Two devices of the same account: each has its own browser storage and stores.
async function twoDevices(){
 const f=await setup();{const first=f.live();await first.flush();first.stop();}// both devices synced once: they share a base
 const phone=fixture([...f.local.memory]);
 const phoneStorage={getItem:k=>phone.memory.get(k)??null,setItem:(k,v)=>phone.memory.set(k,v),removeItem:k=>phone.memory.delete(k)};
 const device=(dev,storage)=>f.api.createLiveAccountSync({...f.options,storage,apply:async()=>{await dev.core.persist.rehydrate();await dev.fitness.persist.rehydrate();}});
 return {f,phone,phoneStorage,notebook:()=>device(f.local,f.storage),cell:()=>device(phone,phoneStorage)};
}
const titles=dev=>dev.core.getState().drafts.map(d=>d.title).sort();

test('edits made on two devices, even offline, converge on both without any review screen',async()=>{
 const {f,phone,phoneStorage,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 f.local.core.getState().addDraft('Do notebook','');grantXp(f.local.core, 10, 'fogo');
 phone.core.getState().addDraft('Do celular','');grantXp(phone.core, 5, 'fogo');
 await pc.flush();assert.equal(pc.getSnapshot().status,'saved');
 await mobile.flush();assert.equal(mobile.getSnapshot().status,'saved');
 await pc.flush();assert.equal(pc.getSnapshot().status,'saved');
 assert.deepEqual(titles(f.local),['Arquivo original','Do celular','Do notebook']);assert.deepEqual(titles(phone),titles(f.local));
 assert.equal(f.local.core.getState().user.xp_fire,15);assert.equal(phone.core.getState().user.xp_fire,15);assert.equal(f.local.core.getState().user.xp_air,7);
 const saved=commits(f);await pc.flush();await mobile.flush();await pc.flush();assert.equal(commits(f),saved,'no ping-pong once both agree');
 assert.equal(phoneStorage.getItem(f.api.ACCOUNT_INTENT_KEY),null);pc.stop();mobile.stop();
});

test('a deletion on one device reaches the other; an untouched device just receives the new version',async()=>{
 const {f,phone,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 const gone=f.local.core.getState().drafts.find(d=>d.title==='Arquivo original');f.local.core.getState().deleteDraft(gone.id);
 await pc.flush();const sent=commits(f);await mobile.flush();
 assert.equal(mobile.getSnapshot().status,'saved');assert.deepEqual(titles(phone),[]);assert.equal(commits(f),sent,'receiving does not create a revision');pc.stop();mobile.stop();
});

test('a save that lands between reading and sending is merged on the next round',async()=>{
 const {f,phone,notebook,cell}=await twoDevices();const pc=notebook(),mobile=cell();
 phone.core.getState().addDraft('Celular primeiro','');f.local.core.getState().addDraft('Notebook depois','');
 let raced=false;f.hook(async(when,name,args)=>{if(!raced&&when==='before'&&name==='progress_account_commit'&&/Notebook depois/.test(args.p_archive)){raced=true;await mobile.flush();}});
 await pc.flush();assert.ok(raced);assert.equal(pc.getSnapshot().status,'saved');
 f.hook(async()=>{});await mobile.flush();assert.deepEqual(titles(f.local),['Arquivo original','Celular primeiro','Notebook depois']);assert.deepEqual(titles(phone),titles(f.local));pc.stop();mobile.stop();
});

test('an app opened offline connects later by itself and then syncs',async()=>{
 const f=await setup();let online=false,connects=0;
 const live=f.api.createLiveAccountSync({origin:f.origin,storage:f.storage,isExclusive:()=>true,schedule:()=>()=>{},isOnline:()=>online,
  identity:{userId:f.uid,bindingRaw:f.options.session.bindingRaw},connect:async()=>{connects++;return f.options.session;}});
 f.local.core.getState().addDraft('Feito sem internet','');await live.flush();assert.equal(live.getSnapshot().status,'offline');assert.equal(connects,0);assert.equal(f.calls.length,0);
 online=true;await live.flush();assert.equal(connects,1);assert.equal(live.getSnapshot().status,'saved');assert.match(f.calls.filter(c=>c.name==='progress_account_commit').at(-1).args.p_archive,/Feito sem internet/);live.stop();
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

test('progress gone from the account while the session still works: the deletion check runs there too',async()=>{
 const f=await setup();let asked=0,erased=0;
 {const first=f.live();await first.flush();first.stop();}
 const rpc=f.options.session.client.rpc.bind(f.options.session.client);
 f.options.session.client.rpc=(name,args)=>name==='progress_account_read'?Promise.resolve({data:null,error:null}):rpc(name,args);
 const live=f.api.createLiveAccountSync({...f.options,accountDeleted:async()=>{asked++;return true;},onAccountDeleted:()=>{erased++;}});
 await live.flush();
 assert.equal(asked,1);assert.equal(erased,1);assert.equal(live.getSnapshot().status,'stopped');
});

// Matheus, 30/11/2026: two air cycles completed on the phone, only one showed on the notebook.
async function airCycles(){
 const f=await setup();
 const a=f.local.core.getState().addHabit({name:'Respirar',elementId:'ar',recurrenceType:'DAILY',recurrenceConfig:{}});
 const b=f.local.core.getState().addHabit({name:'Caminhar ao ar livre',elementId:'ar',recurrenceType:'DAILY',recurrenceConfig:{}});
 {const first=f.live();await first.flush();first.stop();}
 const phone=fixture([...f.local.memory]);
 const phoneStorage={getItem:k=>phone.memory.get(k)??null,setItem:(k,v)=>phone.memory.set(k,v),removeItem:k=>phone.memory.delete(k)};
 const device=(dev,storage)=>f.api.createLiveAccountSync({...f.options,storage,session:{...f.options.session,bindingRaw:storage.getItem(f.api.ACCOUNT_BINDING_KEY)},apply:async()=>{await dev.core.persist.rehydrate();await dev.fitness.persist.rehydrate();}});
 return {f,phone,a,b,pc:device(f.local,f.storage),mobile:device(phone,phoneStorage)};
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
  pc.stop();mobile.stop();
 }
});

test('first sign-in of a device with its own progress unites it with the account, and the other device receives it',async()=>{
 const f=await setup();
 const phone=fixture();phone.core.getState().addDraft('Feito no celular','');grantXp(phone.core, 3, 'fogo');
 const phoneStorage={getItem:k=>phone.memory.get(k)??null,setItem:(k,v)=>phone.memory.set(k,v),removeItem:k=>phone.memory.delete(k)};
 const ctx={origin:f.origin,storage:()=>phoneStorage,locks:{request:async(_,__,fn)=>fn({})},isCurrent:()=>true};
 const commitsBefore=commits(f);
 const {bindingRaw}=await f.api.uniteAccountProgress(ctx,{userId:f.uid},f.transport());
 assert.equal(commits(f),commitsBefore,'uniting writes nothing on the account');
 await phone.core.persist.rehydrate();
 const drafts=dev=>dev.core.getState().drafts.map(d=>d.title).sort();
 assert.deepEqual(drafts(phone),['Arquivo original','Feito no celular']);
 assert.equal(phone.core.getState().user.xp_air,7);assert.equal(phone.core.getState().user.xp_fire,3);
 const mobile=f.api.createLiveAccountSync({...f.options,storage:phoneStorage,session:{...f.options.session,bindingRaw},apply:async()=>{await phone.core.persist.rehydrate();await phone.fitness.persist.rehydrate();}});
 await mobile.flush();assert.equal(mobile.getSnapshot().status,'saved');assert.equal(commits(f),commitsBefore+1);
 const pc=f.api.createLiveAccountSync({...f.options,apply:async()=>{await f.local.core.persist.rehydrate();await f.local.fitness.persist.rehydrate();}});
 await pc.flush();assert.deepEqual(drafts(f.local),['Arquivo original','Feito no celular']);assert.equal(f.local.core.getState().user.xp_fire,3);
 // A second unite on a bound device is refused: it only happens once.
 await assert.rejects(f.api.uniteAccountProgress(ctx,{userId:f.uid},f.transport()),/metade/);
 mobile.stop();pc.stop();
});

test('deleting the account stops the sync for good; while it runs no save starts; a failure leaves the sync running',async()=>{
 const f=await setup();const rpc=f.options.session.client.rpc.bind(f.options.session.client);let answer=null,release;
 f.options.session.client.rpc=(name,args)=>name==='account_delete_self'?new Promise(r=>{release=()=>r(answer);}):rpc(name,args);
 const live=f.live();f.local.core.getState().addDraft('Editado antes de excluir','');
 answer={data:null,error:{message:'synthetic failure'}};const failing=live.deleteAccount();await new Promise(r=>setImmediate(r));
 await live.flush();assert.equal(commits(f),0,'no save while deleting');release();await assert.rejects(failing,/Nada foi excluído/);
 await live.flush();assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),1,'the sync continues after a failure');
 answer={data:{deleted:true},error:null};const ok=live.deleteAccount();await new Promise(r=>setImmediate(r));release();await ok;
 assert.equal(live.getSnapshot().status,'stopped');f.local.core.getState().addDraft('Depois de excluir','');await live.flush();assert.equal(commits(f),1);
});

test('another account may take over a device only when the previous one already holds everything from it',async()=>{
 const f=await setup();const live=f.live();await live.flush();live.stop();// synced, base saved
 const settings='conselho-elemental-settings-sample';f.storage.setItem(settings,'kept');
 // A harmless rewrite of the same data (other bytes, same content) does not block.
 const core=JSON.parse(f.storage.getItem(f.local.STORE_KEYS.core));f.storage.setItem(f.local.STORE_KEYS.core,JSON.stringify(core,null,1));
 await f.api.releaseDeviceFromPreviousAccount(f.storage,f.origin);
 for(const key of [f.api.ACCOUNT_BINDING_KEY,f.api.ACCOUNT_SYNC_BASE_KEY,f.local.STORE_KEYS.core,f.local.STORE_KEYS.fitness])assert.equal(f.storage.getItem(key),null,key);
 assert.equal(f.storage.getItem(settings),'kept');
 // The previous account still has its progress online, untouched.
 const online=await f.transport().readProgress(f.uid);assert.equal(online.kind,'snapshot');assert.match(online.archive,/Arquivo original/);
});

test('an unsaved edit or a send left halfway keeps the device with the previous account, untouched',async()=>{
 const f=await setup();const live=f.live();await live.flush();live.stop();
 f.local.core.getState().addDraft('Ainda não enviado','');const before=[...f.local.memory.entries()];
 await assert.rejects(f.api.releaseDeviceFromPreviousAccount(f.storage,f.origin),/ainda não foram salvas/);
 assert.deepEqual([...f.local.memory.entries()],before);
 f.storage.setItem(f.api.ACCOUNT_INTENT_KEY,'interrupted');
 await assert.rejects(f.api.releaseDeviceFromPreviousAccount(f.storage,f.origin),/ainda não foi confirmado/);
 assert.ok(f.storage.getItem(f.api.ACCOUNT_BINDING_KEY));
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

// Item 6: the sync base lives in IndexedDB, with localStorage only as the fallback.
function fakeBox({failSet=false,failGet=false}={}){let value=null;const calls=[];return {calls,get value(){return value;},box:{get:async()=>{calls.push('get');if(failGet)throw Error('idb get');return value;},set:async v=>{calls.push('set');if(failSet)throw Error('quota');value=v;},clear:async()=>{calls.push('clear');value=null;}}};}
test('the sync base goes to IndexedDB, frees localStorage, and an older localStorage copy is still read once',async()=>{
 const f=await setup();const online=await f.transport().readProgress(f.uid);const sha=await f.api.accountDigest(online.archive);
 // A base saved by the earlier version, in localStorage.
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
test('when IndexedDB refuses, the base falls back to localStorage; when it cannot be read, localStorage is tried',async()=>{
 const f=await setup();const online=await f.transport().readProgress(f.uid);const sha=await f.api.accountDigest(online.archive);
 f.api.useSyncBaseBox(fakeBox({failSet:true}).box);await f.api.saveSyncBase(f.storage,online.archive,sha);
 assert.ok(f.storage.getItem(f.api.ACCOUNT_SYNC_BASE_KEY),'kept in localStorage');
 f.api.useSyncBaseBox(fakeBox({failGet:true}).box);assert.ok(await f.api.loadSyncBase(f.storage,sha),'read from localStorage');
 f.api.useSyncBaseBox(undefined);
});
test('the live sync merges against a base kept in IndexedDB',async()=>{
 const f=await setup();const idb=fakeBox();f.api.useSyncBaseBox(idb.box);
 const live=f.live();await live.flush();assert.ok(idb.value,'base saved to IndexedDB');assert.equal(f.storage.getItem(f.api.ACCOUNT_SYNC_BASE_KEY),null);
 live.stop();f.api.useSyncBaseBox(undefined);
});

test('an empty device takes the account progress as it is, with no choice record, and the sync then has nothing to send',async()=>{
 const f=await setup();const empty=fixture();for(const key of [...empty.memory.keys()])empty.memory.delete(key);
 const storage={getItem:k=>empty.memory.get(k)??null,setItem:(k,v)=>empty.memory.set(k,v),removeItem:k=>empty.memory.delete(k)};
 const ctx={origin:f.origin,storage:()=>storage,locks:{request:async(_,__,fn)=>fn({})},isCurrent:()=>true};const before=commits(f);
 const {bindingRaw}=await f.api.uniteAccountProgress(ctx,{userId:f.uid,keepLocal:false},f.transport());
 assert.equal(storage.getItem('conselho-elemental-account-resolution-v1'),null,'no choice journal');
 await empty.core.persist.rehydrate();assert.deepEqual(empty.core.getState().drafts.map(d=>d.title),['Arquivo original']);assert.equal(empty.core.getState().user.xp_air,7);
 const live=f.api.createLiveAccountSync({...f.options,storage,session:{...f.options.session,bindingRaw}});await live.flush();
 assert.equal(live.getSnapshot().status,'saved');assert.equal(commits(f),before,'nothing to send back');live.stop();
});
