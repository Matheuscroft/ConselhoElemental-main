import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {createAccountDatabase,scorePanelVersionMigration as migration} from './load-account-db.mjs';
import {fixture} from './load-progress.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const catalogue=`select n.nspname,p.proname,p.prosrc,p.proacl::text,p.prosecdef,p.proconfig,p.proowner,p.provolatile from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='progress_private' or p.proname like 'progress_account_%' order by n.nspname,p.proname`;

test('producer141 refuses an unreviewed validator without changing the gate',async()=>{
 const db=await createAccountDatabase({release:true,producerVersion:140});try{
  await db.exec("create or replace function progress_private.validate_archive(raw text)returns text language sql immutable as $$select raw$$");
  await assert.rejects(db.exec(migration),/progress_validator_revision_changed/);await db.exec('rollback');
  assert.equal((await db.query('select writes_enabled from progress_private.release_gate')).rows[0].writes_enabled,true);
 }finally{await db.close();}
});
