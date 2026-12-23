import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Arcádia (ADR-025), fase 3: lazer com humor, energia e a noite seguinte. Coincidência, com 3 dias de cada lado.
const out = await build({ stdin: { contents: `export * from './src/lib/arcadia/cruzamentos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const HOJE = '2026-12-22';
const dia = n => `2026-12-${String(n).padStart(2, '0')}`;
const lazer = (n, extra = {}) => ({ id: `l${n}`, kind: 'momento', dia: dia(n), subarea: 'sub-lazer-jogos', ...extra });
const mare = (n, valor, energia = null) => ({ id: `m${n}`, dia: dia(n), valor, energia, emocoes: [], motivos: [], registradoEm: `${dia(n)}T20:00:00Z` });
const noite = (n, minutos, tipo = 'noite') => ({ id: `n${n}-${tipo}`, tipo, dia: dia(n), minutos });
const role = n => ({ id: `r${n}`, kind: 'momento', tipo: 'role', situacao: 'aconteceu', dia: dia(n), pessoas: ['Bia'] });
const junto = (extra = {}, hoje = HOJE) => lib.oQueAndaJunto({ registros: [], momentosDoLacos: [], mares: [], noites: [], ...extra }, hoje);
const vazio = { humor: null, energia: null, sono: null, porTipo: [] };

test('humor e energia: dias com lazer contra os outros, com 3 de cada lado', () => {
  const registros = [10, 11, 12].map(n => lazer(n)), mares = [mare(10, 2, 1), mare(11, 2, 1), mare(12, 2, 1), mare(13, 0, 0), mare(14, 1, 0), mare(15, -1)];
  const { humor, energia } = junto({ registros, mares });
  assert.deepEqual([humor.diasCom, humor.diasSem, humor.diferenca, lib.diferencaDoHumor(humor)], [3, 3, 2, '2 acima']);
  assert.equal(energia, null, 'só dois dias sem lazer têm energia');
  assert.equal(junto({ registros, mares: mares.slice(0, 5) }).humor, null, 'com 2 dias de um lado ainda é acaso');
});

test('os dias de antes do primeiro momento, os de hoje e os de mais de 90 dias ficam fora', () => {
  const registros = [10, 11, 12].map(n => lazer(n)), com = [mare(10, 2), mare(11, 2), mare(12, 2)];
  assert.equal(junto({ registros, mares: [mare(7, -3), mare(8, -3), mare(9, -3), ...com] }).humor, null, 'antes de usar o módulo não é "sem lazer"');
  assert.equal(junto({ registros, mares: [...com, mare(13, 0), mare(14, 0), mare(22, 0)] }).humor, null, 'hoje ainda não acabou');
  assert.ok(junto({ registros, mares: [...com, mare(13, 0), mare(14, 0), mare(15, 0)] }).humor);
  assert.deepEqual(junto({ registros, mares: [...com, mare(13, 0), mare(14, 0), mare(15, 0)] }, '2027-04-01'), vazio);
  assert.deepEqual(junto({ mares: com, momentosDoLacos: [role(10)] }), vazio, 'sem nenhum momento na Arcádia, nada');
});

test('sono: a noite seguinte é a que termina no outro dia; cochilo não conta', () => {
  const registros = [10, 11, 12].map(n => lazer(n));
  const noites = [noite(10, 300), noite(11, 480), noite(12, 480), noite(13, 480), noite(14, 450), noite(15, 450), noite(16, 450), noite(14, 60, 'cochilo')];
  const { sono } = junto({ registros, noites });
  assert.deepEqual([sono.mediaCom, sono.mediaSem, sono.diasCom, sono.diasSem], [480, 450, 3, 3]);
  assert.equal(lib.diferencaDoSono(sono), '30 min a mais');
  assert.deepEqual([{ diferenca: -95 }, { diferenca: 9 }, { diferenca: -120 }].map(lib.diferencaDoSono), ['1 h 35 a menos', 'sem diferença', '2 h a menos']);
});

test('rolê do Laços conta como dia de lazer; por tipo, compara com os dias sem nenhum lazer', () => {
  const registros = [lazer(8), lazer(9), lazer(10), ...[11, 12, 13].map(n => lazer(n, { subarea: 'sub-lazer-ocio' }))];
  const mares = [8, 9, 10].map(n => mare(n, 1)).concat([11, 12, 13].map(n => mare(n, 3)), [14, 15, 16].map(n => mare(n, 0)), mare(17, 3));
  const { humor, porTipo } = junto({ registros, mares, momentosDoLacos: [role(17)] });
  assert.deepEqual([humor.diasCom, humor.diasSem], [7, 3]);
  assert.deepEqual(porTipo.map(item => [item.nome, item.diasCom, item.diasSem, item.diferenca]), [['Jogos', 3, 3, 1], ['Ócio', 3, 3, 3]]);
});
