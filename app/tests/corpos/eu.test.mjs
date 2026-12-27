import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// "Eu por inteiro" (ADR-032; Matheus, 26/12/2026): cinco vozes, o exercício de agora, a roda, os desencontros e de onde vêm.
const out = await build({ stdin: { contents: `export * from './src/lib/corpos/eu'; export { CORPOS } from './src/lib/corpos/corpos'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/corpos/EuPorInteiro.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8'), T = lib.TEXTOS_DO_EU;
const abre = ({ para }) => assert.ok(rotas.includes(`path="${para}"`), para);

test('cada corpo do app tem uma voz, no elemento dele, e "eu sou" é o éter, sem luz para medir', () => {
  assert.deepEqual(lib.VOZES.map(voz => voz.id), ['penso', 'sinto', 'quero', 'faco', 'sou']);
  for (const corpo of lib.CORPOS) assert.equal(lib.VOZES.find(voz => voz.corpo === corpo.id)?.elemento, corpo.elemento, corpo.id);
  const sou = lib.vozPorId('sou'); assert.equal(sou.corpo, undefined); assert.equal(sou.elemento, undefined);
  for (const voz of lib.VOZES) { assert.match(voz.observe, /\?$/); abre(voz.atalho); }
  assert.equal(lib.vozPorId('outra'), undefined); assert.equal(lib.vozPorId(null), undefined);
});

test('o exercício passa pelas quatro e percebe quando o sentimento é uma ideia', () => {
  assert.deepEqual(lib.PASSOS_DO_AGORA.map(passo => passo.voz), ['penso', 'sinto', 'quero', 'faco']);
  for (const ideia of ['que ninguém gosta de mim', 'Sinto que vai dar errado', 'como se fosse cair']) assert.ok(lib.pareceIdeia(ideia), ideia);
  for (const nome of ['tristeza', 'raiva', 'querendo colo', 'quente', '', ...lib.SENTIMENTOS]) assert.ok(!lib.pareceIdeia(nome), nome);
});

test('a roda tem quatro pontos, e cada história muda em qualquer um deles', () => {
  const pontos = lib.PONTOS.map(ponto => ponto.id); assert.deepEqual(pontos, ['pensar', 'sentir', 'agir', 'habito']);
  for (const historia of lib.HISTORIAS) for (const ponto of pontos) { assert.ok(historia.gira[ponto], `${historia.id} ${ponto}`); const [faz, eDai] = historia.muda[ponto]; assert.ok(faz && eDai && faz !== historia.gira[ponto], `${historia.id} ${ponto}`); }
});

test('o plano só existe com os dois lados e cabe num encargo', () => {
  assert.equal(lib.montarPlano('eu acabar o café.', ' leio uma página '), 'Se eu acabar o café, então leio uma página');
  assert.equal(lib.montarPlano('', 'leio'), ''); assert.equal(lib.montarPlano('acordar', ' . '), '');
  assert.ok(lib.montarPlano('a'.repeat(lib.LIMITE_DO_PLANO), 'b'.repeat(lib.LIMITE_DO_PLANO)).length <= lib.LIMITES.nome);
  for (const item of lib.DESENCONTROS) { assert.equal(item.gestos.length, 3); for (const gesto of item.gestos) assert.ok(gesto.length <= lib.LIMITES.nome); for (const voz of item.entre) assert.ok(lib.vozPorId(voz), item.id); if (item.atalho) abre(item.atalho); }
});

test('os endereços não se confundem, e toda origem diz o que é diferente', () => {
  const ids = [...lib.VOZES, ...lib.HISTORIAS, ...lib.DESENCONTROS].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(lib.ORIGENS.map(item => item.id)).size, lib.ORIGENS.length);
  for (const item of lib.ORIGENS) assert.ok(item.conta && item.parecido && item.diferente && item.quando, item.id);
  assert.equal(new Set(T.fontes.map(fonte => fonte.url)).size, T.fontes.length);
});

test('não guarda, não paga e diz o limite', () => {
  assert.match(T.naoGuarda, /guardado/); assert.doesNotMatch(tela, /localStorage|registrar|addTask|setState\(/);
  assert.match(T.deOnde, /escolha do app/); assert.match(T.deOnde, /Não é teste, nota nem diagnóstico/); assert.match(T.aviso, /188/); assert.match(T.frase.join(' '), /1977/);
});
