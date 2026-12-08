import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from './load-store.mjs';
import { areaParts, xpSharesFor, recordedShares } from '../../src/lib/cycles/area-split.ts';
import { detectarEventos } from '../../src/lib/progresso/eventos.ts';

// ADR-006, phase 0: 100, 70/30 or 60/25/15 of the same total (02-Motor §3).
const out = await build({ stdin: { contents: `export { collectLedger } from './src/lib/domain/ledger'; export { encodeCoreFaithfully, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { collectLedger, encodeCoreFaithfully, decodeCore } = mod.exports;

const day = new Date(2026, 11, 8, 12);
const elementOf = id => ({ 'area-leitura': 'ar', 'area-emocoes': 'agua', 'area-saude': 'terra' })[id];
const habit = extra => ({ elementId: 'ar', areaId: 'area-leitura', subareaId: null, ...extra });
const totals = user => ({ ar: user.xp_air, agua: user.xp_water, terra: user.xp_earth, fogo: user.xp_fire });
const reading = (store, extra = {}) => store.getState().addHabit({ title: 'Ler', areaId: 'area-leitura', elementId: 'ar', plannedPoints: 5, plannedTimeMinutes: 20,
  areaSecondaryId1: 'area-emocoes', ...extra });

test('the shares always add up to the total, and one area records nothing new', () => {
  assert.equal(xpSharesFor(habit(), 15, elementOf), null);
  assert.deepEqual(xpSharesFor(habit({ areaSecondaryId1: 'area-emocoes' }), 15, elementOf).map(s => [s.elementId, s.xp]), [['ar', 10.5], ['agua', 4.5]]);
  assert.deepEqual(xpSharesFor(habit({ areaSecondaryId1: 'area-emocoes', areaTertiaryId1: 'area-saude' }), 15, elementOf).map(s => s.xp), [9, 3.75, 2.25]);
  for (let total = 1; total <= 200; total += 1) {
    const shares = xpSharesFor(habit({ areaSecondaryId1: 'area-emocoes', areaTertiaryId1: 'area-saude' }), total, elementOf);
    assert.ok(recordedShares({ xpAwarded: total, xpShares: shares }), `total ${total}`);
  }
});

test('extras never repeat, need a real primary and an existing area, and workouts never split', () => {
  assert.equal(areaParts(habit({ areaSecondaryId1: 'area-leitura' })).length, 1);
  assert.equal(areaParts(habit({ areaId: 'sem-categoria', areaSecondaryId1: 'area-emocoes' })).length, 1);
  assert.equal(areaParts(habit({ sourceModule: 'modulo_treino', areaSecondaryId1: 'area-emocoes' })).length, 1);
  assert.deepEqual(areaParts(habit({ areaSecondaryId1: 'apagada', areaTertiaryId1: 'area-saude' }), id => !!elementOf(id)).map(p => [p.areaId, p.percent]), [['area-leitura', 70], ['area-saude', 30]]);
});

test('a split completion pays each element and area once, and undoing takes all of it back', () => {
  const { store } = fixture();
  const h = reading(store, { subareaSecondaryId1: 'sub-x' });
  const before = totals(store.getState().user);
  store.getState().completeHabit(h.id, 20, day);
  const receipt = store.getState().habits[0].completions[0];
  const [primary, second] = receipt.xpShares;
  assert.equal(primary.xp + second.xp, receipt.xpAwarded);
  assert.equal(second.subareaId, 'sub-x');
  const after = totals(store.getState().user);
  assert.equal(after.ar - before.ar, primary.xp);
  assert.equal(after.agua - before.agua, second.xp);
  assert.equal(after.fogo - before.fogo, receipt.fireSpark, 'one Faísca, on the whole value');
  const areas = Object.fromEntries(store.getState().getAreaScores().map(a => [a.areaId, [a.score, a.habitCount]]));
  assert.deepEqual(areas, { 'area-leitura': [primary.xp, 1], 'area-emocoes': [second.xp, 0] });
  const events = collectLedger({ core: store.getState() }).filter(e => e.source === 'cycle');
  assert.deepEqual(events.map(e => e.minutes), [20, null], 'the minutes count once, in the primary area');
  store.getState().uncompleteHabit(h.id, day);
  assert.deepEqual(totals(store.getState().user), before);
});

test('adding areas later does not move what an older completion already paid', () => {
  const { store } = fixture();
  const h = reading(store, { areaSecondaryId1: null });
  store.getState().completeHabit(h.id, 20, day);
  const paid = totals(store.getState().user);
  store.getState().updateHabit(h.id, { areaSecondaryId1: 'area-emocoes' });
  assert.equal(store.getState().habits[0].completions[0].xpShares, undefined);
  assert.deepEqual(totals(store.getState().user), paid);
});

test('a new step inherits the extra areas, and each step splits its own points', () => {
  const { store } = fixture();
  const h = reading(store);
  store.getState().addHabitChild(h.id, { title: 'Capítulo', plannedPoints: 5 });
  assert.equal(store.getState().habits[0].childHabits[0].areaSecondaryId1, 'area-emocoes');
  store.getState().completeHabit(h.id, 0, day);
  const parent = store.getState().habits[0], child = parent.childHabits[0].completions[0];
  assert.equal(parent.completions[0].xpShares, undefined, 'the parent pays nothing of its own');
  assert.equal(child.xpShares.reduce((sum, s) => sum + s.xp, 0), child.xpAwarded);
});

test('the shares survive the saved format', () => {
  const { store } = fixture();
  const h = reading(store);
  store.getState().completeHabit(h.id, 20, day);
  const core = JSON.parse(store.persist.getOptions().storage ? JSON.stringify(store.persist.getOptions().partialize(store.getState())) : '{}');
  const encoded = encodeCoreFaithfully(core);
  assert.ok(encoded);
  assert.deepEqual(decodeCore(encoded).habits[0].completions[0].xpShares, core.habits[0].completions[0].xpShares);
});

test('the notice of a split completion carries each part', () => {
  const { store } = fixture();
  const h = reading(store);
  const before = store.getState();
  store.getState().completeHabit(h.id, 20, day);
  const [done] = detectarEventos(before, store.getState()).filter(e => e.tipo === 'conclusao');
  assert.deepEqual(done.parcelas.map(p => p.elemento), ['ar', 'agua']);
  assert.equal(done.parcelas.reduce((sum, p) => sum + p.xp, 0), done.xp);
});
