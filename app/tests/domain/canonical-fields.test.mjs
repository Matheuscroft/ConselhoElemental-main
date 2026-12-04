import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// D.3 part 1: one name per field in encargos, ciclos and steps (docs/01-Domain-Core/00-Entidades.md §1).
const out = await build({ stdin: { contents: `export * from './src/lib/domain/canonical-fields';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { canonicalList, canonicalSequences } = mod.exports;
const CORE = 'conselho-elemental-storage';
const f2 = await build({ stdin: { contents: `export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const f2mod = { exports: {} };
new Function('module', 'exports', f2.outputFiles[0].text)(f2mod, f2mod.exports);
const { encodeCore, decodeCore } = f2mod.exports;

test('the conversion is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup|sync/.test(path)), []);
});

test('a step names its parent and every item has its step list; a root keeps its journey; a clean list stays the same array', () => {
  const clean = [{ id: 'x', title: 'Novo', parentId: null, childItems: [{ id: 'y', title: 'Passo', parentId: 'x', childItems: [] }] }];
  assert.equal(canonicalList(clean, 'childItems'), clean);
  const tasks = [{ id: 't', title: 'Encargo', parentId: 'quest-1', childItems: [{ id: 's', title: 'Passo', parentId: null, taskId: 't' }] }, { id: 'u', title: 'Sem passos', parentId: null }];
  assert.deepEqual(canonicalList(tasks, 'childItems'), [
    { id: 't', title: 'Encargo', parentId: 'quest-1', childItems: [{ id: 's', title: 'Passo', parentId: 't', taskId: 't', childItems: [] }] },
    { id: 'u', title: 'Sem passos', parentId: null, childItems: [] },
  ]);
});

test('format 2 keeps the steps flat, each after its parent, XP identical', () => {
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
});

test('one order field (sortOrder) and no children id list; reordering encargos still works; XP identical', () => {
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

test('the one-time conversion of old names is gone (04/12/2026): no code reads or writes them', () => {
  const sources = ['src/lib/domain/canonical-fields.ts', 'src/lib/domain/ledger.ts', 'src/lib/domain/canonical.ts', 'src/lib/domain/format2.ts', 'src/lib/sync/records.ts']
    .map(file => readFileSync(file, 'utf8')).join('\n');
  assert.doesNotMatch(sources, /areaPrimaryId|subareaPrimaryId|displayOrder|FIELD_SYNONYMS|FORMAT2_CORE_LISTS_BEFORE_ACTIONS/);

  const types = readFileSync('src/types/index.ts', 'utf8');
  const habit = types.slice(types.indexOf('export interface Habit extends Action'), types.indexOf('// SEQUENCIA DE CICLOS'));
  assert.doesNotMatch(habit, /^\s*name:/m);
  for (const file of ['src/stores/app/habits.ts', 'src/stores/app/habit-children.ts', 'src/lib/progresso/eventos.ts', 'src/components/elemental/ActiveTimerBar.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /habitData\.name|habito\.name|acao\.name|activity\.name/, file);
  }
});

test('a rotation keeps one state, status: a saved isActive becomes ACTIVE or PAUSED, a Treinos plan stays PLANNING', () => {
  const saved = [
    { id: 'antiga-ativa', isActive: true }, { id: 'antiga-pausada', isActive: false },
    { id: 'treino-plano', status: 'PLANNING', isActive: false }, { id: 'treino-ativo', status: 'ACTIVE', isActive: true }, { id: 'pausada', status: 'PAUSED', isActive: false },
  ];
  assert.deepEqual(canonicalSequences(saved), [
    { id: 'antiga-ativa', status: 'ACTIVE' }, { id: 'antiga-pausada', status: 'PAUSED' },
    { id: 'treino-plano', status: 'PLANNING' }, { id: 'treino-ativo', status: 'ACTIVE' }, { id: 'pausada', status: 'PAUSED' },
  ]);
  const clean = [{ id: 'x', status: 'ACTIVE' }];
  assert.equal(canonicalSequences(clean), clean);
  // In the store: a rotation saved with isActive loads with status only; pausing and resuming flip it.
  const first = fixture(), f = () => first.core.getState();
  f().addHabit({ title: 'Ler', elementId: 'ar', plannedPoints: 1 });
  const stored = JSON.parse(first.memory.get(CORE));
  stored.state.cycleSequences = [{ id: 'seq', name: 'A/B', isActive: true, recurrenceType: 'DAILY', recurrenceConfig: {}, currentPosition: 0, lastCompletedDate: null, createdAt: new Date(), updatedAt: new Date() }];
  const app = fixture([[CORE, JSON.stringify(stored)]]), s = () => app.core.getState();
  assert.equal(s().cycleSequences[0].status, 'ACTIVE'); assert.equal('isActive' in s().cycleSequences[0], false);
  s().toggleCycleSequenceActive('seq'); assert.equal(s().cycleSequences[0].status, 'PAUSED');
  s().toggleCycleSequenceActive('seq'); assert.equal(s().cycleSequences[0].status, 'ACTIVE');
});
