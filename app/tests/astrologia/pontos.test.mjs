import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// ADR-013: Nodos, Lilith e Parte da Fortuna. Nodo e Lilith médios conferidos com o swetest (-pmA) em 14/12/2026.
const out = await build({
  stdin: { contents: ['mapa', 'pontos', 'zodiaco', 'casas'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { calcularMapa, casaDe, diferenca, lilithEm, nodoNorteEm, quironEm, volta } = mod.exports;

/** Nodo médio e apogeu médio, na ordem dos mapas de referência. */
const SWISS = [[359.5996046, 130.0120456], [136.4947988, 164.4301591], [211.0967945, 82.213125], [44.5383301, 72.615674]];

test('Nodo Norte e Lilith conferem com o Swiss Ephemeris', () => {
  REFERENCIA.forEach((caso, i) => {
    const quando = new Date(caso.utc);
    const [nodo, lilith] = SWISS[i];
    assert.ok(Math.abs(diferenca(nodoNorteEm(quando), nodo)) < 0.02, `${caso.nome}: nodo ${nodoNorteEm(quando)} x ${nodo}`);
    assert.ok(Math.abs(diferenca(lilithEm(quando), lilith)) < 0.05, `${caso.nome}: Lilith ${lilithEm(quando)} x ${lilith}`);
  });
});

test('Quíron, interpolado da tabela do JPL, confere com o Swiss Ephemeris', () => {
  const swiss = [87.8527262, 337.0638665, 173.6009655, 293.7256384];
  REFERENCIA.forEach((caso, i) => {
    const achado = quironEm(new Date(caso.utc));
    assert.ok(Math.abs(diferenca(achado, swiss[i])) < 0.02, `${caso.nome}: ${achado} x ${swiss[i]}`);
  });
  assert.equal(quironEm(new Date('1899-12-31T00:00:00Z')), null);
  assert.equal(quironEm(new Date('2102-01-01T00:00:00Z')), null);
  assert.ok(quironEm(new Date('1900-01-05T00:00:00Z')) !== null && quironEm(new Date('2100-12-31T00:00:00Z')) !== null, 'as pontas da tabela');
});

test('o mapa traz os pontos à parte, com a casa; a Fortuna muda de fórmula de dia e de noite', () => {
  let houveDia = false;
  let houveNoite = false;
  for (const caso of REFERENCIA) {
    const mapa = calcularMapa(caso.nascimento, { hora: caso.hora, cidade: caso.cidade });
    assert.deepEqual(mapa.pontos.map(p => p.id), ['quiron', 'lilith', 'nodoNorte', 'nodoSul', 'fortuna']);
    assert.equal(mapa.astros.length, 10, 'os pontos não entram nos astros');
    const [, , norte, sul, fortuna] = mapa.pontos;
    assert.ok(Math.abs(Math.abs(diferenca(sul.longitude, norte.longitude)) - 180) < 1e-9);
    for (const p of mapa.pontos) assert.equal(p.casa, casaDe(p.longitude, mapa.angulos.cuspides));
    const [sol, lua] = mapa.astros;
    const deDia = casaDe(sol.longitude, mapa.angulos.cuspides) >= 7;
    houveDia ||= deDia;
    houveNoite ||= !deDia;
    const esperada = volta(mapa.angulos.ascendente + (deDia ? lua.longitude - sol.longitude : sol.longitude - lua.longitude));
    assert.ok(Math.abs(diferenca(fortuna.longitude, esperada)) < 1e-9);
  }
  assert.ok(houveDia && houveNoite, 'os casos cobrem nascimento de dia e de noite');
});

test('sem a hora, há nodos e Lilith, sem casa e sem Parte da Fortuna', () => {
  const mapa = calcularMapa(REFERENCIA[0].nascimento, { semHora: true });
  assert.deepEqual(mapa.pontos.map(p => p.id), ['quiron', 'lilith', 'nodoNorte', 'nodoSul']);
  assert.ok(mapa.pontos.every(p => p.casa === null));
});
