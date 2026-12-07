import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const bundled = await build({ entryPoints: ['src/lib/cycles/tempo-da-conclusao.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const modulo = { exports: {} };
new Function('module', 'exports', bundled.outputFiles[0].text)(modulo, modulo.exports);
const { cronometroDoCiclo, minutosDaConclusao } = modulo.exports;
const dia = new Date(2026, 11, 7, 12);

test('sem cronômetro vale o previsto, e sem previsto não vale tempo nenhum', () => {
  assert.equal(minutosDaConclusao(null, 10), 10);
  assert.equal(minutosDaConclusao(null, 0), 0);
});

test('com cronômetro vale o tempo medido, haja previsto ou não', () => {
  assert.equal(minutosDaConclusao(25 * 60, 10), 25);
  assert.equal(minutosDaConclusao(125, 10), 3);
  assert.equal(minutosDaConclusao(20, 0), 1);
});

test('só conta o cronômetro deste ciclo e desta data', () => {
  const timer = { entityId: 'a', entityType: 'HABIT', activityDate: '2026-12-07' };
  assert.equal(cronometroDoCiclo(timer, 'a', dia), true);
  assert.equal(cronometroDoCiclo(timer, 'b', dia), false);
  assert.equal(cronometroDoCiclo(timer, 'a', new Date(2026, 11, 6, 12)), false);
  assert.equal(cronometroDoCiclo({ ...timer, entityType: 'TASK' }, 'a', dia), false);
});

test('o checkbox do ciclo e o do subitem usam essa regra', () => {
  const pagina = readFileSync(new URL('../../src/pages/Ciclos.tsx', import.meta.url), 'utf8');
  assert.equal(pagina.split('const { minutos, medido } = tempoAoMarcar(').length, 3);
});
