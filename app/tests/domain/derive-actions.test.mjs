import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Item 11d: `actions` is derived from tasks/habits, so it matches them after every operation.
const flat = (items, kids) => items.flatMap(item => [item, ...flat(item[kids] ?? [], kids)]);
function divergences(state) {
  const actions = new Map(state.actions.map(a => [a.id, a]));
  const problems = [];
  if (actions.size !== state.actions.length) problems.push('duplicate ids in actions');
  const expected = [];
  for (const task of state.tasks) { expected.push([task, 'ACTION', null]); for (const item of flat(task.childItems ?? [], 'childItems')) expected.push([item, null, 'step']); }
  for (const habit of state.habits) { expected.push([habit, 'HABIT', null]); for (const child of flat(habit.childHabits ?? [], 'childHabits')) expected.push([child, null, 'step']); }
  for (const [item, lifecycle] of expected) {
    const a = actions.get(item.id);
    if (!a) { problems.push(`missing ${item.title ?? item.name}`); continue; }
    if (a.lifecycleType !== lifecycle) problems.push(`${item.title ?? item.name}: lifecycle ${a.lifecycleType}`);
    for (const key of ['title', 'name', 'isCompleted', 'displayOrder', 'streak', 'completedAt']) if (JSON.stringify(a[key]) !== JSON.stringify(item[key])) problems.push(`${item.title ?? item.name}: ${key}`);
    if ((a.completions?.length ?? 0) !== (item.completions?.length ?? 0)) problems.push(`${item.title ?? item.name}: completions`);
  }
  const known = new Set(expected.map(([item]) => item.id));
  for (const a of state.actions) if (!known.has(a.id)) problems.push(`extra ${a.title ?? a.name}`);
  return problems;
}

test('after every common operation, actions matches tasks and habits exactly', () => {
  const f = fixture(), s = () => f.core.getState();
  const steps = [];
  const run = (label, op) => { op(); steps.push([label, divergences(JSON.parse(JSON.stringify(s())))]); };
  const t1 = s().addTask({ title: 'Limpar pia' });
  run('addTaskItem', () => s().addTaskItem(t1.id, { title: 'Tirar as coisas' }));
  run('completeTaskItem', () => s().completeTaskItem(t1.id, s().tasks.find(t => t.id === t1.id).childItems[0].id));
  run('completeTask', () => s().completeTask(t1.id, 10));
  const t2 = s().addTask({ title: 'Outra' });
  run('moveTaskUp', () => s().moveTaskUp(t2.id));
  run('duplicateTask', () => s().duplicateTask(t1.id));
  const h1 = s().addHabit({ title: 'Ler 20 min', recurrenceType: 'DAILY', recurrenceConfig: {} });
  run('addHabitChild', () => s().addHabitChild(h1.id, { title: 'Escolher livro' }));
  run('completeHabit', () => s().completeHabit(h1.id, 20));
  run('duplicateHabit', () => s().duplicateHabit(h1.id));
  run('deleteHabitChild', () => s().deleteHabitChild(s().habits.find(h => h.id === h1.id).childHabits[0].id));
  run('deleteTask', () => s().deleteTask(t2.id));
  for (const [label, problems] of steps) assert.deepEqual(problems, [], label);
});

test('a stale actions copy saved by an older version is rebuilt when the store loads', async () => {
  const f = fixture(), s = () => f.core.getState();
  s().addTask({ title: 'Encargo' });
  s().addHabit({ title: 'Ciclo', recurrenceType: 'DAILY', recurrenceConfig: {} });
  const key = f.STORE_KEYS.core;
  const saved = JSON.parse(f.memory.get(key));
  saved.state.actions = [{ ...saved.state.actions[0], title: 'velho' }, { id: 'orphan', title: 'passo removido', lifecycleType: null }];
  f.memory.set(key, JSON.stringify(saved));
  await f.core.persist.rehydrate();
  assert.deepEqual(divergences(JSON.parse(JSON.stringify(s()))), []);
  assert.equal(s().actions.some(a => a.id === 'orphan'), false);
});

test('a step completed before 11d keeps its date: it moves from the old copy into the step, and nothing else changes', async () => {
  const f = fixture(), s = () => f.core.getState();
  const task = s().addTask({ title: 'Limpar pia' });
  s().addTaskItem(task.id, { title: 'Tirar as coisas' });
  const item = s().tasks.find(t => t.id === task.id).childItems[0];
  s().completeTaskItem(task.id, item.id);
  // Simulate the old layout: the date only on the actions copy, not on the step.
  const key = f.STORE_KEYS.core, saved = JSON.parse(f.memory.get(key));
  const step = saved.state.tasks.find(t => t.id === task.id).childItems[0];
  const when = '2026-11-20T10:00:00.000Z';
  delete step.completedAt;
  saved.state.actions = saved.state.actions.map(a => a.id === item.id ? { ...a, completedAt: when } : a);
  f.memory.set(key, JSON.stringify(saved));
  await f.core.persist.rehydrate();
  const after = s().tasks.find(t => t.id === task.id).childItems[0];
  assert.equal(new Date(after.completedAt).toISOString(), when, 'the step keeps the date it had');
  assert.equal(new Date(s().actions.find(a => a.id === item.id).completedAt).toISOString(), when, 'and actions shows it');
  assert.ok(after.completionXp, 'its XP receipt stays');
});

test('completing a step now stamps the date on the step itself; undoing clears it', () => {
  const f = fixture(), s = () => f.core.getState();
  const task = s().addTask({ title: 'Encargo' });
  s().addTaskItem(task.id, { title: 'Passo' });
  s().addTaskItem(task.id, { title: 'Outro passo' });
  const item = s().tasks.find(t => t.id === task.id).childItems[0];
  s().completeTaskItem(task.id, item.id);
  assert.ok(s().tasks.find(t => t.id === task.id).childItems[0].completedAt);
  s().uncompleteTaskItem(task.id, item.id);
  assert.equal(s().tasks.find(t => t.id === task.id).childItems[0].completedAt, null);
});
