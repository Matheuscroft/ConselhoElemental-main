import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

// Item 12: one ledger of what was executed; XP should be the sum of its events.
const out = await build({ stdin: { contents: `export * from './src/lib/domain/ledger';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { collectLedger, reconcileXp } = mod.exports;
const { achievementPlan } = loadComponent('src/lib/achievement-completion.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const zero = { fogo: 0, agua: 0, ar: 0, terra: 0 };

test('the ledger reader is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('every way of earning XP today leaves an event, and the stored XP is exactly their sum', () => {
  const f = fixture(), s = () => f.core.getState();
  const reconcile = () => reconcileXp({ core: plain(s()) });
  // Each item has an area of its element: with no area the points would wait for one (10/12/2026).
  // Cycle completion (air).
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: 'area-estudos', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 15);
  // Encargo completed (fire) and a step completed on its own (water).
  const task = s().addTask({ title: 'Escrever', elementId: 'fogo', areaId: 'area-carreira' });
  s().completeTask(task.id, 20);
  const other = s().addTask({ title: 'Limpar', elementId: 'agua', areaId: 'area-emocoes' });
  s().addTaskItem(other.id, { title: 'Pia' });
  s().addTaskItem(other.id, { title: 'Chão' });
  s().completeTaskItem(other.id, s().tasks.find(t => t.id === other.id).childItems[0].id);
  // Native workout (earth), through its execution log.
  s().completeNativeAction({ sessionId: crypto.randomUUID(), title: 'Treino A', baseValue: 3, durationSeconds: 1800, completedAt: new Date().toISOString(), effortLevel: 2 });
  // Journey bonus.
  const quest = s().addQuest({ title: 'Conquista', xpBonus: 40, elementId: 'ar' });
  s().setAchievementCompleted('quest', quest.id, true, achievementPlan(s(), 'quest', quest.id).signature);
  const result = reconcile();
  for (const el of ['fogo', 'agua', 'ar', 'terra']) assert.ok(result.stored[el] > 0, `${el} earned something`);
  assert.deepEqual(result.unexplained, zero, 'stored XP = sum of the ledger, per element');
  const sources = new Set(collectLedger({ core: plain(s()) }).map(event => event.source));
  assert.deepEqual([...sources].sort(), ['bonus', 'cycle', 'native', 'spark', 'step', 'task']);
});

test('undoing removes the event and the XP together', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: 'area-estudos', recurrenceType: 'DAILY', recurrenceConfig: {} });
  const day = new Date();
  s().completeHabit(habit.id, 15, day);
  const task = s().addTask({ title: 'Escrever', elementId: 'fogo', areaId: 'area-carreira' });
  s().completeTask(task.id, 20);
  s().uncompleteHabit(habit.id, day);
  s().uncompleteTask(task.id);
  const result = reconcileXp({ core: plain(s()) });
  assert.deepEqual(result.unexplained, zero);
  assert.equal(collectLedger({ core: plain(s()) }).length, 0);
});

test('the twin completion of a native workout cycle is counted once, through its execution log', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Treino A', elementId: 'terra', areaId: 'area-saude', recurrenceType: 'DAILY', recurrenceConfig: {}, sourceModule: 'modulo_treino', sourceRefId: 'treino-a' });
  s().completeNativeAction({ sessionId: crypto.randomUUID(), habitId: habit.id, title: 'Treino A', baseValue: 3, durationSeconds: 1200, completedAt: new Date().toISOString(), effortLevel: 2 });
  const events = collectLedger({ core: plain(s()) });
  assert.deepEqual(events.map(event => event.source), ['native', 'spark'], 'one execution and its Faísca, never the twin completion');
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
});

test('XP with no record behind it (old balances) shows up as unexplained, per element', () => {
  const core = { user: { xp_fire: 0, xp_water: 0, xp_air: 0, xp_earth: 120 }, habits: [], tasks: [], quests: [], projects: [], executionLogs: [] };
  assert.deepEqual(reconcileXp({ core }).unexplained, { ...zero, terra: 120 });
});

test('XP is derived from the ledger in the store and survives reopening the app', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: 'area-estudos', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 15);
  const air = s().user.xp_air;
  assert.ok(air > 0);
  s().updateUser({ xp_air: 9999, xp_fire: 50 });
  assert.equal(s().user.xp_air, air, 'a balance with no event behind it does not stick');
  assert.equal(s().user.xp_fire, Math.round(air * 0.1 * 1000) / 1000, 'Fogo holds only the Faísca of that completion');
  const reopened = fixture([...f.memory]);
  assert.equal(reopened.core.getState().user.xp_air, air);
});

test('areas + "Fora das áreas" close the total of each element (ADR-008, fase 0)', () => {
  const { countsInArea, xpByElement, xpOutsideAreas } = mod.exports;
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: 'area-estudos', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 15);
  const task = s().addTask({ title: 'Escrever', elementId: 'fogo', areaId: 'area-carreira' });
  s().completeTask(task.id, 20);
  s().completeNativeAction({ sessionId: crypto.randomUUID(), title: 'Treino A', baseValue: 3, durationSeconds: 1800, completedAt: new Date().toISOString(), effortLevel: 2 });
  const quest = s().addQuest({ title: 'Conquista', xpBonus: 40, elementId: 'ar' });
  s().setAchievementCompleted('quest', quest.id, true, achievementPlan(s(), 'quest', quest.id).signature);
  const events = collectLedger({ core: plain(s()) });
  const totals = xpByElement(events), outside = xpOutsideAreas(events);
  const round = value => Math.round(value * 1000) / 1000;
  for (const el of ['fogo', 'agua', 'ar', 'terra']) {
    const inAreas = events.filter(e => e.element === el && countsInArea(e)).reduce((sum, e) => sum + e.xp, 0);
    const fora = outside.filter(e => e.element === el).reduce((sum, e) => sum + e.xp, 0);
    assert.equal(round(inAreas + fora), round(totals[el]), `${el}: áreas + fora das áreas = total`);
  }
  const sources = new Set(outside.map(e => e.source));
  for (const expected of ['spark', 'native', 'bonus']) assert.ok(sources.has(expected), `${expected} está fora das áreas`);
});
