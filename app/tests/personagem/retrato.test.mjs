import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { build } from 'esbuild';

const { outputFiles } = await build({ stdin: { contents: `export { chaveDoRetrato, estadoDoRetrato, garanteRetrato, esperaRetrato } from './src/lib/personagem/retrato'; export { vidaDaFoto } from './src/lib/personagem/vida'; export { PESSOAS, detalhesDa, escolhasDa } from './src/lib/personagem3d/opcoes'; export { objetosNoMago } from './src/lib/altar/cerimonia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, alias: { '@': './src' }, external: ['*/personagem3d/foto'] });
const R = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const ler = (c) => readFileSync(new URL(`../../src/${c}`, import.meta.url), 'utf8');

test('cada escolha visível pede outra foto; o chapéu, que não existe em 3D, não', () => {
  const f = R.PESSOAS[0], mago = { ...R.escolhasDa(f, true), detalhes: R.detalhesDa(f) }, chave = R.chaveDoRetrato(mago);
  assert.equal(R.chaveDoRetrato({ ...mago, chapeu: false }), chave);
  assert.notEqual(R.chaveDoRetrato({ ...mago, elemento: 'terra' }), chave);
  for (const [k, v] of Object.entries(mago.detalhes)) assert.notEqual(R.chaveDoRetrato({ ...mago, detalhes: { ...mago.detalhes, [k]: typeof v === 'number' ? v + 1 : 'outro' } }), chave, k);
  assert.equal(R.chaveDoRetrato(R.escolhasDa(f, true)), null, 'quem criou pelas imagens segue com elas');
});

test('a figura da foto pisca onde os olhos dela estão, sem luzes dos trajes desenhados', () => {
  const v = R.vidaDaFoto({ olhos: [[415, 190], [449, 190]] }, { elemento: 'ar' });
  assert.deepEqual([v.olhos[0][0], v.pescoco, v.brilhos.length, v.chama], [415, 274, 0, null]);
});

test('o motor 3D só é baixado quando falta a foto', () => {
  assert.match(ler('lib/personagem/retrato.ts'), /await import\('@\/lib\/personagem3d\/foto'\)/);
  assert.match(ler('lib/personagem/retrato.ts'), /import type \{ Foto, Plano \}/);
  for (const tela of ['components/personagem/Mago.tsx', 'components/personagem/useRetrato.ts', 'components/sanctuary/Constelacao.tsx', 'components/espelho/EspelhoVivo.tsx', 'components/espelho/RetratoVivo.tsx', 'components/espelho/rosto-vivo.ts']) assert.doesNotMatch(ler(tela), /personagem3d/);
});

test('o anel da maga em 3D fica na mão dela', () => {
  const anel = [{ id: 'a', nome: 'Anel', tipo: 'anel' }];
  assert.equal(R.objetosNoMago(anel, 'feminino')[0].x, 222);
  assert.equal(R.objetosNoMago(anel, 'feminino', true)[0].x, 284);
  assert.equal(R.objetosNoMago(anel, 'masculino', true)[0].x, R.objetosNoMago(anel, 'masculino')[0].x);
});

test('sem 3D no aparelho, a espera acaba e valem as imagens prontas', async () => {
  const f = R.PESSOAS[1], mago = { ...R.escolhasDa(f, true), detalhes: R.detalhesDa(f) }, chave = R.chaveDoRetrato(mago);
  assert.equal(R.estadoDoRetrato(chave), 'fazendo');
  // aqui não há IndexedDB nem WebGL, como num aparelho sem nada disso
  R.garanteRetrato(mago);
  await new Promise((k) => setTimeout(k, 30));
  assert.equal(R.estadoDoRetrato(chave), null);
});

test('o Espelho pede a foto de perto, que é outra foto; sem 3D ele fica sabendo e usa o retrato pronto', async () => {
  const f = R.PESSOAS[0], mago = { ...R.escolhasDa(f, true), detalhes: R.detalhesDa(f) };
  assert.notEqual(R.chaveDoRetrato(mago, 'perto'), R.chaveDoRetrato(mago));
  assert.equal(await R.esperaRetrato(mago, 'perto'), null);
  assert.equal(await R.esperaRetrato(R.escolhasDa(f, true), 'perto'), null, 'quem criou pelas imagens não espera');
});

test('foto tirada com a placa caída não é guardada', () => {
  const foto = ler('lib/personagem3d/foto.ts'), confere = foto.indexOf('isContextLost()');
  assert.ok(confere > 0 && confere < foto.indexOf('Promise.all([arquivo(aberto)'), 'confere a placa antes de fazer o arquivo');
});
