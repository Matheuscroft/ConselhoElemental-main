import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {webcrypto} from 'node:crypto';
import {fixture} from './load-progress.mjs';

// The new journey a device starts when neither it nor the account holds progress (`unite-account-progress.ts`).
const outputs=await Promise.all([build({stdin:{contents:`export * from './src/lib/backup/new-account-progress';`,loader:'ts',resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,metafile:true,logLevel:'silent'})]);
function realm(){const mod={exports:{}};new Function('require','module','exports','crypto',outputs[0].outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports,webcrypto);return mod.exports;}

test('new-account entry imports no stores/Auth and matches existing initial projections without sharing objects',()=>{
 for(const file of Object.keys(outputs[0].metafile.inputs))assert.ok(!/src\/(stores|services\/supabase)|supabase-js/.test(file),file);
 const api=realm(),a=api.createNewProgressSnapshot('https://fixture.test'),b=api.createNewProgressSnapshot('https://fixture.test'),f=fixture();
 assert.equal(f.auditCriticalProgress(JSON.parse(JSON.stringify(a))).issues.length,0);
 const initial=f.core.persist.getOptions().partialize(f.core.getInitialState());
 const normalize=v=>{v=JSON.parse(JSON.stringify(v));delete v.user.id;delete v.user.joinedAt;return v;};
 assert.deepEqual(normalize(a.stores.core.state),normalize(initial));
 assert.deepEqual(a.stores.fitness.state,f.fitness.persist.getOptions().partialize(f.fitness.getInitialState()));
 assert.notEqual(a.stores.core.state.user.id,b.stores.core.state.user.id);a.stores.core.state.customAreas.push({id:'synthetic'});assert.deepEqual(b.stores.core.state.customAreas,[]);
});
