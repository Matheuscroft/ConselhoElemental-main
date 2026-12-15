import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// The day's moments (14/12/2026): the ofensiva lit by the first completion, and the day closed.
const bundle = async entry => {
  const out = await build({ stdin: { contents: `export * from '${entry}';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return { ...mod.exports, inputs: Object.keys(out.metafile.inputs) };
};
const dia = await bundle('./src/lib/ofensiva/dia');
const { userProgress } = await bundle('./src/lib/domain/derived-progress');

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
const HOJE = '2026-12-14';
const agora = at(2026, 12, 14, 18);
const feita = (id, d, extra = {}) => ({ id, habitId: 'h', completionDate: at(2026, 12, d, 9).toISOString(), timeSpentMinutes: 0, scoreEarned: 0, ...extra });
const ciclo = (id, completions = [], extra = {}) => ({ id, title: id, recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01', elementId: 'fogo', areaId: 'area-carreira', completions, childHabits: [], ...extra });

test('pure: no stores, storage or network', () => {
  assert.deepEqual(dia.inputs.filter(path => /stores|services|supabase|backup|momentos-vistos/.test(path)), []);
});

test('the days with activity follow the rule of the character streak', () => {
  const state = {
    habits: [ciclo('a', [feita('1', 12), feita('2', 13)], { childHabits: [ciclo('filho', [feita('3', 14)])] })],
    tasks: [{ id: 't', isCompleted: true, updatedAt: at(2026, 12, 10) }, { id: 'aberto', isCompleted: false, updatedAt: at(2026, 12, 11) }],
    projects: [], quests: [],
  };
  const dias = dia.diasAtivos(state);
  assert.deepEqual([...dias].sort(), ['2026-12-10', '2026-12-12', '2026-12-13', '2026-12-14']);
  assert.equal(dia.ofensivaAte(dias, HOJE), userProgress(state, agora).streak);
  assert.equal(dia.ofensivaAte(dias, HOJE), 3);
  assert.equal(dia.ofensivaAte(dias, '2026-12-15'), 0, 'a day with nothing yet is 0, as the character streak');
});

test('the week starts on the person day and marks today, the done days and the future', () => {
  const dias = new Set(['2026-12-13', '2026-12-14']);
  const domingo = dia.semanaDaOfensiva(dias, HOJE, 0);
  assert.deepEqual(domingo.map(d => d.rotulo), ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']);
  assert.deepEqual(domingo.slice(0, 3).map(d => [d.chave, d.feito, d.hoje, d.futuro]), [['2026-12-13', true, false, false], ['2026-12-14', true, true, false], ['2026-12-15', false, false, true]]);
  const segunda = dia.semanaDaOfensiva(dias, HOJE, 1);
  assert.equal(segunda[0].chave, '2026-12-14');
  assert.equal(segunda[6].rotulo, 'Dom');
});

test('the summary reads the receipts of today: XP, completions and minutes', () => {
  const state = {
    habits: [
      ciclo('a', [feita('1', 14, { xpAwarded: 12, timeSpentMinutes: 25 }), feita('velha', 13, { xpAwarded: 99, timeSpentMinutes: 99 })]),
      ciclo('treino', [feita('2', 14, { executedScore: 4.26, timeSpentMinutes: 40 })], { sourceModule: 'modulo_treino' }),
      ciclo('b'),
    ],
    tasks: [{ id: 't', isCompleted: true, updatedAt: at(2026, 12, 14, 10), dueDate: '2026-12-14' }],
  };
  assert.deepEqual(dia.resumoDoDia(state, HOJE), { xp: 16.3, conclusoes: 3, minutos: 65, previstos: 4, feitos: 3 });
});

test('the moments: the first completion lights the ofensiva; the last thing due closes the day', () => {
  const antes = { habits: [ciclo('a', [feita('0', 13)]), ciclo('b', [feita('00', 13)])], tasks: [] };
  const uma = { ...antes, habits: [ciclo('a', [feita('0', 13), feita('1', 14)]), antes.habits[1]] };
  assert.deepEqual(dia.momentoDoDia(antes, uma, agora), { tipo: 'acesa', de: 1, para: 2 });
  const duas = { ...uma, habits: [uma.habits[0], ciclo('b', [feita('00', 13), feita('2', 14, { xpAwarded: 5 })])] };
  const fechado = dia.momentoDoDia(uma, duas, agora);
  assert.equal(fechado.tipo, 'fechado');
  assert.equal(fechado.ofensiva, 2);
  assert.equal(fechado.acendeu, false);
  assert.deepEqual([fechado.resumo.previstos, fechado.resumo.feitos, fechado.resumo.xp], [2, 2, 5]);
  assert.equal(dia.momentoDoDia(duas, duas, agora), null, 'nothing new');
});

test('one ciclo due: its completion closes the day and lights the ofensiva together', () => {
  const antes = { habits: [ciclo('a')], tasks: [] };
  const depois = { habits: [ciclo('a', [feita('1', 14)])], tasks: [] };
  const momento = dia.momentoDoDia(antes, depois, agora);
  assert.equal(momento.tipo, 'fechado');
  assert.equal(momento.acendeu, true);
  assert.equal(momento.ofensiva, 1);
});

test('a day with nothing due never closes; it only lights the ofensiva', () => {
  const antes = { habits: [ciclo('segundas', [], { recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [1] }, completions: [] })], tasks: [] };
  // 14/12/2026 is a Monday: use Tuesday 15 for a day with nothing due.
  const terca = at(2026, 12, 15, 18);
  const depois = { ...antes, tasks: [{ id: 'solto', isCompleted: true, updatedAt: at(2026, 12, 15, 10) }] };
  assert.equal(dia.diaFechado(depois, '2026-12-15'), false);
  assert.deepEqual(dia.momentoDoDia(antes, depois, terca), { tipo: 'acesa', de: 0, para: 1 });
});
