import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// O espelho vivo (22/12/2026): que ferramenta aparece, o quanto o vidro embaça, o que se escreve nele e onde o dedo toca.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/ferramentas'; export * from './src/lib/espelho/no-espelho'; export * from './src/components/espelho/vidro';
  export { CATALOGO_DE_MANUTENCOES } from './src/lib/espelho/catalogo'; export { FUNCOES, INTERRUPTORES, SUBAREAS_DO_ESPELHO } from './src/lib/espelho/tipos'; export { relogioDaUltimaVez } from './src/lib/temporal/ultima-vez';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const HOJE = '2026-12-22', ver = (feitos, cada, referencia) => lib.noEspelho(lib.relogioDaUltimaVez(feitos, cada, HOJE, referencia), cada);

test('cada item do catálogo tem a própria ferramenta, e todo retrato existe', () => {
  const ids = lib.CATALOGO_DE_MANUTENCOES.map(item => lib.ferramentaDoCuidado({ tipo: item.id, subarea: item.subarea }));
  assert.equal(new Set(ids).size, ids.length, 'sem repetir');
  for (const id of lib.FERRAMENTAS) assert.ok(existsSync(`public${lib.retratoDaFerramenta(id)}`), id);
});

test('o cuidado que a pessoa criou, os interruptores e as funções também têm ferramenta', () => {
  for (const { id } of lib.SUBAREAS_DO_ESPELHO) assert.ok(lib.FERRAMENTAS.includes(lib.ferramentaDoCuidado({ tipo: 'outra', subarea: id })), id);
  for (const { id } of lib.INTERRUPTORES) assert.ok(lib.FERRAMENTAS.includes(lib.ferramentaDoInterruptor(id)), id);
  for (const { id } of lib.FUNCOES) assert.ok(lib.FERRAMENTAS.includes(lib.ferramentaDaFuncao(id)), id);
});

test('o vidro vai de limpo a embaçado, e o dedo escreve os dias que faltam', () => {
  assert.deepEqual({ ...ver([HOJE], 30) }, { fracao: 0, escrito: '', curto: 'Feito hoje', feitoHoje: true });
  const meio = ver(['2026-12-07'], 30);
  assert.equal(meio.fracao, .5); assert.equal(meio.escrito, '15'); assert.equal(meio.curto, 'Faltam 15 dias');
  assert.equal(ver(['2026-12-16'], 7).curto, 'Falta 1 dia');
  assert.equal(ver(['2026-12-15'], 7).escrito, '*');
  assert.equal(ver(['2026-12-12'], 7).escrito, '+3'); assert.equal(ver(['2026-12-12'], 7).curto, 'Passou 3 dias');
  assert.equal(ver(['2026-01-01'], 7).escrito, '+99', 'no vidro cabem dois algarismos');
});

test('nunca feito convida e não conta atraso', () => {
  const nunca = ver([], 30, '2026-11-01');
  assert.equal(nunca.curto, 'Quando puder'); assert.equal(nunca.escrito, '*'); assert.equal(nunca.feitoHoje, false);
});

test('a linha das vezes vai da primeira à próxima, com as oito últimas', () => {
  const linha = lib.linhaDoTempo(['2026-12-02', '2026-12-12', '2026-12-02', '2027-01-01'], HOJE, '2027-01-11');
  assert.deepEqual(linha.feitos.map(item => item.dia), ['2026-12-02', '2026-12-12'], 'sem repetir e sem futuro');
  assert.equal(linha.feitos[0].em, 0); assert.equal(linha.hoje, .5); assert.equal(linha.proximo, 1);
  const vencida = lib.linhaDoTempo(['2026-12-02'], HOJE, '2026-12-10');
  assert.equal(vencida.hoje, 1); assert.equal(vencida.proximo, null);
  assert.equal(lib.linhaDoTempo(Array.from({ length: 12 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`), HOJE, null).feitos.length, 8);
  assert.ok(Number.isFinite(lib.linhaDoTempo([HOJE], HOJE, null).feitos[0].em), 'um dia só não divide por zero');
});

test('o toque só limpa dentro do vidro', () => {
  const centro = lib.noVidro(180, 160 - -lib.VIDRO.meio * (320 / lib.VIDRO.altura), 360, 320);
  assert.ok(centro && Math.abs(centro.x) < 1e-9 && Math.abs(centro.y) < 1e-9, 'o meio do vidro');
  assert.equal(lib.noVidro(10, 160, 360, 320), null, 'ao lado da moldura');
  assert.equal(lib.noVidro(180, 2, 360, 320), null, 'na coroa');
});
