import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// ADR-013: aspectos de Quíron e Lilith, à parte dos astros, e os textos da jornada dos Nodos.
const out = await build({
  stdin: { contents: ['aspectos', 'mapa', 'zodiaco', 'textos'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { ASPECTOS, BAGAGEM_DO_NODO_SUL, DESTINO_DO_NODO_NORTE, SOBRE_A_JORNADA, calcularMapa, diferenca, juntarAspectos, toleranciaDoPonto } = mod.exports;

const EXTRAS = ['quiron', 'lilith'];

test('cada aspecto com Quíron ou Lilith confere com as posições e a tolerância', () => {
  let total = 0;
  for (const caso of REFERENCIA) {
    const mapa = calcularMapa(caso.nascimento, { hora: caso.hora, cidade: caso.cidade });
    const onde = Object.fromEntries([...mapa.astros, ...mapa.pontos].map(c => [c.id, c.longitude]));
    for (const a of mapa.aspectosDosPontos) {
      total += 1;
      assert.ok(EXTRAS.includes(a.a) || EXTRAS.includes(a.b));
      assert.ok(![a.a, a.b].some(id => ['nodoNorte', 'nodoSul', 'fortuna'].includes(id)), 'Nodos e Fortuna não fazem aspectos');
      const orbe = Math.abs(Math.abs(diferenca(onde[a.a], onde[a.b])) - ASPECTOS[a.tipo].angulo);
      assert.ok(Math.abs(orbe - a.orbe) < 1e-9 && orbe <= toleranciaDoPonto(a.tipo), `${a.a}-${a.b}`);
      assert.equal(a.incerto, false, 'com a hora nada é incerto');
    }
    assert.ok(mapa.aspectos.every(a => ![a.a, a.b].some(id => EXTRAS.includes(id))), 'a lista dos astros não muda');
    const juntos = juntarAspectos(mapa.aspectos, mapa.aspectosDosPontos);
    assert.equal(juntos.length, mapa.aspectos.length + mapa.aspectosDosPontos.length);
    assert.ok(juntos.every((a, i) => i === 0 || a.orbe >= juntos[i - 1].orbe));
  }
  assert.ok(total > 8, `aspectos achados: ${total}`);
});

test('a jornada dos Nodos tem um texto por signo de cada lado, sem prometer destino', () => {
  assert.equal(BAGAGEM_DO_NODO_SUL.length, 12);
  assert.equal(DESTINO_DO_NODO_NORTE.length, 12);
  assert.equal(new Set([...BAGAGEM_DO_NODO_SUL, ...DESTINO_DO_NODO_NORTE]).size, 24);
  for (const texto of [SOBRE_A_JORNADA, ...BAGAGEM_DO_NODO_SUL, ...DESTINO_DO_NODO_NORTE]) {
    assert.doesNotMatch(texto, /vai (acontecer|ter)|certamente|karma|vidas passadas|dinheiro|saúde|doença|morte/i);
  }
});
