import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const out = await build({ stdin: { contents: `export * from './src/lib/mare/apoio'; export * from './src/lib/mare/exportar'; export * from './src/lib/mare/reflexao';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const m = mod.exports;

let n = 0;
const dia = d => `2026-12-${String(d).padStart(2, '0')}`;
const reg = (d, valor, extra = {}) => ({ id: `r${n++}`, registradoEm: `${dia(d)}T12:00:00.000Z`, dia: dia(d), tipo: 'dia', valor, energia: null, emocoes: [], motivos: [], ...extra });

test('apoio: só depois de 5 dias seguidos desagradáveis; hoje sem registro não quebra, um dia bom ou vazio quebra', () => {
  const seis = [4, 5, 6, 7, 8].map(d => reg(d, -2));
  assert.equal(m.diasDificeisSeguidos(seis, dia(8)), 5);
  assert.equal(m.diasDificeisSeguidos(seis, dia(9)), 5, 'hoje ainda sem registro: a sequência termina ontem');
  assert.equal(m.diasDificeisSeguidos(seis, dia(10)), 0, 'dois dias sem registro encerram');
  assert.equal(m.mostrarApoio(seis, dia(8), null), true);
  assert.equal(m.mostrarApoio(seis.slice(1), dia(8), null), false, 'só 4 dias');
  assert.equal(m.diasDificeisSeguidos([...seis, reg(8, 2)], dia(8)), 0, 'média do dia: −2 e +2 dá 0, quebra');
  assert.equal(m.mostrarApoio([...seis.slice(0, 4), reg(8, 0)], dia(8), null), false, 'um dia neutro quebra');
});

test('apoio: dispensado não volta por 14 dias', () => {
  const longa = Array.from({ length: 30 }, (_, i) => reg(i + 1, -3));
  assert.equal(m.mostrarApoio(longa, dia(10), dia(10)), false);
  assert.equal(m.mostrarApoio(longa, dia(23), dia(10)), false);
  assert.equal(m.mostrarApoio(longa, dia(24), dia(10)), true);
  assert.equal(m.mostrarApoio(longa, dia(24), 'lixo'), true);
});

test('exportar: CSV com nomes, sem a nota por padrão, com aspas e proteção contra fórmula; JSON com ids e nomes', () => {
  const registros = [reg(2, 1, { energia: -3, emocoes: ['calmo'], motivos: ['sono'], nota: '=SOMA(1;2), "ok"' }), reg(1, -3, { nota: 'segredo' })];
  const sem = m.paraCsv(registros, { incluirNota: false });
  assert.ok(!sem.includes('segredo') && !sem.includes('nota'), 'sem nota');
  assert.ok(sem.startsWith(String.fromCharCode(0xFEFF)));
  const linhas = sem.split('\r\n');
  assert.ok(linhas[1].startsWith('2026-12-01'), 'em ordem de data');
  assert.match(linhas[2], /Calmo/);
  const com = m.paraCsv(registros, { incluirNota: true });
  assert.ok(com.includes(`"'=SOMA(1;2), ""ok"""`), 'apóstrofo antes do =, aspas dobradas');
  const json = JSON.parse(m.paraJson(registros, { incluirNota: false }, new Date('2026-12-09T10:00:00Z')));
  assert.equal(json.registros.length, 2);
  assert.deepEqual(json.registros[1].emocoes, [{ id: 'calmo', nome: 'Calmo' }]);
  assert.equal(json.registros[1].nota, undefined);
  assert.equal(JSON.parse(m.paraJson(registros, { incluirNota: true })).registros[0].nota, 'segredo');
});

test('IA: ainda indisponível, com a mensagem pronta', () => {
  assert.equal(m.IA_DISPONIVEL, false);
  assert.match(m.MENSAGEM_IA_INDISPONIVEL, /ainda não está disponível/);
});
