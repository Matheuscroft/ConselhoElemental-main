import test from 'node:test';
import { grantXp } from '../support/grant-xp.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {webcrypto} from 'node:crypto';
import {fixture} from './load-progress.mjs';
const output=await build({stdin:{contents:`export * from './src/lib/backup/association-review';`,loader:'ts',resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,metafile:true,logLevel:'silent'});
function loadApi(crypto=webcrypto){const mod={exports:{}};new Function('require','module','exports','crypto',output.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports,crypto);return mod.exports;}
const api=loadApi();
const origin='http://fixture.test',userId='verified-synthetic-user';
const gate=()=>{let resolve;return {promise:new Promise(r=>resolve=r),resolve};};
async function setup(using=api){
 const f=fixture();f.core.getState().updateUser({name:'Meu perfil'});f.core.getState().addDraft('Ideia local','');grantXp(f.core, 13, 'ar');f.fitness.getState().addBodyMeasurement({weightKg:70});
 let active=true,currentUser=userId;const context={origin,readLocal:()=>f.captureProgress(origin),isCurrent:()=>active,currentUserId:()=>currentUser,expectedUserId:userId};
 const snapshot=context.readLocal(),review=await using.prepareLocalAssociationReview(context),calls=[];
 const response={complete:true,userId,revision:'revision-1',kind:'empty',archive:null,coverage:{core:Object.keys(snapshot.stores.core.state),fitness:Object.keys(snapshot.stores.fitness.state)}};
 const reader={verifyIdentity:async()=>{calls.push(['identity']);return {userId};},readProgress:async(...args)=>{calls.push(['read',...args]);return response;}};
 return {f,context,review,reader,response,calls,cancel(){active=false;},user(value){currentUser=value;}};
}

test('local review preserves raw progress and exact XP without I/O and binds only an ephemeral immutable report',async()=>{
 const f=await setup(),before=[...f.f.memory];assert.equal(f.review.profileName,'Meu perfil');assert.equal(f.review.xp.find(x=>x.element==='Ar').amount,13);assert.equal(f.review.summary.drafts,1);assert.equal(f.review.associationAllowed,false);
 assert.ok(Object.isFrozen(f.review));assert.ok(Object.isFrozen(f.review.summary));assert.ok(Object.isFrozen(f.review.xp));assert.ok(f.review.xp.every(Object.isFrozen));
 api.assertLocalAssociationReviewCurrent(f.review,f.context);assert.deepEqual([...f.f.memory],before);assert.deepEqual(f.calls,[]);
 assert.ok(!Object.keys(output.metafile.inputs).some(path=>/stores|supabase|services|capture-progress/.test(path)));
 assert.throws(()=>api.assertLocalAssociationReviewCurrent({...f.review},f.context),/nova conferência/);
});

test('local edits, origin changes, cancellation and critical data errors prevent a current review',async()=>{
 for(const mode of ['edit','origin','cancel','audit']){
  const f=await setup();if(mode==='edit')f.f.core.getState().addDraft('Nova','');else if(mode==='origin')f.context.origin='https://other.test';else if(mode==='cancel')f.cancel();else f.f.core.setState(s=>({tasks:[...s.tasks,{...s.tasks[0]??{},id:'elemento-invalido',title:'Elemento inválido',elementId:'lava',isCompleted:false,childItems:[]}]}));
  assert.throws(()=>api.assertLocalAssociationReviewCurrent(f.review,f.context));
  if(mode==='audit')await assert.rejects(api.prepareLocalAssociationReview(f.context),/precisam de revisão/);
 }
 const f=await setup(),pending=api.prepareLocalAssociationReview(f.context);f.f.core.getState().addDraft('Editada durante hash','');await assert.rejects(pending,/progresso mudou/);
});
