import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Documentos pessoais (ADR-028) e vacinas (ADR-020): validade, avisos genéricos, nada paga e nada se mistura com o caderno.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/documentos'; export * from './src/lib/enfermaria/vacinas'; export { ehDoCaderno, notasDe } from './src/lib/enfermaria/tipos';
  export { recadosDasListas } from './src/lib/recados/fontes/listas'; export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria'; export { listasDe } from './src/lib/listas/tipos';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value)), HOJE = '2026-12-24', agora = new Date(2026, 11, 24, 12);
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const estado = extra => ({ tasks: [], habits: [], ...extra });

test('documento: nome, validade e antecedência; renovar é mudar a data', () => {
  const { s } = loja(), antes = pontos(s);
  for (const [entrada, erro] of [[{ nome: ' ', vence: HOJE, avisar: 30 }, /qual é/], [{ nome: 'Visto', vence: '', avisar: 30 }, /até quando/], [{ nome: 'Visto', vence: HOJE, avisar: 5 }, /quando avisar/]]) assert.throws(() => s().guardarDocumentoPessoal(entrada), erro);
  const passaporte = s().guardarDocumentoPessoal({ nome: ' Passaporte ', vence: '2030-01-10', avisar: 180 });
  s().guardarDocumentoPessoal({ nome: 'Carteira de motorista', vence: '2027-01-10', avisar: 30 });
  assert.deepEqual(lib.documentosPessoais(s().listasItens).map(item => item.nome), ['Carteira de motorista', 'Passaporte']);
  assert.deepEqual(lib.documentosAAvisar(s().listasItens, HOJE).map(item => item.nome), ['Carteira de motorista']);
  s().guardarDocumentoPessoal({ nome: 'Passaporte', vence: '2026-12-20', avisar: 180 }, passaporte.id);
  assert.equal(lib.documentosPessoais(s().listasItens).length, 2);
  assert.deepEqual(['2026-12-20', HOJE, '2026-12-25', '2027-01-10', '2030-01-10'].map(vence => lib.validadeFalada({ vence }, HOJE)), ['Venceu em 20/12/2026', 'Vence hoje', 'Vence amanhã', 'Vence em 17 dias, 10/01/2027', 'Vale até 10/01/2030']);
  assert.deepEqual(lib.listasDe(s().listasItens), []);
  s().removerDocumentoPessoal(passaporte.id);
  assert.throws(() => s().guardarDocumentoPessoal({ nome: 'x', vence: HOJE, avisar: 30 }, passaporte.id), /não está mais/);
  assert.deepEqual(pontos(s), antes);
});

test('recado do documento: na antecedência, um cartão só, e o nome só com "Nomes nos recados"', () => {
  const doc = (id, nome, vence, avisar = 30) => ({ id, kind: 'item', paiId: 'documentos', nome, documento: { vence, avisar }, cadastro: HOJE });
  const recado = (itens, nomes = true) => plain(lib.recadosDasListas(estado({ listasItens: itens }), agora, { nomes }));
  assert.deepEqual(recado([doc('a', 'Visto', '2027-02-10')]), []);
  const [um] = recado([doc('a', 'Visto', '2027-01-10')]);
  assert.match(um.titulo, /^Um documento vence/); assert.equal(um.apoio, 'Visto'); assert.equal(um.acao.rota, '/listas?aba=vencer'); assert.deepEqual(um.dispensar, { ate: '2027-01-11' });
  assert.equal(recado([doc('a', 'Visto', '2026-12-01')])[0].titulo, 'Um documento venceu');
  assert.equal(recado([doc('a', 'Visto', '2026-12-01'), doc('b', 'Identidade', '2026-12-30')])[0].titulo, '2 documentos para renovar');
  assert.doesNotMatch(JSON.stringify(recado([doc('a', 'Visto', '2027-01-10')], false)), /Visto/);
});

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
  s().guardarDocumentoPessoal({ nome: 'Visto', vence: '2027-01-10', avisar: 30 }); s().guardarVacina({ vacina: 'Gripe', dia: '2026-04-01' });
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).saudeRegistros), plain(s().saudeRegistros));
  assert.ok(lib.recordsFaithfully(progresso));
  assert.deepEqual(plain(lib.toRecords(progresso)).filter(linha => ['list_items', 'health_records'].includes(linha.table)).map(linha => `${linha.table}:${linha.kind}`).sort(), ['health_records:nota', 'list_items:item']);
});
