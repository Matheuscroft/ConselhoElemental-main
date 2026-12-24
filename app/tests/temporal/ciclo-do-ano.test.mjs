import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const { outputFiles } = await build({ stdin: { contents: "export * from './src/lib/temporal/ciclo-do-ano'; export { viradasDoAno } from './src/lib/temporal/viradas-do-sol'; export { Seasons } from 'astronomy-engine';", resolveDir: raiz, loader: 'ts' }, bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], alias: { '@': `${raiz}src` }, write: false });
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const MINUTO = 60_000;

test('o Sol chega às quatro estações no instante calculado pela biblioteca', () => {
  for (const ano of [2026, 2027, 2031]) {
    const s = m.Seasons(ano), certos = [[0, s.mar_equinox], [90, s.jun_solstice], [180, s.sep_equinox], [270, s.dec_solstice]];
    for (const [graus, { date }] of certos) assert.ok(Math.abs(m.instanteDoSol(date.getTime() + 20 * 864e5, graus) - date.getTime()) < 2 * MINUTO, `${ano} ${graus}`);
  }
});

test('as entradas nos signos batem com as das metas', () => {
  for (const { signo, quando } of m.viradasDoAno(2027)) assert.ok(Math.abs(m.instanteDoSol(quando.getTime() - 9 * 864e5, signo * 30) - quando.getTime()) < 2 * MINUTO, String(signo));
});

test('a estação é oposta nos dois hemisférios e volta à mesma longitude', () => {
  assert.equal(m.estacaoEm(180, 'south'), 0); // primavera do Sul em setembro
  assert.equal(m.estacaoEm(270, 'south'), 1); // verão em dezembro
  assert.equal(m.estacaoEm(0, 'north'), 0);
  assert.equal(m.estacaoEm(270, 'north'), 3); // inverno em dezembro
  for (const hemisferio of ['north', 'south']) for (const e of [0, .5, 1.25, 2.9, 3.99]) assert.ok(Math.abs(m.estacaoEm(m.longitudeDa(e, hemisferio), hemisferio) - e) < 1e-9);
});

test('as horas de luz vão por extenso, sem 60 minutos', () => {
  assert.equal(m.horasEmTexto(12.5), '12h30');
  assert.equal(m.horasEmTexto(11.999), '12h00');
});

test('o Sol a pino vai de um trópico ao outro', () => {
  assert.ok(Math.abs(m.solAPino(Date.parse('2026-12-21T20:50:00Z')) + 23.44) < .02);
  assert.ok(Math.abs(m.solAPino(Date.parse('2026-06-21T08:24:00Z')) - 23.44) < .02);
  assert.ok(Math.abs(m.solAPino(Date.parse('2026-03-20T14:46:00Z'))) < .02);
});
