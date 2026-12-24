import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Vacinas (ADR-020): avisos genéricos, nada paga e nada se mistura com o caderno.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/vacinas'; export { ehDoCaderno, notasDe } from './src/lib/enfermaria/tipos';
  export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value)), agora = new Date(2026, 11, 24, 12);
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const estado = extra => ({ tasks: [], habits: [], ...extra });

test('vacinas: juntam por nome, a dose nova resolve a próxima da anterior, e não viram caderno nem nota', () => {
  const { s } = loja(), antes = pontos(s), tomar = (extra, id) => s().guardarVacina({ vacina: 'Hepatite B', dia: '2026-01-10', ...extra }, id), lista = () => plain(lib.caderneta(s().saudeRegistros));
  assert.throws(() => tomar({ vacina: '' }), /qual vacina/); assert.throws(() => tomar({ dia: '2999-01-01' }), /já passou/); assert.throws(() => tomar({ proxima: '2026-01-10' }), /depois desta/); assert.throws(() => tomar({}, 'nada'), /não está mais/);
  tomar({ dose: '1ª dose', proxima: '2026-02-10', lote: ' ' });
  assert.deepEqual(Object.keys(plain(s().saudeRegistros[0])).sort(), ['dia', 'dose', 'id', 'kind', 'proxima', 'vacina'], 'campo vazio não é gravado');
  tomar({ vacina: 'Gripe', dia: '2026-04-01' });
  assert.deepEqual(lista().map(item => [item.nome, item.proxima]), [['Hepatite B', '2026-02-10'], ['Gripe', undefined]]);
  tomar({ vacina: 'hepatite b', dose: '2ª dose', dia: '2026-02-12' });
  assert.deepEqual(lista().map(item => [item.nome, item.doses.length, item.proxima]), [['Gripe', 1, undefined], ['hepatite b', 2, undefined]]);
  assert.ok(s().saudeRegistros.every(registro => !lib.ehDoCaderno(registro)) && lib.notasDe(s().saudeRegistros).length === 0);
  s().apagarNotaDaEnfermaria(s().saudeRegistros[0].id);
  assert.equal(s().saudeRegistros.length, 2);
  assert.deepEqual(pontos(s), antes);
});

test('recado da dose: 14 dias antes, sem dizer que é vacina nem qual', () => {
  const dose = proxima => ({ id: 'v', kind: 'nota', vacina: 'Hepatite B', dia: '2026-06-01', proxima }), recado = proxima => plain(lib.recadosDaEnfermaria(estado({ saudeRegistros: [dose(proxima)] }), agora, { nomes: true }));
  assert.deepEqual(recado('2027-01-08'), []);
  const [um] = recado('2027-01-07');
  assert.equal(um.apoio, 'O dia está chegando');
  assert.equal(recado('2026-12-20')[0].apoio, 'Já passou do dia');
  assert.doesNotMatch(JSON.stringify({ ...um, id: '' }), /hepatite|vacina|dose/i);
});

test('viajam nas cópias e nas linhas do servidor, em tipos que ele já aceita', () => {
  const { f, s } = loja();
  s().guardarVacina({ vacina: 'Gripe', dia: '2026-04-01' });
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).saudeRegistros), plain(s().saudeRegistros));
  assert.ok(lib.recordsFaithfully(progresso));
  assert.deepEqual(plain(lib.toRecords(progresso)).filter(linha => linha.table === 'health_records').map(linha => `${linha.table}:${linha.kind}`).sort(), ['health_records:nota']);
});
