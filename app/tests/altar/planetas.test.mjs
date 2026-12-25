import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// Planetas (ADR-031, seção 21): os sete quadrados de Agrippa somam o que devem somar, e uma palavra vira um traço que o app sabe guardar.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/planetas'; export { fichaPorId } from './src/lib/altar/compendio'; export { PLANETAS_DOS_DIAS } from './src/lib/altar/momento'; export { LIMITES_DO_SIGILO } from './src/lib/altar/camada';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { HISTORIA_DOS_QUADRADOS, LIMITES_DO_SIGILO, LIMITE_DA_PALAVRA, PLANETAS_DE_AGRIPPA, PLANETAS_DOS_DIAS, caminhoDosNumeros, desenhoDoPlaneta, fichaPorId, lugarDoNumero, numerosDaPalavra, planetaDeAgrippa, sigiloDaPalavra, somaDaLinha, tracarPalavra } = mod.exports;

test('os sete quadrados são mágicos: toda linha, coluna e diagonal dá a mesma soma', () => {
  assert.deepEqual(PLANETAS_DE_AGRIPPA.map(item => item.quadrado.length), [3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(PLANETAS_DE_AGRIPPA.map(item => somaDaLinha(item.quadrado.length)), [15, 34, 65, 111, 175, 260, 369]);
  for (const { nome, quadrado } of PLANETAS_DE_AGRIPPA) {
    const n = quadrado.length, conta = numeros => numeros.reduce((soma, numero) => soma + numero, 0), certa = somaDaLinha(n);
    assert.deepEqual(quadrado.flat().sort((a, b) => a - b), Array.from({ length: n * n }, (_, i) => i + 1), nome);
    for (let i = 0; i < n; i++) { assert.equal(conta(quadrado[i]), certa, `${nome}, linha ${i + 1}`); assert.equal(conta(quadrado.map(linha => linha[i])), certa, `${nome}, coluna ${i + 1}`); }
    assert.equal(conta(quadrado.map((linha, i) => linha[i])), certa, nome); assert.equal(conta(quadrado.map((linha, i) => linha[n - 1 - i])), certa, nome);
  }
});

test('o dia de cada planeta é o mesmo do resto do Altar', () => {
  const dias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  for (const [i, { id, nome }] of PLANETAS_DOS_DIAS.entries()) { assert.equal(planetaDeAgrippa(id).dia, dias[i]); assert.equal(planetaDeAgrippa(id).nome, nome); }
});

test('uma palavra vira um traço dentro do quadro', () => {
  assert.deepEqual(numerosDaPalavra('Ação', 9), [1, 3, 1, 15]); assert.deepEqual(numerosDaPalavra('jz', 3), [1, 8]); assert.deepEqual(numerosDaPalavra('AAA', 5), [1]);
  assert.deepEqual(lugarDoNumero(planetaDeAgrippa('saturno').quadrado, 5), [500, 500]);
  for (const vazia of ['', '  ', 'a', 'aa', '123', 'א']) assert.deepEqual(tracarPalavra(vazia, planetaDeAgrippa('sol').quadrado), [], vazia);
  for (const { quadrado } of PLANETAS_DE_AGRIPPA) for (const palavra of ['ab', 'coragem', 'zebra', 'abcdefghijklmnopqrstuvwxyz']) for (const fazer of [tracarPalavra, sigiloDaPalavra]) {
    const tracos = fazer(palavra, quadrado), numeros = tracos.flat();
    assert.equal(tracos.length, 3); assert.ok(numeros.every(numero => Number.isInteger(numero) && numero >= 0 && numero <= 1000), `${palavra} em ${quadrado.length}`); assert.ok(numeros.length < LIMITES_DO_SIGILO.numeros);
  }
  assert.equal(numerosDaPalavra('abcdefghijklmnopqrstuvwxyz', 9).length, LIMITE_DA_PALAVRA); assert.equal(caminhoDosNumeros(planetaDeAgrippa('lua').quadrado).length, 162);
});

test('catorze selos, leves, e não sobra arquivo', () => {
  const selos = PLANETAS_DE_AGRIPPA.flatMap(({ id }) => [desenhoDoPlaneta(id), desenhoDoPlaneta(id, true)]);
  for (const selo of selos) assert.ok(readFileSync(`public${selo}`).length < 20_000, selo);
  assert.deepEqual(readdirSync('public/compendio/planetas').sort(), selos.map(selo => selo.split('/').pop()).sort());
});

test('conta a história, não ensina a chamar espírito e as ligações existem', () => {
  assert.doesNotMatch([...PLANETAS_DE_AGRIPPA.map(item => item.promessa), ...HISTORIA_DOS_QUADRADOS.map(item => item.texto)].join(' '), /evoque|invoque|conjur|sacrif/i);
  for (const id of ['magia-planetaria', 'picatrix-e-magia-astral', 'sigilos', 'golden-dawn']) assert.ok(fichaPorId(id).ligacoes.some(item => item.para === '/altar?compendio=planetas'), id);
});
