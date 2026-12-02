import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createAccountDatabase, userQuery } from './load-account-db.mjs';

// Item 17 (Matheus, 01/12/2026): the former per-table progress goes, once every account with rows was adopted.
const removal = readFileSync('supabase/migrations/20261201190000_remove_legacy_tables.sql', 'utf8').replace(/\r\n/g, '\n');
const sha = 'a'.repeat(64);
const LEGACY = ['profiles', 'custom_areas', 'custom_subareas', 'tasks', 'habits', 'projects', 'quests', 'drafts', 'cycle_sequences', 'sequence_memberships'];

async function adopted(db) {
  const id = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [id]);
  await db.query("insert into public.tasks(user_id,title) values($1,'Ritual antigo')", [id]);
  await db.query('insert into progress_private.account_state(user_id,revision,archive,archive_sha256) values($1,$2,$3,$4)', [id, randomUUID(), '{}', sha]);
  await db.query('insert into progress_private.legacy_adoptions(user_id,operation_id,committed_revision,archive_sha256,legacy_snapshot,legacy_snapshot_sha256) values($1,$2,$3,$4,$5,$6)', [id, randomUUID(), randomUUID(), sha, '{}', sha]);
  return id;
}

test('refused while any former rows belong to an account that was not adopted', async () => {
  const db = await createAccountDatabase();
  try {
    await adopted(db);
    const waiting = randomUUID();
    await db.query('insert into auth.users(id) values($1)', [waiting]);
    await db.query("insert into public.habits(user_id,name) values($1,'Ciclo antigo')", [waiting]);
    await assert.rejects(db.exec(removal), /legacy_rows_not_adopted/);
    await db.exec('rollback');
    assert.ok((await db.query("select to_regclass('public.tasks') as t")).rows[0].t, 'nothing was removed');
  } finally { await db.close(); }
});

test('after the removal the tables are gone and reading progress works as for any account', async () => {
  const db = await createAccountDatabase();
  try {
    const id = await adopted(db);
    await db.exec(removal);
    for (const table of LEGACY) assert.equal((await db.query(`select to_regclass('public.${table}') as t`)).rows[0].t, null, table);
    assert.equal((await db.query('select progress_private.legacy_has_data($1) as v', [id])).rows[0].v, false);
    await assert.rejects(db.query('select progress_private.snapshot_legacy($1)', [id]), /progress_legacy_removed/);
    assert.equal((await db.query("select to_regprocedure('progress_private.guard_legacy_write()') as f")).rows[0].f, null);
    const read = (await userQuery(db, id, 'select public.progress_account_read($1) as value', [id])).rows[0].value;
    assert.notEqual(read.kind, 'legacy');
    await assert.rejects(db.exec(removal), /legacy_tables_already_removed/);
  } finally { await db.close(); }
});
