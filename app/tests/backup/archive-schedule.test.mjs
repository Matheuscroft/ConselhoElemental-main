import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './load-progress.mjs';

test('complete archive preserves annual config and rejects impossible schedule dates without repairing records', async () => {
  const f = fixture();
  f.core.getState().addHabit({ title: 'Anual', recurrenceType: 'YEARLY', recurrenceConfig: { month: 2, day: 29, until: '2032-02-29' } });
  f.core.getState().addTask({ title: 'Planejada', dueDate: '2026-11-15' });
  const { backup } = await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://synthetic.test')));
  assert.deepEqual(f.auditCriticalProgress(backup).issues, []);
  const habit = backup.stores.core.state.habits[0];
  habit.recurrenceConfig.day = 30;
  const before = JSON.stringify(backup);
  assert.ok(f.auditCriticalProgress(backup).issues.some(item => /anual inválida/.test(item.message)));
  assert.equal(JSON.stringify(backup), before);
  habit.recurrenceConfig.day = 29; habit.recurrenceConfig.until = '2032-02-30';
  assert.ok(f.auditCriticalProgress(backup).issues.some(item => /final de recorrência/.test(item.message)));
});
