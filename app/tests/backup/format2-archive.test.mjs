import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountDatabase } from './load-account-db.mjs';
import { fixture } from './load-progress.mjs';

// Format 2 of the saved archive (items 11c + 12d; Matheus, 01/12/2026).
const validate = (db, raw) => db.query('select progress_private.validate_archive($1) as value', [raw]);
const origin = 'http://fixture.test';
function withProgress() {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ name: 'Respirar', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 10);
  const task = s().addTask({ title: 'Escrever', elementId: 'fogo' });
  s().completeTask(task.id, 20);
  return f;
}

test('an exported copy is saved in format 2 and comes back as the same progress', async () => {
  const f = withProgress(), snapshot = f.captureProgress(origin);
  const text = await f.createProgressBackup(snapshot, { format: 2 });
  const saved = JSON.parse(text);
  assert.equal(saved.schemaVersion, 2);
  assert.equal('actions' in saved.stores.core.state, false);
  assert.ok(saved.stores.core.state.events.length >= 2);
  const { backup, summary } = await f.inspectProgressBackup(text);
  assert.equal(backup.schemaVersion, 1, 'inside the app a snapshot keeps the memory shape');
  assert.equal(f.progressFingerprint(backup), f.progressFingerprint(snapshot));
  assert.equal(summary.tasks, 1);
  assert.equal(backup.stores.core.state.user.xp_air, snapshot.stores.core.state.user.xp_air, 'XP rebuilt from the events');
  assert.ok(text.length < (await f.createProgressBackup(snapshot)).length, 'smaller than format 1');
});

test('internal safety copies stay in format 1, byte for byte', async () => {
  const f = withProgress(), snapshot = f.captureProgress(origin);
  const text = await f.createProgressBackup(snapshot);
  assert.equal(JSON.parse(text).schemaVersion, 1);
  assert.deepEqual(JSON.parse(text).stores, JSON.parse(JSON.stringify(snapshot.stores)));
});

test('a changed format 2 copy is refused by its checksum', async () => {
  const f = withProgress(), text = await f.createProgressBackup(f.captureProgress(origin), { format: 2 });
  const changed = JSON.parse(text); changed.stores.core.state.events.pop();
  await assert.rejects(f.inspectProgressBackup(JSON.stringify(changed)), /mudou desde a exportação/);
});

test('the account server accepts format 2 next to format 1 and refuses a format 2 with format 1 lists', async () => {
  const db = await createAccountDatabase();
  try {
    const f = withProgress(), snapshot = f.captureProgress(origin);
    const v2 = await f.createProgressBackup(snapshot, { format: 2 }), v1 = await f.createProgressBackup(snapshot);
    assert.match((await validate(db, v2)).rows[0].value, /^[a-f0-9]{64}$/);
    assert.match((await validate(db, v1)).rows[0].value, /^[a-f0-9]{64}$/, 'format 1 is still accepted');
    // Format 2 must carry `events` and not `actions`; format 1 the opposite.
    const mixed = JSON.parse(v1); mixed.schemaVersion = 2;
    await assert.rejects(validate(db, JSON.stringify(mixed)), /progress_invalid_archive/);
    const future = JSON.parse(v2); future.schemaVersion = 3;
    await assert.rejects(validate(db, JSON.stringify(future)), /progress_invalid_archive/);
  } finally { await db.close(); }
});

test('account saves are compact; only the exported copy is indented for a person to read (item 10)', async () => {
  const f = withProgress(), snapshot = f.captureProgress(origin);
  const saved = await f.createProgressBackup(snapshot, { format: 2 }), exported = await f.createProgressBackup(snapshot, { format: 2, readable: true });
  assert.equal(saved.includes('\n'), false);
  assert.ok(exported.includes('\n  '));
  assert.ok(saved.length < exported.length * 0.8, 'indentation alone made saves much larger');
  assert.equal(f.progressFingerprint((await f.inspectProgressBackup(saved)).backup), f.progressFingerprint((await f.inspectProgressBackup(exported)).backup));
});
