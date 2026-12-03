import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './load-progress.mjs';

// Format 2 of the saved archive (items 11c + 12d; Matheus, 01/12/2026).
const origin = 'http://fixture.test';
function withProgress() {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 10);
  const task = s().addTask({ title: 'Escrever', elementId: 'fogo' });
  s().completeTask(task.id, 20);
  return f;
}

test('an exported copy is saved in format 2 and comes back as the same progress', async () => {
  const f = withProgress(), snapshot = f.captureProgress(origin);
  const text = await f.createProgressBackup(snapshot);
  const saved = JSON.parse(text);
  assert.equal(saved.schemaVersion, 2);
  // One actions list with kind (D.3 part 3), no separate tasks/habits.
  assert.deepEqual(saved.stores.core.state.actions.map(item => item.kind).sort(), ['habit', 'task']);
  assert.equal('tasks' in saved.stores.core.state || 'habits' in saved.stores.core.state, false);
  assert.ok(saved.stores.core.state.events.length >= 2);
  const { backup, summary } = await f.inspectProgressBackup(text);
  assert.equal(backup.schemaVersion, 1, 'inside the app a snapshot keeps the memory shape');
  assert.equal(f.progressFingerprint(backup), f.progressFingerprint(snapshot));
  assert.equal(summary.tasks, 1);
  assert.equal(backup.stores.core.state.user.xp_air, snapshot.stores.core.state.user.xp_air, 'XP rebuilt from the events');
});

test('one format: every copy is format 2 and a format 1 file is refused (fresh start, 02/12/2026)', async () => {
  const f = withProgress(), snapshot = f.captureProgress(origin);
  const text = await f.createProgressBackup(snapshot);
  assert.equal(JSON.parse(text).schemaVersion, 2);
  assert.equal(f.progressFingerprint((await f.inspectProgressBackup(text)).backup), f.progressFingerprint(snapshot), 'it comes back as the same progress');
  const old = { ...snapshot, checksum: { algorithm: 'SHA-256', value: '0'.repeat(64) } };
  await assert.rejects(f.inspectProgressBackup(JSON.stringify(old)), /não suportado/);
});

test('a changed format 2 copy is refused by its checksum', async () => {
  const f = withProgress(), text = await f.createProgressBackup(f.captureProgress(origin));
  const changed = JSON.parse(text); changed.stores.core.state.events.pop();
  await assert.rejects(f.inspectProgressBackup(JSON.stringify(changed)), /mudou desde a exportação/);
});

test('account saves are compact; only the exported copy is indented for a person to read (item 10)', async () => {
  const f = withProgress(), snapshot = f.captureProgress(origin);
  const saved = await f.createProgressBackup(snapshot), exported = await f.createProgressBackup(snapshot, { readable: true });
  assert.equal(saved.includes('\n'), false);
  assert.ok(exported.includes('\n  '));
  assert.ok(saved.length < exported.length * 0.8, 'indentation alone made saves much larger');
  assert.equal(f.progressFingerprint((await f.inspectProgressBackup(saved)).backup), f.progressFingerprint((await f.inspectProgressBackup(exported)).backup));
});

test('a copy exported before D.3 part 3 (tasks and habits apart, steps nested) still opens, with the same XP', async () => {
  const { webcrypto } = await import('node:crypto');
  const f = withProgress(), s = () => f.core.getState();
  s().addTaskItem(s().tasks[0].id, { title: 'Passo' });
  const snapshot = f.captureProgress(origin);
  const saved = JSON.parse(await f.createProgressBackup(snapshot));
  delete saved.checksum;
  const state = saved.stores.core.state, actions = state.actions;
  const nest = kind => {
    const key = kind === 'task' ? 'childItems' : 'childHabits', items = actions.filter(item => item.kind === kind).map(({ kind: _k, ...item }) => ({ ...item, [key]: [] }));
    const byId = new Map(items.map(item => [item.id, item]));
    return items.filter(item => { const parent = byId.get(item.parentId); if (parent) { parent[key].push({ ...item, parentId: null }); return false; } return true; });
  };
  const old = { ...saved, stores: { ...saved.stores, core: { ...saved.stores.core, state: Object.fromEntries(Object.entries({ ...state, tasks: nest('task'), habits: nest('habit') }).filter(([key]) => key !== 'actions')) } } };
  const digest = await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(old)));
  const text = JSON.stringify({ ...old, checksum: { algorithm: 'SHA-256', value: Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') } });
  const { backup, summary } = await f.inspectProgressBackup(text);
  assert.equal(summary.tasks, 1);
  assert.equal(backup.stores.core.state.tasks[0].childItems[0].title, 'Passo');
  assert.equal(backup.stores.core.state.user.xp_air, snapshot.stores.core.state.user.xp_air);
  assert.equal(backup.stores.core.state.user.xp_fire, snapshot.stores.core.state.user.xp_fire);
});
