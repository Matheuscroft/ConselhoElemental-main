import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// ADR-013: Vértex conferido com a Swiss Ephemeris (swetest) e percentuais por pesos.
const out = await build({
  stdin: { contents: ['casas', 'equilibrio', 'mapa'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { angulosEm, calcularMapa, equilibrioDe } = mod.exports;

const VERTEX = [327.9730441, 180.4846616, 46.8530794, 306.4348096];

test('o Vértex confere com a Swiss Ephemeris nos dois hemisférios', () => {
  REFERENCIA.forEach((caso, i) => {
    const { vertex } = angulosEm(new Date(caso.utc), caso.cidade.latitude, caso.cidade.longitude);
    assert.ok(Math.abs(vertex - VERTEX[i]) < 0.02, `${caso.nome}: ${vertex} x ${VERTEX[i]}`);
  });
});

test('os pesos reproduzem a divisão de um conjunto de signos conhecido', () => {
  // Só signos, sem data: 0 é Áries, 11 é Peixes.
  const em = (id, signo) => ({ id, longitude: signo * 30 + 15 });
  const corpos = [
    em('sol', 4), em('lua', 2), em('mercurio', 5), em('venus', 5), em('marte', 6), em('jupiter', 10), em('saturno', 0), em('urano', 10),
    em('netuno', 9), em('plutao', 8), em('quiron', 6), em('lilith', 5), em('nodoNorte', 5), em('nodoSul', 11), em('fortuna', 0),
  ];
  const angulos = { ascendente: 315, meioDoCeu: 225, vertex: 195 };
  const { elementos, modalidades } = equilibrioDe(corpos, angulos);
  assert.deepEqual(elementos, { fogo: 18, terra: 18, ar: 28, agua: 10 });
  assert.deepEqual(modalidades, { cardinal: 19, fixo: 25, mutavel: 30 });
});

test('sem a hora, os ângulos, o Vértex e a Fortuna ficam de fora', () => {
  const mapa = calcularMapa(REFERENCIA[0].nascimento, { semHora: true });
  assert.equal(Object.values(mapa.elementos).reduce((a, b) => a + b), 74 - 5 - 5 - 3 - 3);
});
