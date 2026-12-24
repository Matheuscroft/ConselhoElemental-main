import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// A aura (ADR-032, fase 3; regras aprovadas por Matheus em 24/12/2026): a cor passa, a mancha é leve e sai ao retomar, vício só com a marca da pessoa.
const out = await build({ stdin: { contents: `export * from './src/lib/corpos/aura'; export { EMOCOES } from './src/lib/mare/registros';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const diaDe = data => data.toISOString().slice(0, 10), hoje = '2026-12-24';
const mare = (dia, valor, emocoes = [], hora = '12') => ({ id: dia + hora, dia, registradoEm: `${dia}T${hora}:00:00.000Z`, tipo: 'dia', valor, energia: null, emocoes, motivos: [] });
const ciclo = (parte = {}, dias = ['2026-12-01', '2026-12-03', '2026-12-05']) => ({ id: 'c1', title: 'Ler', elementId: 'ar', areaId: 'area-leitura', areaSecondaryId1: null, areaSecondaryId2: null, recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: new Date(2026, 10, 1), completions: dias.map(dateKey => ({ dateKey, completionDate: new Date() })), ...parte });
const manchas = (parte, dia = hoje) => plain(lib.manchasDe({ habits: [], sombras: [], mares: [], ...parte }, dia, diaDe));
const nomes = (parte, dia) => manchas(parte, dia).map(item => item.id);

test('toda emoção da Maré tem cor', () => {
  for (const emocao of lib.EMOCOES) assert.match(lib.corDaEmocao(emocao.id) ?? '', /^#[0-9a-f]{6}$/, emocao.id);
});

test('a cor vem do último registro de hoje, depois do de ontem, e então passa', () => {
  const lista = [mare('2026-12-23', 2, ['calmo']), mare(hoje, -2, ['triste'], '15'), mare(hoje, 1, ['feliz'], '09')];
  assert.deepEqual([lib.corDaMare(lista, hoje).nome, lib.corDaMare(lista, hoje).quando], ['Triste', 'hoje']);
  assert.deepEqual([lib.corDaMare(lista, '2026-12-25').nome, lib.corDaMare(lista, '2026-12-25').quando], ['Triste', 'ontem']);
  assert.equal(lib.corDaMare(lista, '2026-12-26'), null);
  assert.equal(lib.corDaMare([mare(hoje, 0)], hoje).nome, 'Neutro');
});

test('tristeza nunca mancha, e na fase difícil nenhum ciclo mancha', () => {
  const dificeis = [20, 21, 22, 23, 24].map(n => mare(`2026-12-${n}`, -3, ['triste']));
  assert.deepEqual(nomes({ mares: dificeis }), []);
  assert.deepEqual(nomes({ habits: [ciclo()] }), ['c1']);
  assert.deepEqual(nomes({ habits: [ciclo()], mares: dificeis }), []);
});

test('doença não mancha: problema recente segura todas, tratamento segura o ciclo ligado', () => {
  const problema = parte => ({ id: 'p', kind: 'problema', situacao: 'ativo', criadoEm: '2026-12-10', ...parte });
  assert.deepEqual(nomes({ habits: [ciclo()], saude: [problema()] }), []);
  assert.deepEqual(nomes({ habits: [ciclo()], saude: [problema({ situacao: 'resolvido' })] }), ['c1']);
  assert.deepEqual(nomes({ habits: [ciclo()], saude: [problema({ criadoEm: '2025-01-01' })] }), ['c1']);
  assert.deepEqual(nomes({ habits: [ciclo()], saude: [problema({ situacao: 'acompanhando', ciclos: ['c1'] })] }), []);
});

test('só o que foi cuidado e largado: três vezes feito, 14 dias parado, três ocasiões; some depois de 90', () => {
  assert.deepEqual(nomes({ habits: [ciclo({}, ['2026-12-01', '2026-12-05'])] }), []);
  assert.deepEqual(nomes({ habits: [ciclo()] }, '2026-12-18'), []);
  assert.deepEqual(nomes({ habits: [ciclo()] }, '2026-12-19'), ['c1']);
  assert.deepEqual(nomes({ habits: [ciclo()] }, '2027-03-05'), ['c1']);
  assert.deepEqual(nomes({ habits: [ciclo()] }, '2027-03-06'), []);
  // Um por semana, aos sábados: 05/12 é sábado; depois vêm 12, 19 e 26.
  const semanal = ciclo({ recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [6] } });
  assert.deepEqual(nomes({ habits: [semanal] }, '2026-12-26'), []);
  assert.deepEqual(nomes({ habits: [semanal] }, '2026-12-27'), ['c1']);
  assert.deepEqual(nomes({ habits: [ciclo({ recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 5, fromLast: true } })] }), []);
});

test('sai na primeira vez que retoma, ou ao deixar de lado; largar de novo volta', () => {
  const dias = ['2026-12-01', '2026-12-03', '2026-12-05'];
  assert.deepEqual(nomes({ habits: [ciclo({}, [...dias, hoje])] }), []);
  assert.deepEqual(nomes({ habits: [ciclo()], soltos: { c1: '2026-12-05' } }), []);
  assert.deepEqual(nomes({ habits: [ciclo({}, [...dias, '2026-12-08'])], soltos: { c1: '2026-12-05' } }), ['c1']);
});

test('saúde, dinheiro, trabalho, vínculos e fé não mancham, nem como segunda área', () => {
  for (const sourceModule of ['modulo_botica', 'modulo_enfermaria', 'modulo_mare', 'modulo_cofre', 'modulo_altar', 'modulo_oficio', 'modulo_lacos', 'modulo_sono', 'modulo_alimentacao']) assert.deepEqual(nomes({ habits: [ciclo({ sourceModule })] }), [], sourceModule);
  for (const areaId of ['area-saude-fisica', 'area-financas', 'area-espiritualidade', 'area-emocoes', 'area-carreira']) {
    assert.deepEqual(nomes({ habits: [ciclo({ areaId })] }), [], areaId);
    assert.deepEqual(nomes({ habits: [ciclo({ areaSecondaryId1: areaId })] }), [], areaId);
  }
  assert.deepEqual(manchas({ habits: [ciclo({ sourceModule: 'modulo_leitura' })] }).map(item => item.corpo), ['mental']);
});

test('vício só com a marca da pessoa, até integrar, guardar ou desmarcar', () => {
  const sombra = parte => ({ id: 's1', kind: 'sombra', nome: 'A que rola a tela', porta: 'livre', elemento: 'ar', cadastro: hoje, ...parte });
  assert.deepEqual(nomes({ sombras: [sombra()] }), []);
  assert.deepEqual(manchas({ sombras: [sombra({ vicio: true })] }), [{ id: 's1', corpo: 'mental', nome: 'A que rola a tela', de: 'sombra' }]);
  assert.deepEqual(nomes({ sombras: [sombra({ vicio: true, integrada: hoje })] }), []);
  assert.deepEqual(nomes({ sombras: [sombra({ vicio: true, guardada: true })] }), []);
});
