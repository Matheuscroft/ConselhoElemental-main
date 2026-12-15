import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 3: a Lua e a Maré ao lado das leituras. Só leitura, sem afirmar causa.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/leitura'; export * from './src/lib/oraculo/com-o-app';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, colocar, noDiaDaLeitura, quartoDaLongitude, leiturasNasFases, humorNosDiasDeLeitura, MINIMO_PARA_FASES } = mod.exports;

let n = 0;
function uma(dia, carta = 'maior-lua', virada = true) {
  const leitura = abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta' }, { id: `l-${++n}`, dia, registradaEm: `${dia}T12:00:00.000Z` });
  return virada ? colocar(leitura, leitura.tiragem.posicoes[0].id, carta) : leitura;
}
const mare = (dia, valor) => ({ id: `m-${++n}`, registradoEm: `${dia}T12:00:00.000Z`, dia, tipo: 'dia', valor, energia: null, emocoes: [], motivos: [] });
const dia = (d) => `2026-11-${String(d).padStart(2, '0')}`;

test('no dia da leitura: a fase da Lua, a parte iluminada e a Maré, quando houver', () => {
  const cheia = noDiaDaLeitura('2026-12-24', [mare('2026-12-24', 2), mare('2026-12-24', 1)]);
  assert.equal(cheia.lua, 'Lua Cheia');
  assert.ok(cheia.iluminada >= 95);
  assert.deepEqual(cheia.mare, { valor: 2, nome: 'Agradável' }, 'a média do dia, arredondada como na Maré');
  assert.equal(cheia.usaMare, true);
  const nova = noDiaDaLeitura('2026-12-09', [mare('2026-12-01', 0)]);
  assert.equal(nova.lua, 'Lua Nova');
  assert.ok(nova.iluminada <= 5);
  assert.equal(nova.mare, null, 'sem registro naquele dia');
  assert.equal(noDiaDaLeitura('2026-12-09', []).usaMare, false, 'quem não usa a Maré não ouve falar dela');
});

test('quartos da Lua: 90° em volta de cada fase principal', () => {
  assert.deepEqual([0, 44.9, 45, 134.9, 135, 224.9, 225, 314.9, 315, 359.9, -10].map(quartoDaLongitude),
    ['nova', 'nova', 'crescente', 'crescente', 'cheia', 'cheia', 'minguante', 'minguante', 'nova', 'nova', 'nova']);
});

test('leituras nas fases: só com cartas viradas e a partir do mínimo', () => {
  assert.equal(MINIMO_PARA_FASES, 12);
  const poucas = leiturasNasFases([uma('2026-12-24'), uma('2026-12-09'), uma('2026-12-10', 'maior-sol', false)], '2026-12-31');
  assert.equal(poucas.total, 2, 'a leitura sem carta virada não conta');
  assert.equal(poucas.basta, false);
  assert.deepEqual(poucas.fases.map(f => [f.id, f.quantas]), [['nova', 1], ['crescente', 0], ['cheia', 1], ['minguante', 0]]);
  const muitas = leiturasNasFases(Array.from({ length: 12 }, () => uma('2026-12-24')), '2026-12-31');
  assert.equal(muitas.basta, true);
  assert.equal(muitas.fases[2].parte, 1);
});

test('humor nos dias com leitura: o mesmo cálculo da Maré, três dias de cada lado', () => {
  const leituras = [uma(dia(1)), uma(dia(2)), uma(dia(3)), uma(dia(9), 'maior-sol', false)];
  const mares = [mare(dia(1), 2), mare(dia(2), 1), mare(dia(3), 2), mare(dia(7), 0), mare(dia(8), -1), mare(dia(9), 0)];
  const h = humorNosDiasDeLeitura(mares, leituras, '2026-11-30');
  assert.deepEqual(h, { diasCom: 3, diasSem: 3, mediaCom: 1.7, mediaSem: -0.3, nomeCom: 'Agradável', nomeSem: 'Neutro' });
  assert.equal(humorNosDiasDeLeitura(mares.slice(0, 5), leituras, '2026-11-30'), null, 'só dois dias sem leitura: nada aparece');
  assert.equal(humorNosDiasDeLeitura(mares, leituras, '2026-12-31', 'trimestre').diasCom, 3);
  assert.equal(humorNosDiasDeLeitura(mares, leituras, '2027-03-31', 'trimestre'), null, 'fora do período, não conta');
});
