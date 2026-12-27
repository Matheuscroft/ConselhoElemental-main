import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// "Guarani" (ADR-031, seção 71; Matheus, 27/12/2026): contada por autores guaranis, com o que é reservado de fora.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/guarani'; export { LIMITES } from './src/lib/altar/tipos'; export { fichaPorId } from './src/lib/altar/compendio'; export { PORTAS, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, T = lib.TEXTOS_GUARANIS, tela = readFileSync('src/components/altar/PaginaGuarani.tsx', 'utf8'), estilo = readFileSync('src/components/altar/guarani.css', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const tudo = JSON.stringify([lib.NOITE, lib.MORADAS, lib.PESSOA, lib.O_NOME_CHEGA, lib.NOMES, lib.ANO, lib.MILHOS, lib.HISTORIAS, lib.MADEIRA, lib.TEKOA, lib.POVOS, lib.USAR_A_PESSOA, lib.USAR_O_ANO, lib.USAR_A_MADEIRA, T]);

test('a noite se acende em seis passos, na ordem em que os Moreira e Popygua contam', () => {
  assert.deepEqual(lib.NOITE.map(passo => passo.id), ['escuro', 'luz', 'primeiro-passaro', 'guardia', 'ipe', 'terra']);
  assert.match(T.noiteQuem, /Alcindo Wherá Tupã.*Rosa Poty Djá.*Timóteo Verá Tupã Popygua/s); assert.match(T.noiteQuem, /Cada aldeia conta do seu jeito/);
});

test('as moradas ficam no céu como Sandra Benites as põe: o nascente à direita, Jakaira no meio e Tupã no poente', () => {
  const x = id => lib.morada(id).x; assert.equal(lib.MORADAS.length, 4); assert.ok(x('tupa') < x('jakaira') && x('jakaira') < x('karai') && x('karai') < x('nhamandu'));
  for (const item of [...lib.MORADAS, ...lib.PESSOA]) assert.ok(item.x > 5 && item.x < 95 && item.y > 5 && item.y < 95, item.id);
  assert.match(lib.parteDaPessoa('nhee').texto, /Sandra Benites, que é guarani, diz que isso é um engano/); assert.match(T.nomesNota, /não se escolhe numa lista/);
});

test('cada mês cai num passo do ano só, e a roda separa o tempo novo do velho', () => {
  assert.deepEqual(lib.ANO.flatMap(passo => passo.meses).sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i));
  for (let mes = 0; mes < 12; mes++) assert.equal(lib.passoDoMes(mes).tempo, mes >= 2 && mes <= 6 ? 'velho' : 'novo');
  for (const passo of lib.ANO) assert.ok(Math.abs(passo.mes - (passo.meses[0] + passo.meses.at(-1)) / 2) < .01, passo.id);
  assert.deepEqual(lib.MILHOS.map(item => item.meses), [3, 4, 5]); assert.ok(lib.MILHOS[0].altura < lib.MILHOS[1].altura && lib.MILHOS[1].altura < lib.MILHOS[2].altura);
});

test('toda história diz quem conta, e o que é reservado fica de fora', () => {
  for (const item of lib.HISTORIAS) assert.match(item.quem, /Barbosa|Souza|Oliveira/, item.id);
  assert.match(T.reserva, /não estão aqui/); assert.match(T.reserva, /isso não é nosso para ensinar/); assert.match(T.deOnde, /Falta a leitura de alguém guarani/); assert.match(T.vivos, /só visite uma aldeia quando for convidado/);
  assert.doesNotMatch(tudo, /—|ayahuasca|rapé\b|tenda do suor|animal de poder|\bíndios?\b|petyngua|fumo\b/);
  assert.equal(new Set(T.fontes.map(fonte => fonte.url)).size, T.fontes.length); for (const povo of lib.POVOS) assert.ok(T.fontes.some(fonte => fonte.url === povo.fonte), povo.id);
});

test('cada endereço leva a um lugar só, os desenhos existem, e nada se guarda nem paga', () => {
  const ids = [...lib.NOITE, ...lib.MORADAS, ...lib.PESSOA, ...lib.ANO, ...lib.HISTORIAS, ...lib.POVOS].map(item => item.id).concat('madeira', 'tekoa'); assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.ok(lib.lugarGuarani(id), id);
  assert.equal(lib.lugarGuarani(''), undefined); assert.ok(altar.includes("params.get('guarani')")); assert.ok(lib.fichaPorId('guarani')); assert.ok(lib.PORTAS.find(porta => porta.id === 'indigena').paginas.includes('guarani'));
  const desenhos = [...lib.NOITE.map(item => `noite-${item.id}`), 'moradas', 'pessoa', 'madeira', ...lib.HISTORIAS.map(item => item.id), 'tekoa-chao', ...lib.TEKOA.map(item => `tekoa-${item.id}`)];
  for (const id of desenhos) { const desenho = `public/compendio/guarani/cenas/${id}.webp`; assert.ok(existsSync(desenho) && statSync(desenho).size < 75_000, desenho); }
  for (const { id } of lib.TEKOA) assert.ok(tela.includes(`'${id}'`), id); assert.ok(existsSync('public/compendio/capas/guarani.webp'));
  for (const item of [...lib.MORADAS, ...lib.HISTORIAS, lib.USAR_A_PESSOA, lib.USAR_O_ANO, lib.USAR_A_MADEIRA]) { assert.equal(item.gestos.length, 3, item.nome); for (const gesto of item.gestos) assert.ok(gesto.length <= lib.LIMITES.nome, gesto); }
  assert.doesNotMatch(tela, /localStorage|addTask|registrar|usePrana/); assert.match(estilo, /prefers-reduced-motion/);
});
