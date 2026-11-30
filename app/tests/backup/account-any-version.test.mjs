import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createAccountDatabase } from './load-account-db.mjs';
import { fixture } from './load-progress.mjs';

// Item 7 (Matheus, 30/11/2026): a new app version number must not stop saving.
const migration = readFileSync('supabase/migrations/20261130210000_account_any_app_version.sql', 'utf8').replace(/\r\n/g, '\n');
const hash = s => createHash('sha256').update(s).digest('hex');
const validate = (db, raw) => db.query('select progress_private.validate_archive($1) as value', [raw]);

test('after the migration the server accepts any app version from 0.1.85 on, and still refuses older or malformed ones', async () => {
  const db = await createAccountDatabase();
  try {
    const f = fixture(), snapshot = f.captureProgress('https://fixture.test');
    const archive = version => f.createProgressBackup({ ...snapshot, appVersion: version });
    const next = await archive('0.1.146');
    await assert.rejects(validate(db, next), /progress_invalid_archive/, 'before: the next version is refused');
    const id = randomUUID(); await db.query('insert into auth.users(id) values($1)', [id]);
    const saved = await archive('0.1.145');
    await db.query('insert into progress_private.account_state(user_id,revision,archive,archive_sha256) values($1,$2,$3,$4)', [id, randomUUID(), saved, hash(saved)]);
    const before = (await db.query('select * from progress_private.account_state')).rows, gate = (await db.query('select * from progress_private.release_gate')).rows;
    const grants = (await db.query("select grantee, privilege_type from information_schema.routine_privileges where routine_schema='progress_private' and routine_name='validate_archive' order by 1,2")).rows;
    await db.exec(migration);
    for (const version of ['0.1.85', '0.1.145', '0.1.146', '0.1.999', '0.1.1000', '0.2.0', '1.0.0']) {
      const raw = await archive(version);
      assert.equal((await validate(db, raw)).rows[0].value, hash(raw), version);
    }
    for (const version of ['0.1.84', '0.1.0', '0.1', 'abc', '0.1.146-beta']) {
      await assert.rejects(validate(db, await archive(version)), /progress_invalid_archive/, version);
    }
    assert.deepEqual((await db.query('select * from progress_private.account_state')).rows, before, 'saved progress untouched');
    assert.deepEqual((await db.query('select * from progress_private.release_gate')).rows, gate, 'gate untouched');
    assert.deepEqual((await db.query("select grantee, privilege_type from information_schema.routine_privileges where routine_schema='progress_private' and routine_name='validate_archive' order by 1,2")).rows, grants, 'permissions untouched');
    await assert.rejects(db.exec(migration), /progress_validator_allowlist_changed/, 'applying twice is refused');
  } finally { await db.close(); }
});

test('the app accepts the same versions: a newer device never makes this one refuse the account', async () => {
  const f = fixture(), snapshot = f.captureProgress('https://fixture.test');
  for (const version of ['0.1.146', '0.2.0', '1.0.0']) {
    const backup = JSON.parse(await f.createProgressBackup({ ...snapshot, appVersion: version }));
    assert.deepEqual(f.auditCriticalProgress(backup).issues.filter(issue => issue.path === 'appVersion'), [], version);
  }
});
