import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

// The card model, bundled without the page: what every density draws comes from here.
const bundled = await build({ entryPoints: ['src/components/cycles/cycle-card-model.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) }, logLevel: 'silent' });
const modulo = { exports: {} };
new Function('module', 'exports', 'require', bundled.outputFiles[0].text)(modulo, modulo.exports, () => ({}));
const { modeloDoCartao, modeloDaDose, areasAgregadas, estadoDaMarca } = modulo.exports;

const dia = new Date(2026, 11, 7, 12);
const feito = (id) => ({ id: `c-${id}`, habitId: id, completionDate: dia, dateKey: '2026-12-07', timeSpentMinutes: 12, scoreEarned: 0 });
const h = (id, extra = {}) => ({
  id, title: id, areaId: 'saude', subareaId: null, elementId: 'terra', plannedPoints: 0, plannedTimeMinutes: 0, streak: 0,
  recurrenceConfig: {}, completions: [], childHabits: [], semanticType: 'valuable', ...extra,
});
const AREAS = {
  saude: { id: 'saude', name: 'Saúde', elementId: 'terra' },
  sono: { id: 'sono', name: 'Sono', elementId: 'terra' },
  mente: { id: 'mente', name: 'Mente', elementId: 'ar' },
  'sem-categoria': { id: 'sem-categoria', name: 'Sem Categoria', elementId: 'terra' },
};
const ctx = { data: dia, concluido: (x) => x.completions.some((c) => c.dateKey === '2026-12-07'), areaDe: (id) => AREAS[id], tempoGastoDe: (x) => x.completions[0]?.timeSpentMinutes };

test('a cycle with only part of its steps done is partial; notes have no checkbox and do not count', () => {
  const pai = h('pai', { childHabits: [h('a', { completions: [feito('a')], plannedPoints: 2 }), h('b', { plannedPoints: 3, areaId: 'mente' }), h('nota', { semanticType: 'text' })] });
  const m = modeloDoCartao({ habit: pai }, ctx);
  assert.equal(m.estado, 'parcial');
  assert.deepEqual(m.subitens, { total: 3, acionaveis: 2, feitos: 1, notas: 1 });
  assert.deepEqual(m.dado, { texto: '1/2', rotulo: '1 de 2 etapas' });
  // points are the planned ones of the leaves, per area, only for display
  assert.deepEqual(m.pontos.map((p) => p.rotulo), ['+3 Mente', '+2 Saúde']);
  assert.deepEqual(m.elementosDosPontos, ['ar', 'terra']);
});

test('a step done deep in the tree is remembered as partial on the parent', () => {
  const neto = h('neto', { completions: [feito('neto')] });
  const pai = h('pai', { childHabits: [h('filho', { childHabits: [neto, h('outro')] })] });
  assert.equal(estadoDaMarca(pai, ctx.concluido), 'parcial');
  assert.equal(estadoDaMarca(h('x', { completions: [feito('x')] }), ctx.concluido), 'feito');
  assert.equal(estadoDaMarca(h('y'), ctx.concluido), 'vazio');
});

test('the single datum of the compact line: counter, then steps, then time, then duration', () => {
  const contador = h('agua', { sourceModule: 'modulo_hidratacao', dailyTracking: { target: 8, step: 1, unit: 'copos' }, dailyEntries: [{ id: 'e', dateKey: '2026-12-07', quantity: 3, unit: 'copos' }], recurrenceConfig: { time: '07:30' } });
  assert.deepEqual(modeloDoCartao({ habit: contador }, ctx).dado, { texto: '3/8', rotulo: '3 de 8 copos' });
  assert.deepEqual(modeloDoCartao({ habit: h('t', { recurrenceConfig: { time: '07:30' }, plannedTimeMinutes: 20 }) }, ctx).dado.texto, '07:30');
  assert.deepEqual(modeloDoCartao({ habit: h('d', { plannedTimeMinutes: 20 }) }, ctx).dado.texto, '20 min');
  assert.equal(modeloDoCartao({ habit: h('n') }, ctx).dado, null);
});

test('an ordinary cycle with an old counter shows no quantity, and the average needs two timed runs', () => {
  const antigo = h('flex', { dailyTracking: { target: 8, step: 1, unit: 'séries' }, completions: [{ timedSeconds: 600 }, { timeSpentMinutes: 90 }] });
  assert.equal(modeloDoCartao({ habit: antigo }, ctx).contador, null);
  assert.equal(modeloDoCartao({ habit: antigo }, ctx).mediaMin, null);
  antigo.completions.push({ timedSeconds: 1200 });
  assert.equal(modeloDoCartao({ habit: antigo }, ctx).mediaMin, 15);
});

test('own area, subarea, streak and time spent come from the cycle; a sequence reads its own schedule', () => {
  const m = modeloDoCartao({ habit: h('c', { subareaId: 'sono', plannedPoints: 4, streak: 5, completions: [feito('c')] }) }, ctx);
  assert.equal(m.area, 'Saúde');
  assert.equal(m.subarea, 'Sono');
  assert.equal(m.pontos[0].rotulo, '+4 Saúde | Sono');
  assert.equal(m.pontos[0].valor, 4);
  assert.equal(m.ofensiva, 5);
  assert.equal(m.tempoGasto, 12);
  assert.equal(m.estado, 'feito');
  const seq = { id: 's', nome: 'Manhã', passo: '1/2', podePular: true, membros: [] };
  const passo = modeloDoCartao({ habit: h('p', { recurrenceConfig: { time: '22:00' } }), sequencia: seq, horarioDe: { time: '06:15' } }, ctx);
  assert.equal(passo.tipo, 'sequence');
  assert.equal(passo.horario, '06:15');
  assert.equal(modeloDoCartao({ habit: h('sc', { areaId: 'sem-categoria', plannedPoints: 2 }) }, ctx).pontos[0].rotulo, '+2');
});

test('a Botica dose is a card of its own whose checkbox is the dose', () => {
  const m = modeloDaDose({ habit: h('b', { sourceModule: 'modulo_botica' }), nome: 'Vitamina D', hora: '08:00', quantidade: '1 cápsula', detalhe: '1 cápsula · em jejum', tomada: true }, ctx);
  assert.equal(m.titulo, 'Vitamina D · 08:00');
  assert.equal(m.estado, 'feito');
  assert.equal(m.dado.texto, '1 cápsula');
  assert.equal(m.horario, '08:00');
  assert.equal(areasAgregadas([h('n', { semanticType: 'text', plannedPoints: 9 })]).length, 0);
});
