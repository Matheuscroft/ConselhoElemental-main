import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// ADR-005, stage 1: the saved progress (format 2) as one row per record, and back, exactly.
const out = await build({ stdin: { contents: `export * from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { toRecords, fromRecords, recordsFaithfully, canonicalJson, SYNC_TABLES } = mod.exports;
const same = (a, b) => canonicalJson(a) === canonicalJson(b);
const roundTrip = states => fromRecords(toRecords(states));

/** The format 2 states the account receives today, from progress built through the real stores. */
async function savedStates(build) {
  const f = fixture(); build(f.core.getState, f);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { core: archive.stores.core.state, fitness: archive.stores.fitness.state };
}
const emptyFitness = { customExercises: [], templates: [], activeNativeSession: null, nativeHistory: [], nativeCheckins: {}, bodyMeasurements: [], ratings: [] };
const workouts = {
  customExercises: [{ id: 'ex-1', name: 'Remada curvada', modality: 'strength' }],
  templates: [{ id: 'tpl-1', name: 'Treino A', exercises: [{ id: 'pe-1', exerciseId: 'ex-1', order: 0, sets: [] }] }, { id: 'tpl-2', name: 'Treino B', exercises: [] }],
  activeNativeSession: { id: 'sess-live', templateId: 'tpl-1', startedAt: '2026-12-02T10:00:00.000Z', exercises: [] },
  nativeHistory: [{ id: 'sess-1', status: 'completed', templateId: 'tpl-1' }, { id: 'sess-2', status: 'completed', templateId: 'tpl-2' }],
  nativeCheckins: { 'habit-x': { id: 'sess-c1', executionMode: 'CHECKIN', exercises: [] }, 'habit-y': { id: 'sess-c2', executionMode: 'CHECKIN', exercises: [] } },
  bodyMeasurements: [{ id: 'm-1', measuredAt: '2026-12-01T08:00:00.000Z', weightKg: 80 }],
  ratings: [{ sessionId: 'sess-1', stars: 4, createdAt: '2026-12-01T09:00:00.000Z', updatedAt: '2026-12-01T09:00:00.000Z' }],
};

test('the adapter is pure: no stores, storage, network or account code', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('realistic progress comes back exactly: steps at any depth, executed records, goals with links, sequences, areas', async () => {
  const states = await savedStates(s => {
    const task = s().addTask({ title: 'Limpar a casa', elementId: 'terra', baseValue: 3 });
    s().addTaskItem(task.id, { title: 'Banheiro' });
    const bathroom = s().tasks.find(t => t.id === task.id).childItems[0];
    s().addTaskItem(task.id, { title: 'Pia' }, bathroom.id);
    const done = s().addTask({ title: 'Pagar conta', elementId: 'fogo', baseValue: 2 });
    s().completeTask(done.id, 15);
    const habit = s().addHabit({ title: 'Ler 20 min', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
    s().addHabitChild(habit.id, { title: 'Escolher livro' });
    s().completeHabit(habit.id, 20);
    const other = s().addHabit({ title: 'Meditar', elementId: 'agua', recurrenceType: 'DAILY', recurrenceConfig: {} });
    const quest = s().addQuest({ title: 'Resolver o correio', elementId: 'terra' });
    s().addTaskToQuest(quest.id, { title: 'Imprimir o código' });
    const project = s().addProject({ title: 'Ficar forte', elementId: 'terra' });
    s().addMissionToProject(project.id, { title: 'Semestre 1' });
    const mission = s().projects.find(p => p.id === project.id).missions[0];
    s().addTaskToMission(project.id, mission.id, { title: 'Avaliação física' });
    s().addHabitToMission?.(project.id, mission.id, other.id);
    const sequence = s().createCycleSequence({ name: 'Rotação', recurrenceType: 'DAILY', recurrenceConfig: {} });
    s().addHabitToSequence(sequence.id, habit.id); s().addHabitToSequence(sequence.id, other.id);
    s().addCommitment({ title: 'Consulta', date: new Date('2026-12-10T12:00:00Z') });
    s().addDraft('Ideia solta', 'notas');
    const area = s().addCustomArea('Música', 'ar');
    s().addCustomSubarea(area.id, 'Violão', 'ar', '#88f');
  });
  const rows = toRecords({ ...states, fitness: workouts });
  assert.ok(same(roundTrip({ ...states, fitness: workouts }), { ...states, fitness: workouts }), 'the way back gives the same format 2 content');
  assert.ok(recordsFaithfully({ ...states, fitness: workouts }));

  const byTable = Object.groupBy(rows, row => row.table);
  assert.deepEqual(Object.keys(byTable).filter(table => !SYNC_TABLES.includes(table)), [], 'only the tables of the model');
  const actions = byTable.actions;
  const titled = title => actions.find(row => (row.data.title ?? row.data.name) === title);
  assert.equal(titled('Pia').parentId, titled('Banheiro').id, 'a step of a step points to its parent');
  assert.equal(titled('Banheiro').parentId, titled('Limpar a casa').id);
  assert.equal(titled('Escolher livro').kind, 'habit');
  assert.ok(!('childItems' in titled('Limpar a casa').data), 'steps are rows of their own, not nested in the data');
  assert.ok(byTable.events.some(row => row.kind === 'task_completion' && row.parentId === titled('Pagar conta').id), 'what an encargo executed is an event');
  assert.ok(byTable.events.some(row => row.kind === 'cycle_completion' && row.parentId === titled('Ler 20 min').id), 'a cycle completion is an event');
  const goals = byTable.goals;
  assert.deepEqual(goals.map(row => row.kind).sort(), ['journey', 'mission', 'work']);
  assert.equal(goals.find(row => row.kind === 'mission').parentId, goals.find(row => row.kind === 'work').id, 'a mission belongs to its obra');
  assert.ok(byTable.goal_items.every(row => typeof row.data.itemId === 'string'), 'goals hold links, not copies');
  assert.ok(byTable.goal_items.some(row => row.data.itemId === titled('Imprimir o código').id), 'an encargo created inside a journey is an action plus a link');
  assert.equal(byTable.sequence_items.length, 2);
  assert.deepEqual(byTable.sequences.map(row => row.kind).sort(), ['commitment', 'rotation']);
  assert.deepEqual(byTable.custom_areas.map(row => row.kind).sort(), ['area', 'subarea']);
  assert.equal(byTable.profile.length, 1);
  assert.equal(new Set(rows.map(row => `${row.table}|${row.id}`)).size, rows.length, 'every row is unique in its table');
});

test('every Treinos situation is a row: history, check-in per ciclo, the active session, ratings by session', () => {
  const states = { core: { events: [], customAreas: [], actions: [], cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [], user: { name: 'A' }, onboarding: {}, customSubareas: {} }, fitness: workouts };
  const rows = toRecords(states);
  const sessions = rows.filter(row => row.table === 'workout_sessions');
  assert.deepEqual(sessions.map(row => row.kind).sort(), ['active', 'checkin', 'checkin', 'done', 'done']);
  assert.equal(sessions.find(row => row.data.id === 'sess-c2').parentId, 'habit-y', 'a check-in points to its ciclo');
  assert.equal(rows.find(row => row.table === 'workout_ratings').id, 'sess-1', 'a rating is identified by its session');
  assert.ok(same(roundTrip(states), states));
  const idle = { ...states, fitness: { ...workouts, activeNativeSession: null, nativeCheckins: {} } };
  assert.ok(same(roundTrip(idle), idle), 'no active session and no check-ins come back as they were');
});

test('an empty list and an absent one come back as they were, and so does an empty subarea group', () => {
  const core = { events: [], customAreas: [], cycleSequences: [], sequenceMemberships: [], commitments: [], drafts: [], user: {}, onboarding: {},
    // Encargos and ciclos come flat (D.3 part 2): their step lists are not in format 2.
    actions: [{ kind: 'task', id: 't1', title: 'Encargo' }, { kind: 'task', id: 't2', title: 'Outro' }, { kind: 'habit', id: 'h1', title: 'Ciclo', completions: [], dailyEntries: [] }],
    quests: [{ id: 'q1', title: 'Jornada', tasks: [] }, { id: 'q2', title: 'Outra' }],
    projects: [{ id: 'p1', title: 'Obra', missions: [], quests: [] }],
    customSubareas: { 'area-sem-nada': [] } };
  const states = { core, fitness: emptyFitness };
  assert.ok(same(roundTrip(states), states));
});

test('a copy whose original is gone stays whole inside its goal, in its place', () => {
  const core = { events: [], customAreas: [], cycleSequences: [], sequenceMemberships: [], commitments: [], drafts: [], user: {}, onboarding: {}, customSubareas: {}, projects: [],
    actions: [{ kind: 'task', id: 't1', title: 'Original' }],
    quests: [{ id: 'q1', title: 'Jornada', tasks: ['t1', { id: 'gone', title: 'Só a cópia' }] }] };
  const states = { core, fitness: emptyFitness };
  const links = toRecords(states).filter(row => row.table === 'goal_items');
  assert.deepEqual(links.map(row => row.data.itemId ?? row.data.copy.title), ['t1', 'Só a cópia']);
  assert.ok(same(roundTrip(states), states));
});

test('the order of the rows does not matter: positions rebuild every list', async () => {
  const states = await savedStates(s => {
    for (const title of ['Um', 'Dois', 'Três']) s().addTask({ title });
    const h = s().addHabit({ title: 'Ciclo', recurrenceType: 'DAILY', recurrenceConfig: {} });
    for (const name of ['a', 'b', 'c']) s().addHabitChild(h.id, { title: name });
  });
  const rows = toRecords({ ...states, fitness: workouts });
  const shuffled = [...rows].reverse();
  assert.ok(same(fromRecords(shuffled), { ...states, fitness: workouts }));
});

test('a record without an id, a repeated id or a reserved field is not turned into rows', () => {
  const base = { events: [], customAreas: [], cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [], user: {}, onboarding: {}, customSubareas: {} };
  for (const actions of [[{ kind: 'task', title: 'sem id' }], [{ kind: 'task', id: 'x' }, { kind: 'task', id: 'x' }], [{ kind: 'task', id: 'x' }, { kind: 'habit', id: 'x' }], [{ kind: 'task', id: 'x', $lists: [] }], [{ id: 'x' }], [{ kind: 'outro', id: 'x' }]]) {
    assert.equal(recordsFaithfully({ core: { ...base, actions }, fitness: emptyFitness }), null, JSON.stringify(actions));
  }
});

test('D.3 part 2: steps go up as rows of their parent and come back flat; rows still say where the steps were, for a device on the version before', () => {
  const core = { events: [], customAreas: [], cycleSequences: [], sequenceMemberships: [], commitments: [], drafts: [], user: {}, onboarding: {}, customSubareas: {}, projects: [],
    actions: [{ kind: 'task', id: 't', title: 'Encargo', parentId: 'q' }, { kind: 'task', id: 's', title: 'Passo', parentId: 't' }, { kind: 'task', id: 'n', title: 'Neto', parentId: 's' }, { kind: 'task', id: 'u', title: 'Outro', parentId: null }],
    quests: [{ id: 'q', title: 'Jornada', tasks: ['t'] }] };
  const rows = toRecords({ core, fitness: emptyFitness }).filter(row => row.table === 'actions');
  assert.deepEqual(rows.map(row => [row.id, row.parentId, row.position, row.data.$lists]), [['t', null, 0, ['childItems']], ['s', 't', 0, ['childItems']], ['n', 's', 0, ['childItems']], ['u', null, 1, ['childItems']]]);
  assert.ok(same(roundTrip({ core, fitness: emptyFitness }), { core, fitness: emptyFitness }));
  // A row written by the version before kept a first-level step's own parentId empty: the row's parent fills it.
  const old = toRecords({ core, fitness: emptyFitness }).map(row => row.id === 's' ? { ...row, data: { ...row.data, parentId: null } } : row);
  assert.deepEqual(fromRecords(old).core.actions.map(item => [item.id, item.parentId]), [['t', 'q'], ['s', 't'], ['n', 's'], ['u', null]]);
});
