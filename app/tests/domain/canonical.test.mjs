import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Item 11b: one canonical read of the progress, following docs/01-Domain-Core/00-Entidades.md.
const out = await build({ stdin: { contents: `export * from './src/lib/domain/canonical';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { readCanonical } = mod.exports;
const plain = state => JSON.parse(JSON.stringify(state));

test('the adapter is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('every encargo, ciclo and step appears once, with kind, parent and step type, read from tasks/habits and not from the incomplete actions copy', () => {
  const f = fixture(), s = () => f.core.getState();
  const task = s().addTask({ title: 'Limpar pia' });
  s().addTaskItem(task.id, { title: 'Tirar as coisas' });
  const habit = s().addHabit({ title: 'Ler 20 min', recurrenceType: 'DAILY', recurrenceConfig: { until: '2027-06-30' } });
  s().addHabitChild(habit.id, { title: 'Escolher livro' });
  s().duplicateTask(task.id); s().duplicateHabit(habit.id); s().completeHabit(habit.id, 20);
  const state = plain(s());
  const viaStore = readCanonical(state);
  const withoutActions = readCanonical({ ...state, actions: [] });
  assert.deepEqual(withoutActions.actions, viaStore.actions, 'the parallel actions list is not a source');
  const byTitle = Object.fromEntries(viaStore.actions.map(a => [a.title, a]));
  assert.equal(viaStore.actions.length, new Set(viaStore.actions.map(a => a.id)).size, 'no duplicates');
  assert.equal(byTitle['Limpar pia'].kind, 'task');
  assert.equal(byTitle['Limpar pia (cópia)'].kind, 'task', 'duplicates the actions copy misses are here');
  assert.equal(byTitle['Ler 20 min'].kind, 'habit');
  assert.deepEqual(byTitle['Ler 20 min'].recurrence.type, 'DAILY');
  assert.equal(byTitle['Ler 20 min'].endsOn, '2027-06-30');
  const step = viaStore.actions.find(a => a.title === 'Tirar as coisas');
  assert.equal(step.kind, null); assert.equal(step.parentId, task.id); assert.equal(step.stepType, 'valuable');
  const child = viaStore.actions.find(a => a.title === 'Escolher livro' && a.parentId === habit.id);
  assert.ok(child, 'a ciclo step keeps its parent');
  assert.deepEqual(viaStore.issues, []);
});

test('journeys, grandes obras and missions become goals; their embedded copies become links in order; stale copies from older archives are reported', () => {
  const f = fixture(), s = () => f.core.getState();
  const quest = s().addQuest({ title: 'Correio' });
  s().addTaskToQuest(quest.id, { title: 'Comprar papel' });
  s().addTaskToQuest(quest.id, { title: 'Imprimir código' });
  const project = s().addProject({ title: 'Ficar forte' });
  s().addMissionToProject(project.id, { title: 'Fase 1' });
  const mission = s().projects.find(p => p.id === project.id).missions[0];
  s().addTaskToMission(project.id, mission.id, { title: 'Avaliação física' });
  const paper = s().quests.find(q => q.id === quest.id).tasks.find(t => t.title === 'Comprar papel');
  s().updateTask(paper.id, { title: 'Comprar papel kraft' });
  const result = readCanonical(plain(s()));
  const goals = Object.fromEntries(result.goals.map(g => [g.title, g]));
  assert.equal(goals['Correio'].kind, 'journey');
  assert.equal(goals['Ficar forte'].kind, 'work');
  assert.equal(goals['Fase 1'].kind, 'mission');
  assert.equal(goals['Fase 1'].parentId, project.id);
  const inQuest = result.goalItems.filter(i => i.goalId === quest.id).sort((a, b) => a.position - b.position).map(i => result.actions.find(a => a.id === i.itemId)?.title);
  assert.equal(inQuest.length, 2);
  assert.ok(result.goalItems.some(i => i.goalId === mission.id), 'the mission links its encargo');
  assert.equal(result.actions.filter(a => a.title.startsWith('Comprar papel')).length, 1, 'linked, never duplicated');
  assert.deepEqual(result.issues, [], 'the store keeps the copies current (11d-2)');
  // A stale copy coming from an older saved archive is still reported.
  const old = plain(s()); old.quests = old.quests.map(q => q.id === quest.id ? { ...q, tasks: q.tasks.map(t => ({ ...t, title: 'nome velho' })) } : q);
  assert.ok(readCanonical(old).issues.some(issue => /desatualizada/.test(issue)), 'the stale copy inside the journey is reported');
  assert.ok(!('tasks' in goals['Correio'].details) && 'xpBonus' in goals['Correio'].details, 'only kind-specific fields go to details');
});

test('an item that exists only inside a goal is kept as its own action and reported; old names are translated in one place', () => {
  const state = {
    tasks: [{ id: 't1', title: 'Solto', areaPrimaryId: 'area-a', subareaPrimaryId: 'sub-a', dueDate: '2026-12-05T15:00:00.000Z', displayOrder: 3, description: 'nota', childItems: [{ id: 's1', title: 'Texto', semanticType: 'text' }, { id: 's2', title: 'Marca', semanticType: 'structural' }] }],
    habits: [], actions: [],
    quests: [{ id: 'q1', title: 'Só aqui', tasks: [{ id: 'orfa', title: 'Órfã' }], habits: [], itemOrder: ['orfa'] }],
    projects: [],
  };
  const result = readCanonical(state);
  const solto = result.actions.find(a => a.id === 't1');
  assert.deepEqual([solto.areaId, solto.subareaId, solto.notes, solto.sortOrder], ['area-a', 'sub-a', 'nota', 3]);
  assert.match(solto.dueOn, /^2026-12-0[45]$/);
  assert.deepEqual(result.actions.filter(a => a.parentId === 't1').map(a => a.stepType), ['note', 'valueless']);
  assert.ok(result.actions.some(a => a.id === 'orfa' && a.kind === 'task'));
  assert.ok(result.issues.some(issue => /existe só dentro/.test(issue)));
});
