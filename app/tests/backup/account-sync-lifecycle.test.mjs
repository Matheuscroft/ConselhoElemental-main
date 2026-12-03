import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const transpile=file=>ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function fixture(){
 const core=new Set(),fitness=new Set(),status=new Set(),events=new Map(),docEvents=new Map(),timers=new Map(),rehydrated=[];let next=0,phase='idle',flushes=0,stops=0;
 const add=(map,key,fn)=>{const list=map.get(key)??new Set();list.add(fn);map.set(key,list);};
 const surface={document:{visibilityState:'visible',addEventListener:(k,fn)=>add(docEvents,k,fn),removeEventListener:(k,fn)=>docEvents.get(k)?.delete(fn)},addEventListener:(k,fn)=>add(events,k,fn),removeEventListener:(k,fn)=>events.get(k)?.delete(fn)};
 const sync={getSnapshot:()=>({status:phase,message:phase}),subscribe:fn=>{status.add(fn);return()=>status.delete(fn);},flush:async()=>{if(['pending','blocked','stopped'].includes(phase))return;flushes++;phase='saved';},stop(){stops++;phase='stopped';for(const fn of status)fn();},invalidate(){sync.stop();}};
 const mod={exports:{}};new Function('require','module','exports','setTimeout','clearTimeout',transpile('src/lib/backup/attach-account-sync.ts'))(id=>{
 if(id.endsWith('/appStore'))return {useAppStore:{persist:{rehydrate:async()=>rehydrated.push('core')},subscribe:fn=>{core.add(fn);return()=>core.delete(fn);}}};if(id.endsWith('/workoutStore'))return {useWorkoutStore:{persist:{rehydrate:async()=>rehydrated.push('fitness')},subscribe:fn=>{fitness.add(fn);return()=>fitness.delete(fn);}}};
 return id.endsWith('account-resolution-key')?{ACCOUNT_RESOLUTION_KEY:'resolution'}:id.endsWith('progress-backup')?{STORE_KEYS:{core:'core',fitness:'fitness'}}:id.endsWith('account-binding')?{ACCOUNT_BINDING_KEY:'binding'}:id.endsWith('account-intent')?{ACCOUNT_INTENT_KEY:'intent'}:id.endsWith('progress-mode')?{LOCAL_PROGRESS_MODE_KEY:'mode'}:{RESTORE_JOURNAL_KEY:'journal'};
 },mod,mod.exports,fn=>{const id=++next;timers.set(id,fn);return id;},id=>timers.delete(id));
 const detach=mod.exports.attachAccountSync(sync,surface);
 return {rehydrated,core,fitness,status,events,docEvents,timers,detach,get flushes(){return flushes;},get stops(){return stops;},change(){for(const fn of core)fn({tasks:[1]},{tasks:[]});for(const fn of fitness)fn();},setPhase(v){phase=v;for(const fn of status)fn();},async tick(){for(const [id,fn]of [...timers]){timers.delete(id);await fn();}},emit(k,event={}){for(const fn of events.get(k)??[])fn(event);}};
}
test('both real adapter subscriptions debounce changes, pause when blocked, and release all handlers on pagehide',async()=>{
 const f=fixture();assert.equal(f.timers.size,1);f.change();f.change();assert.equal(f.timers.size,1);assert.equal(f.flushes,0);await f.tick();assert.equal(f.flushes,1);
 f.change();f.setPhase('blocked');assert.equal(f.timers.size,0);f.change();assert.equal(f.timers.size,0);f.emit('pagehide');assert.equal(f.core.size,0);assert.equal(f.fitness.size,0);assert.equal([...f.events.values()].some(s=>s.size),false);assert.equal([...f.docEvents.values()].some(s=>s.size),false);f.detach();assert.equal(f.stops,1);
});
test('a progress write from the follower tab is loaded and saved; a change to the account link stops the session',async()=>{
 const f=fixture();await f.tick();const opened=f.flushes;
 f.emit('storage',{key:'unrelated'});assert.equal(f.stops,0);assert.equal(f.timers.size,0);
 f.emit('storage',{key:'core'});f.emit('storage',{key:'fitness'});assert.deepEqual(f.rehydrated,['core','fitness']);assert.equal(f.stops,0);assert.equal(f.timers.size,1,'the follower edit is saved after the quiet');
 await f.tick();assert.equal(f.flushes,opened+1);
 f.emit('storage',{key:'binding'});assert.equal(f.stops,1);assert.equal(f.timers.size,0);await f.tick();assert.equal(f.flushes,opened+1);f.detach();
});
test('reconnect checks the durable local document without waiting for the quiet timer',async()=>{
 const f=fixture();f.setPhase('offline');f.emit('online');assert.equal(f.flushes,1);assert.equal(f.timers.size,0);f.detach();
});
test('the only sync signal is a discreet dot: no button, one state per sync status',()=>{
 const jsx={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
 const mod={exports:{}};new Function('require','module','exports',transpile('src/components/backup/AccountSyncStatus.tsx'))(id=>id==='react'?{useSyncExternalStore:(_,get)=>get()}:id==='react/jsx-runtime'?jsx:{},mod,mod.exports);
 const {accountSyncIndicator,AccountSyncDot}=mod.exports;
 const states=Object.fromEntries(['idle','offline','checking','saving','saved','retrying','pending','blocked','stopped'].map(status=>[status,accountSyncIndicator({status}).state]));
 assert.deepEqual(states,{idle:'syncing',offline:'offline',checking:'syncing',saving:'syncing',saved:'saved',retrying:'syncing',pending:'attention',blocked:'attention',stopped:'attention'});
 assert.equal(accountSyncIndicator(null),null);
 const dot=AccountSyncDot({indicator:accountSyncIndicator({status:'offline'})});
 assert.equal(dot.type,'span');assert.equal(dot.props['aria-hidden'],'true');assert.equal(dot.props['data-state'],'offline');
 assert.equal(AccountSyncDot({indicator:null}),null);
});

function mountFixture({lease=true,local=true,lateIdentity=false}={}){
 const calls=[];let view={status:'saved'},watch;const listeners=new Set();let stopped=false;
 const sync={getSnapshot:()=>view,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},flush:async()=>calls.push('check'),forgetAccess(){sync.stop();return true;},invalidate(){sync.stop();},stop(){if(stopped)return;stopped=true;view={status:'stopped'};calls.push('stop');for(const fn of listeners)fn();}};
 const session={watchIdentity:fn=>{watch=fn;return()=>calls.push('unwatch');}};
 const mod={exports:{}};new Function('require','module','exports','window',transpile('src/mount-account-app.ts'))(id=>{
 if(id.endsWith('account-deleted'))return {ACCOUNT_DELETED_NOTICE_KEY:'notice',accountWasDeletedHere:async()=>false};if(id.endsWith('account-delete'))return {wipeThisDevice:async()=>{}};if(id.endsWith('account-live-sync'))return {createLiveAccountSync:()=>{calls.push('controller');return sync;}};
 if(id.endsWith('progress-startup'))return {hasExclusiveProgressSession:()=>lease};
 if(id.endsWith('progress-storage'))return {progressStorage:()=>({})};
 if(id.endsWith('progress-mode'))return {isRestoredLocalDocument:()=>local,markLiveAccountDocument:()=>calls.push('live-document')};
 if(id.endsWith('bootstrap-app')){calls.push('bootstrap-import');if(lateIdentity)watch();return {mountApp:()=>calls.push('mount')};}
 if(id.endsWith('attach-account-sync'))return {attachAccountSync:()=>{calls.push('attach');return()=>calls.push('detach');}};
 throw Error(id);
 },mod,mod.exports,{location:{origin:'http://fixture.test'},localStorage:{}});
 return {calls,start:()=>mod.exports.mountAccountApp({},session),invalidate:()=>watch()};
}
test('online mount requires isolation/exclusive lease; identity loss during lazy import never mounts the application',async()=>{
 for(const options of [{lease:false},{local:false}]){const f=mountFixture(options);await assert.rejects(f.start(),/conferência/);assert.deepEqual(f.calls,[]);}
 const f=mountFixture({lateIdentity:true});await assert.rejects(f.start(),/sessão mudou/);assert.equal(f.calls.includes('mount'),false);assert.equal(f.calls.includes('attach'),false);assert.ok(f.calls.includes('stop'));
});
test('accepted online mount subscribes only after preflight and drops its identity watch when stopped',async()=>{
 const f=mountFixture(),close=await f.start();assert.deepEqual(f.calls,['controller','check','bootstrap-import','live-document','mount','attach']);f.invalidate();await new Promise(r=>setImmediate(r));assert.ok(f.calls.includes('unwatch'));close();assert.ok(f.calls.includes('detach'));
});


