import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// D.3 part 1: one name per field in encargos, ciclos and steps (docs/01-Domain-Core/00-Entidades.md §1).
const out = await build({ stdin: { contents: `export * from './src/lib/domain/canonical-fields';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { canonicalList, FIELD_SYNONYMS } = mod.exports;
const CORE = 'conselho-elemental-storage';
const f2 = await build({ stdin: { contents: `export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const f2mod = { exports: {} };
new Function('module', 'exports', f2.outputFiles[0].text)(f2mod, f2mod.exports);
const { encodeCore, decodeCore } = f2mod.exports;

test('the conversion is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup|sync/.test(path)), []);
});

test('the old name goes into the kept one only when that is empty; the old one is dropped; steps at any depth too; untouched lists stay the same array', () => {
  const steps = [{ id: 's', name: 'Passo antigo', parentId: 'h', childHabits: [{ id: 'n', name: 'Neto', title: '', parentId: 's', childHabits: [] }] }];
  const habits = [{ id: 'h', name: 'Ler', title: 'Ler', parentId: null, childHabits: steps }, { id: 'o', name: 'Só o antigo', parentId: null, childHabits: [] }];
  const done = canonicalList(habits, 'childHabits');
  assert.deepEqual(done, [
    { id: 'h', title: 'Ler', parentId: null, childHabits: [{ id: 's', title: 'Passo antigo', parentId: 'h', childHabits: [{ id: 'n', title: 'Neto', parentId: 's', childHabits: [] }] }] },
    { id: 'o', title: 'Só o antigo', parentId: null, childHabits: [] },
  ]);
  assert.equal(habits[0].name, 'Ler', 'the input is not changed');
  const clean = [{ id: 'x', title: 'Novo', parentId: null, childItems: [{ id: 'y', title: 'Passo', parentId: 'x', childItems: [] }] }];
  assert.equal(canonicalList(clean, 'childItems'), clean);
  // When both are set and differ, the kept field wins (none did on the account, measured 03/12/2026).
  assert.equal(canonicalList([{ id: 'd', name: 'antigo', title: 'atual' }], 'childItems')[0].title, 'atual');
  assert.deepEqual(FIELD_SYNONYMS.map(([old]) => old), ['name', 'areaPrimaryId', 'subareaPrimaryId', 'displayOrder']);
});

test('progress saved with the old field opens in single names, saves them back, and keeps every XP and score', () => {
  // Saved by the previous version: ciclos and their steps carried `name` beside `title`.
  const before = fixture(), s = () => before.core.getState();
  const habit = s().addHabit({ title: 'Ler', elementId: 'ar', plannedPoints: 4, plannedTimeMinutes: 10 });
  s().addHabitChild(habit.id, { title: 'Escolher livro', elementId: 'ar', plannedPoints: 2 });
  s().completeHabit(habit.id, 10);
  const saved = JSON.parse(before.memory.get(CORE));
  const addName = item => ({ ...item, name: item.title, ...(item.childHabits ? { childHabits: item.childHabits.map(addName) } : {}) });
  saved.state.habits = saved.state.habits.map(addName);
  const user = JSON.stringify(saved.state.user);

  const after = fixture([[CORE, JSON.stringify(saved)]]), t = () => after.core.getState();
  const walk = items => items.flatMap(item => [item, ...walk(item.childHabits ?? [])]);
  assert.deepEqual(walk(t().habits).map(item => [item.title, 'name' in item]), [['Ler', false], ['Escolher livro', false]]);
  assert.equal(JSON.stringify(t().user), user, 'XP and score are identical');
  assert.doesNotMatch(after.memory.get(CORE), /"name":"(Ler|Escolher livro)"/, 'saved back without the old field');
});

test('part 2: a step names its parent (a first-level step of an encargo kept null) and every item has its step list; a root keeps its journey', () => {
  const tasks = [{ id: 't', title: 'Encargo', parentId: 'quest-1', childItems: [{ id: 's', title: 'Passo', parentId: null, taskId: 't' }] }, { id: 'u', title: 'Sem passos', parentId: null }];
  assert.deepEqual(canonicalList(tasks, 'childItems'), [
    { id: 't', title: 'Encargo', parentId: 'quest-1', childItems: [{ id: 's', title: 'Passo', parentId: 't', taskId: 't', childItems: [] }] },
    { id: 'u', title: 'Sem passos', parentId: null, childItems: [] },
  ]);
});

test('part 2: format 2 keeps the steps flat, each after its parent, and opens a copy saved nested the same; XP identical', () => {
  const app = fixture(), s = () => app.core.getState();
  const task = s().addTask({ title: 'Encargo' });
  s().addTaskItem(task.id, { title: 'Passo' });
  const step = s().tasks[0].childItems[0];
  s().addTaskItem(task.id, { title: 'Neto', baseValue: 3 }, step.id);
  const grandchild = s().tasks[0].childItems[0].childItems[0];
  s().completeTaskItem(task.id, grandchild.id);
  const habit = s().addHabit({ title: 'Ler', elementId: 'ar', plannedPoints: 4 });
  s().addHabitChild(habit.id, { title: 'Escolher', elementId: 'ar', plannedPoints: 2 });
  const memory = JSON.parse(JSON.stringify(s()));
  const encoded = encodeCore(memory);
  assert.deepEqual(encoded.actions.map(item => [item.kind, item.title, item.parentId, 'childItems' in item || 'childHabits' in item]),
    [['task', 'Encargo', null, false], ['task', 'Passo', task.id, false], ['task', 'Neto', step.id, false], ['habit', 'Ler', null, false], ['habit', 'Escolher', habit.id, false]]);
  const back = decodeCore(encoded);
  assert.deepEqual(back.tasks, memory.tasks, 'the steps come back inside, as the app holds them');
  assert.ok(memory.user.xp_earth > 0, 'the completed step paid XP');
  assert.deepEqual(back.user, memory.user, 'XP and score are identical');
  // A copy saved before part 2 (steps nested) opens the same.
  const { actions: _saved, ...rest } = encoded;
  const nested = { ...rest, habits: encoded.actions.filter(item => item.kind === 'habit').map(({ kind, ...item }) => item), tasks: memory.tasks.map(({ childItems, ...rest }) => ({ ...rest, childItems: childItems.map(({ parentId, ...child }) => ({ ...child, parentId: null })) })) };
  assert.deepEqual(decodeCore(nested).tasks.map(item => item.childItems.map(child => [child.title, child.parentId])), [[['Passo', task.id]]]);
});

test('part 4: one order field (sortOrder) and no children id list; reordering encargos still works; XP identical', () => {
  const tasks = [{ id: 't', title: 'Encargo', parentId: null, displayOrder: 3, children: [], childItems: [{ id: 's', title: 'Passo', parentId: 't', displayOrder: 1, sortOrder: 1, children: [], childItems: [] }] }];
  assert.deepEqual(canonicalList(tasks, 'childItems'), [{ id: 't', title: 'Encargo', parentId: null, sortOrder: 3, childItems: [{ id: 's', title: 'Passo', parentId: 't', sortOrder: 1, childItems: [] }] }]);
  const app = fixture(), s = () => app.core.getState();
  const first = s().addTask({ title: 'Primeiro' }), second = s().addTask({ title: 'Segundo' });
  s().completeTask(first.id, 10);
  const before = JSON.stringify(s().user);
  s().reorderTasks([second.id, first.id]);
  assert.deepEqual([...s().tasks].sort((a, b) => a.sortOrder - b.sortOrder).map(task => task.title), ['Segundo', 'Primeiro']);
  assert.equal(JSON.stringify(s().user), before, 'XP and score are identical');
  const walk = items => items.flatMap(item => [item, ...walk(item.childItems ?? item.childHabits ?? [])]);
  assert.equal(walk([...s().tasks, ...s().habits, ...s().actions]).some(item => 'displayOrder' in item || 'children' in item), false);
});

test('no code reads or writes the old field of a ciclo any more', () => {
  const types = readFileSync('src/types/index.ts', 'utf8');
  const habit = types.slice(types.indexOf('export interface Habit extends Action'), types.indexOf('// SEQUENCIA DE CICLOS'));
  assert.doesNotMatch(habit, /^\s*name:/m);
  for (const file of ['src/stores/app/habits.ts', 'src/stores/app/habit-children.ts', 'src/lib/progresso/eventos.ts', 'src/components/elemental/ActiveTimerBar.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /habitData\.name|habito\.name|acao\.name|activity\.name/, file);
  }
});
