import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Assuntos postos em páginas que já existiam (ADR-031, seção 55; Matheus, 26/12/2026): a escada, as cascas, os mudras, as pedras pela cor e as dimensões.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/escada'; export * from './src/lib/altar/mudras'; export * from './src/lib/chakras/pela-cor'; export { CHAKRAS } from './src/lib/chakras/chakras'; export { ARVORE, TEXTOS_DAS_CASCAS, TEXTOS_DA_DAATH } from './src/lib/altar/guias/cabala'; export { SEQUENCIAS } from './src/lib/altar/guias'; export { acervoPorId, fichaPorId, temaPorId } from './src/lib/altar/compendio';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, compendio = readFileSync('src/components/altar/Compendio.tsx', 'utf8');

test('a escada vai de Deus às pedras e diz que não é nota de ninguém', () => {
  assert.deepEqual(lib.DEGRAUS.map(item => item.id), ['deus', 'anjos', 'gente', 'bichos', 'plantas', 'pedras']);
  for (const item of lib.DEGRAUS) assert.ok(item.diziam && item.emVoce && /\?$/.test(item.observe), item.id);
  assert.match(lib.TEXTOS_DA_ESCADA.cuidado, /não é valer mais/); assert.match(lib.TEXTOS_DA_ESCADA.fora, /não são degraus/);
  assert.ok(lib.fichaPorId('hermetismo') && compendio.includes("ficha.id === 'hermetismo' && <EscadaDasCoisas"));
});

test('a Daath tem um canto só dela e não entra na conta nem na lista das dez', () => {
  const esferas = lib.SEQUENCIAS['cabala-hermetica'].cenas, t = lib.TEXTOS_DA_DAATH; assert.equal(esferas.length, 10); assert.ok(!esferas.some(item => /da[’']?ath?/i.test(item.id + item.nome))); assert.ok(!lib.ARVORE.daath);
  assert.match(JSON.stringify(t.linhas), /dez, e não onze/); assert.match(t.deOnde, /leitura do app/);
  for (const { id, frases, gesto } of t.assuntos) { assert.equal(frases.length, t.degraus.length, id); assert.ok(gesto.length <= 80 && !/daath|árvore|sefir|cabala/i.test(gesto), id); }
  const arvore = readFileSync('src/components/altar/ArvoreDaVida.tsx', 'utf8'), pagina = readFileSync('src/components/altar/Compendio.tsx', 'utf8');
  assert.match(arvore, /fora da conta das dez/); assert.match(pagina, /'cabala-hermetica' && <CantoDaDaath/);
});

test('as cascas usam as dez esferas, levam às Sombras e não trazem nome de demônio nem rito', () => {
  const esferas = lib.SEQUENCIAS['cabala-hermetica'].cenas; assert.equal(esferas.length, 10); for (const item of esferas) assert.ok(item.sobra && lib.ARVORE[item.id], item.id);
  const textos = JSON.stringify(lib.TEXTOS_DAS_CASCAS), tela = readFileSync('src/components/altar/AsCascas.tsx', 'utf8');
  assert.match(textos, /não traz nomes, chamados nem rito/); assert.match(textos, /leitura do app/); assert.match(tela, /\/altar\?aba=diario/);
  assert.doesNotMatch(textos + tela, /Thaumiel|Samael|Lilith|Gamaliel|invoc|evoc/i);
});

test('cada mudra tem gesto e desenho, e nenhum é dado a um chakra', () => {
  assert.equal(lib.MUDRAS.length, 8); assert.equal(new Set(lib.MUDRAS.map(item => item.id)).size, 8);
  for (const { id, como, sentido, forma } of lib.MUDRAS) { assert.ok(como.length > 30 && sentido, id); assert.ok('toca' in forma || 'dobra' in forma || 'duas' in forma, id); }
  assert.match(lib.TEXTOS_DOS_MUDRAS.chakras, /não fazem essa ligação/); assert.match(lib.TEXTOS_DOS_MUDRAS.cuidado, /não trata doença/);
});

test('as pedras de cada chakra existem no Compêndio, com desenho, e o aviso vai junto', () => {
  assert.deepEqual(Object.keys(lib.PELA_COR), lib.CHAKRAS.map(item => item.id));
  const pedras = new Map(lib.acervoPorId('pedras').itens.map(item => [item.id, item.nome]));
  for (const [chakra, { pedras: suas, comidas }] of Object.entries(lib.PELA_COR)) { assert.ok(suas.length && comidas, chakra); for (const { id, nome } of suas) { assert.equal(pedras.get(id), nome); assert.ok(existsSync(`public/compendio/pedras/${id}.webp`), id); } }
  assert.match(lib.AVISO_DA_COR, /Não há prova/);
});

test('os números começam no 1, e "5D" aparece como crença, separado da matemática', () => {
  assert.deepEqual(lib.temaPorId('numeros').itens.slice(0, 3).map(item => item.nome), ['1', '2', '3']);
  const tema = lib.temaPorId('dimensoes'), por = Object.fromEntries(tema.itens.map(item => [item.nome, item.texto]));
  assert.match(por['5D como consciência'], /É crença/); assert.match(por['Consciência crística'], /não é doutrina das igrejas/); assert.match(tema.aviso, /Ninguém mede/);
  for (const item of tema.itens) assert.ok(item.fontes.length, item.nome);
});
