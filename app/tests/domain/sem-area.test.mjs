import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// "Sem área" (Matheus, 10/12/2026): with no area there is no element. What is done waits ("guardado") in no element and
// goes to the area's element once the item gets an area; the old +1 for leaving the area out is gone.
const bundle = async entry => {
  const out = await build({ stdin: { contents: `export * from '${entry}';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const { collectLedger, xpGuardado } = await bundle('./src/lib/domain/ledger');
const days = await bundle('./src/lib/domain/day-close');
const { semArea } = await bundle('./src/lib/areas/sem-area');
const plain = value => JSON.parse(JSON.stringify(value));
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
const xpOf = user => ({ terra: user.xp_earth, fogo: user.xp_fire, agua: user.xp_water, ar: user.xp_air });
const zero = { terra: 0, fogo: 0, agua: 0, ar: 0 };

test('the marks of "no area" are the same everywhere', () => {
  for (const vazio of [null, undefined, '', 'sem-categoria', 'area-sem-categoria']) assert.equal(semArea(vazio), true, String(vazio));
  for (const area of ['area-saude', 'area-carreira', 'custom-123']) assert.equal(semArea(area), false, area);
});

test('a ciclo with no area keeps its points in no element, and gives them to the area it gets later', () => {
  const f = fixture(), s = () => f.core.getState();
  const ciclo = s().addHabit({ title: 'Pagar internet', recurrenceType: 'DAILY', elementId: 'terra' });
  assert.equal(s().habits.find(h => h.id === ciclo.id).areaId, 'sem-categoria');
  s().completeHabit(ciclo.id, 10, at(2026, 12, 10));
  const recibo = s().habits.find(h => h.id === ciclo.id).completions[0];
  assert.equal(recibo.xpGuardado, true);
  assert.ok(recibo.xpAwarded > 0);
  assert.deepEqual(xpOf(s().user), zero, 'no element moved, not even Terra, and no Faísca in Fogo');
  const eventos = collectLedger({ core: plain(s()) });
  assert.equal(xpGuardado(eventos), recibo.xpAwarded, 'the points wait, counted as kept');
  assert.equal(eventos.filter(e => e.source === 'spark').length, 0);

  // Given an area of Fogo (the stored element is still Terra): what was kept goes to Fogo, with its Faísca.
  s().updateHabit(ciclo.id, { areaId: 'area-carreira' });
  const depois = xpOf(s().user);
  assert.equal(depois.terra, 0);
  assert.equal(Math.round(depois.fogo * 1000) / 1000, Math.round((recibo.xpAwarded + recibo.fireSpark) * 1000) / 1000);
  assert.equal(xpGuardado(collectLedger({ core: plain(s()) })), 0);

  // Back to no area: the points wait again (nothing was paid for good while it had none).
  s().updateHabit(ciclo.id, { areaId: 'sem-categoria' });
  assert.deepEqual(xpOf(s().user), zero);
});

test('a ciclo with an area pays as before', () => {
  const f = fixture(), s = () => f.core.getState();
  const ciclo = s().addHabit({ title: 'Meditar', recurrenceType: 'DAILY', areaId: 'area-emocoes', elementId: 'agua' });
  s().completeHabit(ciclo.id, 10, at(2026, 12, 10));
  const recibo = s().habits.find(h => h.id === ciclo.id).completions[0];
  assert.equal(recibo.xpGuardado, undefined);
  assert.ok(s().user.xp_water > 0);
});

test('an encargo with no area keeps its points; no +1 for leaving the area out; undoing it takes nothing from anyone', () => {
  const f = fixture(), s = () => f.core.getState();
  const sem = s().addTask({ title: 'Organizar as fotos', areaId: null, elementId: 'terra', baseValue: 3, effortLevel: 2 });
  const com = s().addTask({ title: 'Revisar contrato', areaId: 'area-carreira', elementId: 'fogo', baseValue: 3, effortLevel: 2 });
  s().completeTask(sem.id, 20);
  s().completeTask(com.id, 20);
  const feitoSem = s().tasks.find(t => t.id === sem.id), feitoCom = s().tasks.find(t => t.id === com.id);
  assert.equal(feitoSem.completedScore, feitoCom.completedScore, 'the same encargo is worth the same with or without an area');
  assert.equal(feitoSem.completionXp.guardado, true);
  assert.equal(feitoCom.completionXp.guardado, undefined);
  const antes = xpOf(s().user);
  assert.equal(antes.terra, 0, 'the encargo with no area paid no element');
  assert.ok(antes.fogo > 0);
  assert.equal(xpGuardado(collectLedger({ core: plain(s()) })), feitoSem.completionXp.amount);

  // Given an area of Água: the kept points and their Faísca go there.
  s().updateTask(sem.id, { areaId: 'area-emocoes' });
  const liberado = xpOf(s().user);
  assert.equal(Math.round(liberado.agua * 1000) / 1000, feitoSem.completionXp.amount);
  assert.equal(Math.round((liberado.fogo - antes.fogo) * 1000) / 1000, feitoSem.completionXp.fireSpark, 'the Faísca came with them');

  // Undo a kept one: nothing is taken from any element.
  const outra = s().addTask({ title: 'Sem área de novo', areaId: null, elementId: 'terra' });
  s().completeTask(outra.id, 10);
  const meio = xpOf(s().user);
  s().uncompleteTask(outra.id);
  assert.deepEqual(xpOf(s().user), meio);
});

test('closing a day: a ciclo with no area is due with no element, and its milestone waits for the area', () => {
  const f = fixture(), s = () => f.core.getState();
  const ciclo = s().addHabit({ title: 'Ler', recurrenceType: 'DAILY', elementId: 'terra' });
  // O ciclo nasce hoje de verdade; sem esta data ele não existiria no dia conferido.
  f.core.setState(state => ({ habits: state.habits.map(h => h.id === ciclo.id ? { ...h, createdAt: at(2026, 11, 1), startDate: at(2026, 11, 1) } : h) }));
  const due = days.dueOnDate(plain(s()), '2026-12-10').find(item => item.ref === `habit:${ciclo.id}`);
  assert.ok(due);
  assert.equal(due.element, null);
});

test('the milestone of a ciclo with no area waits too, and goes to the area it gets', () => {
  const f = fixture(), s = () => f.core.getState();
  const ciclo = s().addHabit({ title: 'Beber água', recurrenceType: 'DAILY', recurrenceConfig: {}, elementId: 'terra' });
  f.core.setState(state => ({ habits: state.habits.map(h => h.id === ciclo.id ? { ...h, createdAt: at(2026, 11, 1), startDate: at(2026, 11, 1) } : h) }));
  for (let d = 1; d <= 14; d++) s().completeHabit(ciclo.id, 5, at(2026, 12, d));
  s().closePastDays(at(2026, 12, 15, 8));
  const marcos = () => collectLedger({ core: plain(s()) }).filter(e => e.source === 'milestone' && e.subjectId === ciclo.id);
  assert.ok(marcos().length > 0, 'the whole week earned its milestone');
  assert.ok(marcos().every(e => e.element === null), 'kept in no element');
  const doCiclo = collectLedger({ core: plain(s()) }).filter(e => e.subjectId === ciclo.id && (e.source === 'cycle' || e.source === 'milestone'));
  const guardado = Math.round(doCiclo.reduce((t, e) => t + e.xp, 0) * 1000) / 1000;
  assert.equal(xpGuardado(collectLedger({ core: plain(s()) })), guardado, 'completions and milestones are counted as kept');
  // The day still counts (Harmonia, the same in every element, is not the ciclo's): only Ar changes when the area comes.
  const antes = xpOf(s().user);
  s().updateHabit(ciclo.id, { areaId: 'area-estudos' });
  assert.ok(marcos().every(e => e.element === 'ar'));
  const depois = xpOf(s().user);
  assert.equal(Math.round((depois.ar - antes.ar) * 1000) / 1000, guardado);
  assert.equal(depois.terra, antes.terra);
  assert.equal(xpGuardado(collectLedger({ core: plain(s()) })), 0);
});

test('the notice of a completion with no area says the points are kept, not an element', async () => {
  const { detectarEventos } = await bundle('./src/lib/progresso/eventos');
  const { noticiasDeConclusoes } = await bundle('./src/components/feedback/fila');
  const user = { xp_fire: 0, xp_water: 0, xp_air: 0, xp_earth: 0 };
  const antes = { habits: [{ id: 'h', title: 'Pagar internet', elementId: 'terra', completions: [] }], actions: [], user };
  const depois = { ...antes, habits: [{ ...antes.habits[0], completions: [{ id: 'c', xpAwarded: 4, xpElementId: 'terra', xpGuardado: true }] }] };
  const [conclusao] = detectarEventos(antes, depois).filter(e => e.tipo === 'conclusao');
  assert.equal(conclusao.elemento, null);
  assert.equal(conclusao.guardado, true);
  let n = 0;
  assert.equal(noticiasDeConclusoes([conclusao], () => String(n++))[0].guardado, true);
});
