import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// "Yanomami" (ADR-031, seção 72; Matheus, 27/12/2026): contada quase sempre por Davi Kopenawa, com o que é dos xamãs de fora.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/yanomami'; export { LIMITES } from './src/lib/altar/tipos'; export { PORTAS, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, T = lib.TEXTOS_YANOMAMIS, tela = readFileSync('src/components/altar/PaginaYanomami.tsx', 'utf8'), estilo = readFileSync('src/components/altar/yanomami.css', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const praticas = [lib.USAR_O_CEU, lib.USAR_O_CORPO, lib.USAR_A_ROCA, lib.USAR_OS_CIRCULOS, lib.USAR_O_CESTO];
const tudo = JSON.stringify([lib.CEU, lib.CORPO, lib.ROCA, lib.XAPIRI, lib.HISTORIAS, lib.CIRCULOS, lib.CESTO, lib.OLHAR, lib.LUTA, praticas, T]);

test('o céu adoece e sara em cinco passos, e quem conta é Davi Kopenawa', () => {
  assert.deepEqual(lib.CEU.map(passo => passo.id), ['ouro-quieto', 'buraco', 'fumaca', 'rachadura', 'seguram']);
  assert.match(T.ceuQuem, /Davi Kopenawa.*Bruce Albert.*A queda do céu/s); for (const passo of lib.CEU) assert.ok(passo.seguir, passo.id);
});

test('as oito plantas têm camada na tela, e os pontos ficam dentro do desenho', () => {
  assert.equal(lib.ROCA.length, 8); for (const { id } of lib.ROCA) assert.ok(tela.includes(`'${id}'`), id);
  for (const item of [...lib.CORPO, ...lib.XAPIRI]) assert.ok(item.x > 5 && item.x < 95 && item.y > 5 && item.y < 95, item.id);
  const raios = lib.CIRCULOS.map(item => item.raio); assert.deepEqual(raios, [...raios].sort((a, b) => a - b)); assert.ok(raios.at(-1) < 50);
});

test('os xapiri são só para conhecer, e o que é dos xamãs fica de fora', () => {
  const parte = tela.slice(tela.indexOf('function Xapiri'), tela.indexOf('function Historias')); assert.doesNotMatch(parte, /BotaoUsar|aoUsar/); assert.match(T.xapiriReserva, /não tem prática nenhuma/);
  assert.match(T.reserva, /não estão aqui/); assert.match(T.reserva, /não é nosso para ensinar/); assert.match(T.reserva, /não há "seu xapiri" para descobrir/); assert.match(T.deOnde, /Falta a leitura de alguém yanomami/);
  assert.doesNotMatch(tudo, /—|ayahuasca|(?<!iga)rapé|yãkoana|yakoana|epena|tenda do suor|animal de poder|\bíndios?\b/i);
});

test('toda história diz quem conta e quando, e as fontes não se repetem', () => {
  for (const item of lib.HISTORIAS) assert.match(item.quem, /Davi Kopenawa.*(19|20)\d\d/, item.id);
  assert.equal(new Set(T.fontes.map(fonte => fonte.url)).size, T.fontes.length); const anos = lib.LUTA.map(item => Number(item.quando)); assert.deepEqual(anos, [...anos].sort((a, b) => a - b));
});

test('cada endereço leva a um lugar só, os desenhos existem, e nada se guarda nem paga', () => {
  const ids = [...lib.CEU, ...lib.CORPO, ...lib.XAPIRI, ...lib.HISTORIAS, ...lib.CIRCULOS, ...lib.OLHAR].map(item => item.id).concat('roca', 'cesto', 'luta'); assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.ok(lib.lugarYanomami(id), id);
  assert.equal(lib.lugarYanomami(''), undefined); assert.ok(altar.includes("params.get('yanomami')")); assert.ok(lib.PORTAS.find(porta => porta.id === 'indigena').paginas.includes('yanomami')); assert.ok(lib.PAGINAS_DO_ALTAR.some(pagina => pagina.id === 'yanomami'));
  const desenhos = [...lib.CEU.map(item => `ceu-${item.id}`), 'corpo', 'roca-chao', ...lib.ROCA.map(item => `roca-${item.id}`), 'xapiri', ...lib.HISTORIAS.map(item => item.id), 'circulos', 'cesto'];
  for (const id of desenhos) { const desenho = `public/compendio/yanomami/cenas/${id}.webp`; assert.ok(existsSync(desenho) && statSync(desenho).size < 75_000, desenho); } assert.ok(existsSync('public/compendio/capas/yanomami.webp'));
  for (const item of [...lib.HISTORIAS, ...lib.OLHAR, ...praticas]) { assert.equal(item.gestos.length, 3, item.nome); for (const gesto of item.gestos) assert.ok(gesto.length <= lib.LIMITES.nome, gesto); }
  assert.doesNotMatch(tela, /localStorage|addTask|registrar|usePrana/); assert.match(estilo, /prefers-reduced-motion/);
});
