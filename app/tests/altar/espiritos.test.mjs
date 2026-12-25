import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// Espíritos e selos (ADR-031, seção 21): os 72 da Ars Goetia, na ordem do livro, com selo e anjo. Só história: nada de como evocar.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/espiritos'; export { LIGACOES, temaPorId } from './src/lib/altar/compendio';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { ESPIRITOS, HISTORIA_DOS_ESPIRITOS, LIGACOES, buscarEspiritos, desenhoDaGravura, desenhoDoSelo, espiritoPorId, nomeDosPostos, temaPorId } = mod.exports;

test('são 72, sem repetir nome nem anjo, na conta de postos do livro', () => {
  assert.equal(ESPIRITOS.length, 72); assert.equal(new Set(ESPIRITOS.map(item => item.id)).size, 72); assert.equal(new Set(ESPIRITOS.map(item => item.anjo)).size, 72);
  const conta = {}; for (const item of ESPIRITOS) for (const posto of item.postos) conta[posto] = (conta[posto] ?? 0) + 1;
  // A lista do livro dá 10 condes; Murmur é o décimo primeiro, porque o texto dele diz "duque e conde".
  assert.deepEqual(conta, { rei: 9, duque: 23, principe: 7, marques: 15, presidente: 14, conde: 11, cavaleiro: 1 });
  assert.deepEqual([1, 29, 32, 72].map(n => ESPIRITOS[n - 1].nome), ['Bael', 'Astaroth', 'Asmoday', 'Andromalius']);
  assert.equal(nomeDosPostos(espiritoPorId('vine')), 'Rei e conde');
});

test('cada um tem os seus selos e gravuras, leves, e não sobra arquivo', () => {
  const selos = ESPIRITOS.flatMap(item => item.selos), gravuras = ESPIRITOS.flatMap(item => item.gravuras);
  assert.equal(selos.length, 80);
  for (const selo of selos) assert.ok(readFileSync(`public${desenhoDoSelo(selo)}`).length < 60_000, selo);
  for (const gravura of gravuras) assert.ok(readFileSync(`public${desenhoDaGravura(gravura)}`).length < 110_000, gravura);
  assert.deepEqual(readdirSync('public/compendio/selos').sort(), selos.map(id => `${id}.webp`).sort());
  assert.deepEqual(readdirSync('public/compendio/gravuras').sort(), gravuras.map(id => `${id}.webp`).sort());
});

test('a página conta a história e não ensina a chamar ninguém', () => {
  const textos = [...ESPIRITOS.flatMap(item => [item.forma, item.atribui, item.antes ?? '']), ...HISTORIA_DOS_ESPIRITOS.map(item => item.texto)].join(' ');
  assert.doesNotMatch(textos, /evoque|invoque|conjur|sacrif|oferenda|lamen|triângulo|trace o|use o selo/i);
  // A tela é só leitura: nada de guardar o selo, criar ritual ou pontuar.
  assert.doesNotMatch(readFileSync('src/components/altar/Espiritos.tsx', 'utf8'), /useAppStore|guardarSigilo|FolhaDoRitual/);
});

test('a busca acha pelo nome antigo, pelo anjo, pelo posto e pelo que o livro conta', () => {
  const ids = (...busca) => buscarEspiritos(...busca).map(item => item.id);
  assert.equal(ids('').length, 72); assert.deepEqual(ids('flauros'), ['haures']); assert.deepEqual(ids('Vehuiah'), ['bael']);
  assert.deepEqual(ids('', 'cavaleiro'), ['furcas']); assert.ok(ids('musica').includes('amdusias')); assert.deepEqual(ids('corvo', 'principe'), ['stolas']);
  assert.deepEqual(ids('musica', null, true), []); assert.equal(ids('vine')[0], 'vine');
});

test('a Goétia, a magia salomônica e o tema dos anjos levam até a página', () => {
  for (const ligacoes of [LIGACOES.goetia, LIGACOES['magia-salomonica'], temaPorId('anjos').ligacoes]) assert.ok(ligacoes.some(item => item.para === '/altar?compendio=espiritos'));
});
