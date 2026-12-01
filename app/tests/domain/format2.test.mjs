import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

// Format 2 (items 11c + 12d): each thing saved once, executed facts in `events`, nothing derived.
const out = await build({ stdin: { contents: `export * from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { encodeCore, decodeCore, encodeCoreFaithfully, canonicalJson } = mod.exports;
const { achievementPlan } = loadComponent('src/lib/achievement-completion.ts');
const plain = value => JSON.parse(JSON.stringify(value));

/** A state with every kind of record the app saves today, in two profiles. */
function rich() {
  const f = fixture(), s = () => f.core.getState();
  s().createAccount('Primeiro', true);
  const day = new Date();
  // Ciclo with a sub-cycle, a counter and completions.
  const habit = s().addHabit({ name: 'Respirar', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().addHabitChild(habit.id, { name: 'Contar', elementId: 'agua', plannedPoints: 2 });
  s().completeHabit(habit.id, 10, day);
  const counter = s().addHabit({ name: 'Água', elementId: 'agua', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().configureHabitDailyTracking(counter.id, { target: 8, step: 1, unit: 'copos' });
  s().recordHabitQuantity(counter.id, day); s().recordHabitQuantity(counter.id, day);
  // Encargo with steps, one completed on its own; a plain encargo completed.
  const parent = s().addTask({ title: 'Limpar', elementId: 'terra' });
  s().addTaskItem(parent.id, { title: 'Pia' }); s().addTaskItem(parent.id, { title: 'Chão' });
  s().completeTaskItem(parent.id, s().tasks.find(t => t.id === parent.id).childItems[0].id);
  const plainTask = s().addTask({ title: 'Escrever', elementId: 'fogo' });
  s().completeTask(plainTask.id, 20);
  // Native workout, on its own and on a workout cycle (twin completion).
  s().completeNativeAction({ sessionId: crypto.randomUUID(), title: 'Treino A', baseValue: 3, durationSeconds: 1800, completedAt: new Date().toISOString(), effortLevel: 2 });
  const workoutCycle = s().addHabit({ name: 'Treino B', elementId: 'terra', recurrenceType: 'DAILY', recurrenceConfig: {}, sourceModule: 'modulo_treino', sourceRefId: 'b' });
  s().completeNativeAction({ sessionId: crypto.randomUUID(), habitId: workoutCycle.id, title: 'Treino B', baseValue: 2, durationSeconds: 1200, completedAt: new Date().toISOString(), effortLevel: 2 });
  // A journey with its own encargo and ciclo, concluded with both bonuses.
  const quest = s().addQuest({ title: 'Jornada', xpBonus: 30, bonusAutomatico: false, elementId: 'ar' });
  s().addTaskToQuest(quest.id, { title: 'Passo da jornada', elementId: 'fogo' });
  s().addHabitToQuest(quest.id, { name: 'Ciclo da jornada', elementId: 'agua', recurrenceType: 'DAILY', recurrenceConfig: {} });
  const questTask = s().tasks.find(t => t.title === 'Passo da jornada');
  s().completeTask(questTask.id, 15);
  s().setAchievementCompleted('quest', quest.id, true, s().currentAccountId, achievementPlan(s(), 'quest', quest.id).signature);
  // An obra with a mission and the journey inside it.
  const project = s().addProject({ title: 'Obra', elementId: 'terra' });
  s().addMissionToProject(project.id, { title: 'Missão' });
  const mission = s().projects.find(p => p.id === project.id).missions[0];
  s().addTaskToMission(project.id, mission.id, { title: 'Tarefa da missão', elementId: 'terra' });
  s().updateProject(project.id, { quests: [s().quests.find(q => q.id === quest.id)] });
  // A Forja draft classified (Clareza do Ar).
  s().convertDraft(s().addDraft('Ideia').id, 'ACTION');
  // A legacy workout session in the workout store.
  const fit = f.fitness.getState(), profileId = s().currentAccountId;
  f.fitness.setState({ accountDataById: { ...fit.accountDataById, [profileId]: { ...(fit.accountDataById[profileId] ?? {}), gamificationLedger: [{ id: 'w1', sessionId: 's1', appliedAt: '2026-11-01T10:00:00Z', xpAwarded: 12, earthPoints: 24 }] } } });
  // A second profile with its own progress; the first one becomes a saved profile.
  s().createAccount('Segundo', false);
  const other = s().addHabit({ name: 'Ler', elementId: 'fogo', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(other.id, 5, day);
  s().switchAccount(profileId);
  const snapshot = plain(f.captureProgress('http://fixture.test'));
  return { f, core: snapshot.stores.core.state, fitness: snapshot.stores.fitness.state, profileId };
}

test('the codec is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('format 2 saves each thing once: no derived lists, no copies, no balances', () => {
  const { core, profileId } = rich();
  const encoded = encodeCore(core);
  assert.equal('actions' in encoded, false);
  assert.equal('executionLogs' in encoded, false);
  assert.equal(['xp_fire', 'xp_water', 'xp_air', 'xp_earth'].some(key => key in encoded.user), false, 'XP is the sum of the events');
  assert.equal(profileId in encoded.accountDataById, false, 'the active profile lives only at the top level');
  assert.equal(Object.keys(encoded.accountDataById).length, 1);
  const quest = encoded.quests[0];
  assert.ok(quest.tasks.length && quest.tasks.every(item => typeof item === 'string'), 'a journey keeps the ids of its encargos');
  assert.ok(quest.habits.every(item => typeof item === 'string'));
  assert.equal('completionBonus' in quest, false);
  const project = encoded.projects[0];
  assert.deepEqual(project.quests, [quest.id]);
  assert.ok(project.missions[0].tasks.every(item => typeof item === 'string'));
  for (const habit of encoded.habits) assert.deepEqual(habit.completions, []);
  const kinds = new Set(encoded.events.map(event => event.kind));
  assert.deepEqual([...kinds].sort(), ['clarity', 'cycle_completion', 'daily_entry', 'execution', 'goal_bonus', 'task_completion']);
  assert.ok(JSON.stringify(encoded).length < JSON.stringify(core).length, 'smaller than format 1');
});

test('decoding gives back what the app holds: every list, every record, the derived values', () => {
  const { core, fitness } = rich();
  const decoded = decodeCore(plain(encodeCore(core)), fitness);
  for (const key of ['tasks', 'habits', 'quests', 'projects', 'executionLogs', 'actions', 'drafts', 'accounts', 'cycleSequences', 'sequenceMemberships', 'commitments', 'customAreas', 'onboarding', 'customSubareas', 'linkedSubareasByAreaId']) {
    assert.equal(canonicalJson(plain(decoded[key])), canonicalJson(core[key]), key);
  }
  assert.equal(canonicalJson(plain(decoded.user)), canonicalJson(core.user), 'XP balances are rebuilt from the events, legacy workouts included');
  const saved = Object.keys(core.accountDataById).find(id => id !== core.currentAccountId);
  assert.equal(canonicalJson(plain(decoded.accountDataById[saved])), canonicalJson(core.accountDataById[saved]), 'a saved profile comes back whole');
  assert.equal(canonicalJson(encodeCore(decoded)), canonicalJson(encodeCore(core)), 'encoding is stable');
});

test('the decoded state opens in the app exactly as the original', async () => {
  const { core, fitness, f } = rich();
  const decoded = decodeCore(plain(encodeCore(core)), fitness);
  const reopened = fixture([...f.memory]);
  reopened.core.setState(decoded);
  await new Promise(resolve => setTimeout(resolve, 0));
  reopened.core.getState().refreshDerived();
  const state = reopened.core.getState();
  for (const key of ['tasks', 'habits', 'quests', 'projects', 'actions', 'executionLogs']) assert.equal(canonicalJson(plain(state[key])), canonicalJson(core[key]), key);
  assert.equal(canonicalJson(plain(state.user)), canonicalJson(core.user));
});

test('the guard accepts a faithful state and refuses one the way back would change', () => {
  const { core, fitness } = rich();
  assert.ok(encodeCoreFaithfully(core, fitness));
  // Two ciclos sharing an id: their completions could not be told apart on the way back.
  const twin = plain(core);
  twin.habits.push({ ...twin.habits[0], name: 'Cópia com o mesmo id' });
  assert.equal(encodeCoreFaithfully(twin, fitness), null);
});

test('a copy whose original is gone stays whole; an id with nothing behind it is dropped', () => {
  const { core, fitness } = rich();
  const orphan = { id: 'apagado', title: 'Encargo apagado', isCompleted: false, childItems: [] };
  const state = plain(core);
  state.quests[0].tasks.push(orphan);
  const encoded = encodeCore(state);
  assert.deepEqual(encoded.quests[0].tasks.at(-1), orphan);
  encoded.quests[0].habits.push('sumiu');
  const decoded = decodeCore(encoded, fitness);
  assert.deepEqual(decoded.quests[0].tasks.at(-1), orphan);
  assert.equal(decoded.quests[0].habits.length, core.quests[0].habits.length);
});
