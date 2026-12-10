import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

// Pontos elementais = XP, with the elemental bonuses of 02-Motor §8 (Matheus, 01/12/2026).
const out = await build({ stdin: { contents: `export * from './src/lib/domain/ledger';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { collectLedger, reconcileXp } = mod.exports;
const { achievementPlan } = loadComponent('src/lib/achievement-completion.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const tenth = value => Math.round(value * 0.1 * 1000) / 1000;
const zero = { fogo: 0, agua: 0, ar: 0, terra: 0 };
const conclude = (s, kind, id, completed = true) => s().setAchievementCompleted(kind, id, completed, achievementPlan(s(), kind, id).signature);

test('Faísca de Fogo: every new completion lights Fogo by 10%, and undoing takes it back', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'agua', areaId: 'area-emocoes', recurrenceType: 'DAILY', recurrenceConfig: {} });
  const day = new Date();
  s().completeHabit(habit.id, 15, day);
  const completion = s().habits.find(h => h.id === habit.id).completions[0];
  assert.equal(completion.fireSpark, tenth(completion.xpAwarded));
  assert.equal(s().user.xp_water, completion.xpAwarded);
  assert.equal(s().user.xp_fire, completion.fireSpark);
  const log = s().completeNativeAction({ sessionId: crypto.randomUUID(), title: 'Treino', baseValue: 3, durationSeconds: 1800, completedAt: new Date().toISOString(), effortLevel: 2 });
  assert.equal(s().executionLogs.find(item => item.id === log.id).fireSpark, tenth(log.executedValue));
  assert.equal(s().user.xp_fire, completion.fireSpark + tenth(log.executedValue));
  s().uncompleteHabit(habit.id, day);
  assert.equal(s().user.xp_water, 0);
  assert.equal(s().user.xp_fire, tenth(log.executedValue));
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
});

test('Clareza do Ar: classifying a Forja draft pays 1 in Ar, once, on what it became', () => {
  for (const type of ['ACTION', 'HABIT', 'QUEST', 'PROJECT']) {
    const f = fixture(), s = () => f.core.getState();
    const draft = s().addDraft('Ideia solta');
    const id = s().convertDraft(draft.id, type);
    const list = { ACTION: 'tasks', HABIT: 'habits', QUEST: 'quests', PROJECT: 'projects' }[type];
    assert.equal(s()[list].find(item => item.id === id).clarityBonus.draftId, draft.id);
    assert.equal(s().user.xp_air, 1, type);
    assert.equal(s().convertDraft(draft.id, type), null, 'the draft is gone: no second payment');
    assert.equal(s().user.xp_air, 1);
  }
});

test('Conquista da Água and Fundação da Terra: 10% of what was done inside, paid once per goal for life', () => {
  for (const [kind, element, key] of [['quest', 'agua', 'xp_water'], ['project', 'terra', 'xp_earth']]) {
    const f = fixture(), s = () => f.core.getState();
    const goal = kind === 'quest' ? s().addQuest({ title: 'Jornada', xpBonus: 0, bonusAutomatico: false, elementId: 'ar' })
      : s().addProject({ title: 'Obra', xpBonus: 0, bonusAutomatico: false, elementId: 'ar' });
    const task = s().addTask({ title: 'Passo da meta', elementId: 'fogo', areaId: 'area-carreira', parentId: goal.id });
    s().completeTask(task.id, 20);
    const receipt = s().tasks.find(t => t.id === task.id).completionXp;
    const before = s().user[key];
    conclude(s, kind, goal.id);
    const stored = (kind === 'quest' ? s().quests : s().projects).find(item => item.id === goal.id);
    assert.equal(stored.resonanceBonus.elementId, element);
    assert.equal(stored.resonanceBonus.basis, receipt.amount + receipt.fireSpark, 'the encargo and its Faísca, frozen at concluding');
    assert.equal(stored.resonanceBonus.amount, tenth(receipt.amount + receipt.fireSpark));
    assert.equal(s().user[key], before + stored.resonanceBonus.amount);
    conclude(s, kind, goal.id, false);
    const reopened = (kind === 'quest' ? s().quests : s().projects).find(item => item.id === goal.id);
    assert.equal(reopened.resonanceBonus, undefined);
    assert.equal(reopened.resonanceClaimedAt, stored.resonanceClaimedAt, 'the claim stays');
    assert.equal(s().user[key], before);
    conclude(s, kind, goal.id);
    assert.equal((kind === 'quest' ? s().quests : s().projects).find(item => item.id === goal.id).resonanceBonus, undefined, 'concluding again never pays twice');
    assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
  }
});

test('the chosen journey bonus stays, in its own element, on top of the Ressonância', () => {
  const f = fixture(), s = () => f.core.getState();
  const quest = s().addQuest({ title: 'Jornada', xpBonus: 40, bonusAutomatico: false, elementId: 'ar' });
  const task = s().addTask({ title: 'Passo', elementId: 'terra', areaId: 'area-saude', parentId: quest.id });
  s().completeTask(task.id, 20);
  conclude(s, 'quest', quest.id);
  const sources = collectLedger({ core: plain(s()) }).filter(event => event.rootId === quest.id).map(event => `${event.source}:${event.element}`).sort();
  assert.deepEqual(sources, ['bonus:ar', 'resonance:agua']);
});

test('encargos concluded before 01/12/2026 count their full points, not the half their receipt paid', () => {
  const core = { user: {}, habits: [], quests: [], projects: [], executionLogs: [], tasks: [
    { id: 'old', isCompleted: true, completedScore: 13, completedAt: '2026-11-20T10:00:00Z', areaId: 'saude', completionXp: { amount: 7, elementId: 'agua', ruleset: 'ritual-leaf-xp-v1' },
      childItems: [] },
    { id: 'parent', isCompleted: false, childItems: [{ id: 'step', isCompleted: true, baseValue: 10, completionXp: { amount: 6, elementId: 'ar', ruleset: 'ritual-leaf-xp-v1' }, childItems: [] }] },
  ] };
  const events = collectLedger({ core });
  assert.deepEqual(events.map(event => [event.id, event.xp, event.areaId]), [['task:old', 13, 'saude'], ['step:step', 12, null]]);
  assert.equal(events.some(event => event.source === 'spark'), false, 'no Faísca for what was done before the rule');
});

test('every screen reads the same numbers: element scores are the XP balances', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: 'area-estudos', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 15);
  const task = s().addTask({ title: 'Escrever', elementId: 'terra', areaId: 'area-saude' });
  s().completeTask(task.id, 20);
  const user = s().user, byElement = Object.fromEntries(s().getElementScores().map(item => [item.elementId, item.score]));
  assert.deepEqual(byElement, { terra: user.xp_earth, fogo: user.xp_fire, agua: user.xp_water, ar: user.xp_air });
});
