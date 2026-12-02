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

test('the app accepts the same versions: a newer device never makes this one refuse the account', async () => {
  const f = fixture(), snapshot = f.captureProgress('https://fixture.test');
  for (const version of ['0.1.146', '0.2.0', '1.0.0']) {
    const backup = JSON.parse(await f.createProgressBackup({ ...snapshot, appVersion: version }));
    assert.deepEqual(f.auditCriticalProgress(backup).issues.filter(issue => issue.path === 'appVersion'), [], version);
  }
});
