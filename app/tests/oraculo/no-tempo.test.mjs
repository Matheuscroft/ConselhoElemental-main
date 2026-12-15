import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 3: as cartas ao longo do tempo. Só a partir de um mínimo, com o total ao lado.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/leitura'; export * from './src/lib/oraculo/no-tempo';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, colocar, cartasNoTempo, MINIMO_NO_TEMPO, porcento, mediaEmTexto } = mod.exports;

let n = 0;
/** Uma leitura física de uma carta só, no dia dado. */
function uma(carta, dia = '2026-12-14', invertida = false) {
  const leitura = abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta' }, { id: `l-${++n}`, dia, registradaEm: `${dia}T12:00:00.000Z` });
  return colocar(leitura, leitura.tiragem.posicoes[0].id, carta, invertida);
}
/** `quantas` leituras de uma carta, girando pelos 56 menores para não repetir à toa. */
const menores = ['paus', 'copas', 'espadas', 'ouros'].flatMap(naipe => Array.from({ length: 14 }, (_, i) => `${naipe}-${String(i + 1).padStart(2, '0')}`));
const variadas = (quantas, dia) => Array.from({ length: quantas }, (_, i) => uma(menores[i % menores.length], dia));

test('abaixo do mínimo, conta mas não basta para a lista', () => {
  const r = cartasNoTempo(variadas(MINIMO_NO_TEMPO - 1), '2026-12-14');
  assert.equal(MINIMO_NO_TEMPO, 40);
  assert.equal(r.total, 39);
  assert.equal(r.leituras, 39);
  assert.equal(r.basta, false);
  assert.equal(cartasNoTempo(variadas(MINIMO_NO_TEMPO), '2026-12-14').basta, true);
});

test('só conta cartas viradas; leituras sem carta virada não entram', () => {
  const fechada = abrirLeitura({ modo: 'virtual', tiragem: 'tres-cartas' }, { id: 'v', dia: '2026-12-14', registradaEm: 'x' });
  const r = cartasNoTempo([fechada, uma('maior-lua')], '2026-12-14');
  assert.equal(r.total, 1);
  assert.equal(r.leituras, 1);
});

test('as que mais saíram: duas vezes ou mais, por vezes e depois na ordem do baralho, com as invertidas', () => {
  const leituras = [...variadas(40), uma('maior-lua'), uma('maior-lua', undefined, true), uma('maior-lua'), uma('maior-louco'), uma('maior-louco')];
  const r = cartasNoTempo(leituras, '2026-12-14');
  assert.equal(r.total, 45);
  assert.deepEqual(r.maisVezes.slice(0, 2).map(item => [item.carta.id, item.vezes, item.invertida]), [['maior-lua', 3, 1], ['maior-louco', 2, 0]]);
  assert.ok(r.maisVezes.every(item => item.vezes >= 2));
  assert.ok(r.maisVezes.length <= 5);
});

test('empate no corte sai inteiro: a lista não escolhe entre cartas iguais', () => {
  // 40 menores (paus, copas e metade de espadas uma vez cada) e mais 6 cartas com duas vezes cada.
  const pares = ['maior-lua', 'maior-sol', 'maior-estrela', 'maior-mundo', 'maior-louco', 'maior-mago'];
  const r = cartasNoTempo([...variadas(40), ...pares.flatMap(id => [uma(id), uma(id)])], '2026-12-14');
  assert.deepEqual(r.maisVezes, [], 'seis empatadas em duas vezes: nenhuma entra');
  const r2 = cartasNoTempo([...variadas(40), uma('maior-lua'), ...pares.flatMap(id => [uma(id), uma(id)])], '2026-12-14');
  assert.deepEqual(r2.maisVezes.map(item => item.carta.id), ['maior-lua'], 'a de três vezes fica, as empatadas saem');
});

test('nunca saíram, na ordem do baralho, e a média de cada carta', () => {
  const r = cartasNoTempo(variadas(56), '2026-12-14');
  assert.equal(r.nuncaSairam.length, 22);
  assert.ok(r.nuncaSairam.every(carta => carta.tipo === 'maior'));
  assert.equal(r.nuncaSairam[0].id, 'maior-louco');
  assert.equal(mediaEmTexto(r.media), '0,7');
  assert.equal(mediaEmTexto(156 / 78), '2');
});

test('grupos: maiores e os naipes na ordem da rosa, com a parte no baralho ao lado', () => {
  const r = cartasNoTempo([...variadas(56), ...Array.from({ length: 4 }, () => uma('maior-lua'))], '2026-12-14');
  assert.deepEqual(r.grupos.map(g => [g.id, g.nome, g.quantas]), [['maiores', 'Arcanos maiores', 4], ['fogo', 'Paus', 14], ['ar', 'Espadas', 14], ['agua', 'Copas', 14], ['terra', 'Ouros', 14]]);
  assert.equal(porcento(r.grupos[0].parte), '7%');
  assert.equal(porcento(r.grupos[0].noBaralho), '28%');
  assert.equal(porcento(r.grupos[1].noBaralho), '18%');
});

test('período: 3 meses e 12 meses contam do dia de hoje para trás', () => {
  const leituras = [uma('maior-lua', '2026-12-14'), uma('maior-lua', '2026-09-15'), uma('maior-lua', '2026-09-14'), uma('maior-lua', '2025-12-15'), uma('maior-lua', '2025-12-14'), uma('maior-lua', '2026-12-20')];
  assert.equal(cartasNoTempo(leituras, '2026-12-14', 'trimestre').total, 2, '91 dias: de 15/09 a 14/12');
  assert.equal(cartasNoTempo(leituras, '2026-12-14', 'ano').total, 4, '365 dias: de 15/12/2025 a 14/12/2026');
  assert.equal(cartasNoTempo(leituras, '2026-12-14', 'tudo').total, 6, 'todo o diário, até leitura com data adiante');
});
