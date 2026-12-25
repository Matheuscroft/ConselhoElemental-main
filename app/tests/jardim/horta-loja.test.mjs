import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Horta do Jardim (ADR-029), a loja: plantar, marcar a fase, colher, replantar e encerrar, sem pagar pontos e sem perder nada na cópia.
const out = await build({ stdin: { contents: `export * from './src/lib/jardim/tipos'; export { faseAtual, rendeuNoPlantio, rendimentoDoAno } from './src/lib/jardim/horta'; export { regaDoDia } from './src/lib/jardim/rega';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const horta = () => { const f = fixture(); return () => f.core.getState(); };
const terra = s => Math.round(s().user.xp_earth * 100) / 100;
const canteiro = (s, plantio = {}) => s().addPlanta({ nome: 'Canteiro', tipo: 'horta', rega: { cadaDias: 1 }, plantio: { cultura: ' Alface ', pes: 20, plantadoEm: mais(-30), colherEm: mais(5), ...plantio } });
const dela = (s, id) => lib.plantasDe(s().jardimItens).find(item => item.id === id);
const diario = s => s().jardimRegistros.filter(item => item.kind === 'diario');

test('o plantio exige cultura, dia que já chegou e colheita depois', () => {
  const s = horta();
  for (const errado of [{ cultura: ' ' }, { plantadoEm: mais(1) }, { colherEm: mais(-31) }, { pes: 0 }, { pes: 1.5 }]) assert.throws(() => canteiro(s, errado));
  const { id, plantio } = canteiro(s, { pes: undefined, colherEm: '' });
  assert.deepEqual(plain(plantio), { id: plantio.id, cultura: 'Alface', plantadoEm: mais(-30) });
  s().updatePlanta(id, { nome: 'Canteiro da cerca', tipo: 'horta', rega: { cadaDias: 2 } });
  assert.equal(dela(s, id).plantio.cultura, 'Alface', 'ajustar a planta não mexe no plantio');
});

test('fases: uma por dia, e colher não paga pontos', () => {
  const s = horta(), antes = terra(s), { id } = canteiro(s), fase = () => lib.faseAtual(dela(s, id), s().jardimRegistros).fase;
  s().marcarFase(id, 'broto'); s().marcarFase(id, 'ponto'); s().marcarFase(id, 'ponto');
  assert.equal(diario(s).length, 1, 'trocar de ideia no mesmo dia corrige');
  assert.equal(fase(), 'ponto');
  s().colher(id, { dia: HOJE, quantidade: 3, unidade: ' maços ' });
  s().colher(id, { dia: mais(-1), unidade: 'maços' });
  assert.equal(fase(), 'colheita');
  assert.deepEqual(lib.rendeuNoPlantio(dela(s, id), s().jardimRegistros), { cultura: 'Alface', vezes: 2, totais: [{ quantidade: 3, unidade: 'maços' }] });
  for (const errada of [{ dia: mais(-31) }, { dia: mais(1) }, { dia: HOJE, quantidade: -1 }]) assert.throws(() => s().colher(id, errada));
  s().marcarFase(id, 'flor');
  assert.equal(diario(s).length, 4, 'depois de colher, a fase nova não apaga a colheita');
  assert.equal(terra(s), antes);
});

test('corrigir a cultura acompanha as colheitas; tirar o marco da colheita tira o quanto', () => {
  const s = horta(), { id, plantio } = canteiro(s), registro = s().colher(id, { dia: HOJE, quantidade: 2, unidade: 'kg' });
  s().ajustarPlantio(id, { cultura: 'Rúcula', plantadoEm: mais(-20) });
  assert.equal(dela(s, id).plantio.id, plantio.id);
  assert.equal(diario(s)[0].colheu.cultura, 'Rúcula');
  s().updateDiario(registro.id, { dia: HOJE, marco: 'colheita', nota: 'boa' });
  assert.equal(diario(s)[0].colheu.quantidade, 2);
  s().updateDiario(registro.id, { dia: HOJE, nota: 'boa' });
  assert.equal(diario(s)[0].colheu, undefined);
});

test('replantar guarda o plantio antigo, e encerrar deixa o canteiro descansar', () => {
  const s = horta(), { id } = canteiro(s);
  s().colher(id, { dia: HOJE, quantidade: 5, unidade: 'maços' });
  s().plantarNoCanteiro(id, { cultura: 'Cenoura', plantadoEm: HOJE });
  assert.deepEqual(dela(s, id).plantiosAntigos.map(item => [item.cultura, item.ate]), [['Alface', HOJE]]);
  assert.equal(lib.faseAtual(dela(s, id), s().jardimRegistros).fase, 'plantado', 'a colheita de hoje era do plantio antigo');
  assert.equal(lib.regaDoDia(s().jardimItens, s().jardimRegistros, HOJE).faltam.length, 1);
  s().encerrarPlantio(id); s().encerrarPlantio(id);
  assert.equal(dela(s, id).plantio, undefined);
  assert.equal(dela(s, id).plantiosAntigos.length, 2);
  assert.equal(lib.regaDoDia(s().jardimItens, s().jardimRegistros, HOJE).faltam.length, 0);
  for (const acao of [() => s().marcarFase(id, 'broto'), () => s().colher(id, { dia: HOJE }), () => s().ajustarPlantio(id, { cultura: 'A', plantadoEm: HOJE })]) assert.throws(acao, /vazio/);
  assert.equal(lib.rendimentoDoAno(s().jardimRegistros, HOJE.slice(0, 4))[0].totais[0].quantidade, 5, 'o que rendeu continua');
});

test('a colheita vai para o Caldeirão uma vez, e a cópia devolve a horta inteira', () => {
  const s = horta(), { id } = canteiro(s), registro = s().colher(id, { dia: HOJE, quantidade: 5, unidade: 'maços' });
  s().guardarColheita(registro.id, { nome: 'Alface', validade: mais(4), quantidade: 5, unidade: 'maços' });
  assert.throws(() => s().guardarColheita(registro.id, { nome: 'Alface', validade: mais(4) }));
  assert.equal(diario(s)[0].colheu.quantidade, 5);
  const core = { jardimItens: s().jardimItens, jardimRegistros: s().jardimRegistros }, volta = lib.decodeCore(plain(lib.encodeCore({ ...s(), ...core })));
  assert.deepEqual(plain(volta.jardimItens), plain(core.jardimItens));
  assert.deepEqual(plain(volta.jardimRegistros), plain(core.jardimRegistros));
});

test('com o relógio parado, a última anotação do dia continua sendo a última', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (let i = 0; i < 12; i++) {
    const s = horta(), { id } = canteiro(s);
    s().marcarFase(id, 'ponto'); s().colher(id, { dia: HOJE }); s().marcarFase(id, 'flor');
    assert.equal(lib.faseAtual(dela(s, id), s().jardimRegistros).fase, 'flor');
    s().colher(id, { dia: HOJE });
    assert.equal(lib.faseAtual(dela(s, id), s().jardimRegistros).fase, 'colheita');
  }
});