test('timer-only renders do not queue another whole-account check',async()=>{
 const f=fixture();await f.tick();assert.equal(f.flushes,1);
 const tasks=[];for(const fn of f.core)fn({tasks,timer:{elapsedSeconds:42}},{tasks,timer:{elapsedSeconds:41}});
 assert.equal(f.timers.size,0);f.change();assert.equal(f.timers.size,1);f.detach();
});

test('a follower that inherits the lease starts the same sync in place, without mounting the app again',async()=>{
 const calls=[];const sync={getSnapshot:()=>({status:'idle'}),subscribe:()=>()=>{},flush:async()=>{},stop(){calls.push('stop');}};
 const mod={exports:{}};new Function('require','module','exports','window',transpile('src/mount-account-app.ts'))(id=>{
  if(id.endsWith('account-deleted'))return {ACCOUNT_DELETED_NOTICE_KEY:'notice',accountWasDeletedHere:async()=>false};if(id.endsWith('account-delete'))return {wipeThisDevice:async()=>{}};if(id.endsWith('account-live-sync'))return {createLiveAccountSync:()=>{calls.push('controller');return sync;}};
  if(id.endsWith('progress-startup'))return {hasExclusiveProgressSession:()=>true};
  if(id.endsWith('progress-storage'))return {progressStorage:()=>({})};
  if(id.endsWith('progress-mode'))return {isRestoredLocalDocument:()=>true,markLiveAccountDocument:()=>calls.push('live-document')};
  if(id.endsWith('bootstrap-app'))return {mountApp:()=>calls.push('mount')};
  if(id.endsWith('attach-account-sync'))return {attachAccountSync:()=>{calls.push('attach');return()=>{};}};
  throw Error(id);
 },mod,mod.exports,{location:{origin:'http://fixture.test'},localStorage:{}});
 const promoted=await mod.exports.promoteToLeader({identity:{userId:'u',bindingRaw:'b'},connect:async()=>({})});
 assert.equal(promoted,sync);assert.deepEqual(calls,['controller','live-document','attach']);
});
