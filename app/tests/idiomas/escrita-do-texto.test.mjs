import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): só o que está na escrita do idioma leva o `lang` dele.
const out = await build({ entryPoints: ['src/lib/idiomas/escrita-do-texto.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { trechosPorEscrita } = mod.exports;

const noIdioma = (texto, codigo) => trechosPorEscrita(texto, codigo).filter(item => item.lingua).map(item => item.texto);

test('alternativa em português não leva o idioma estudado', () => {
  for (const codigo of ['ja', 'ko', 'zh']) assert.deepEqual(noIdioma('matar dois coelhos com uma cajadada', codigo), [], codigo);
  assert.deepEqual(noIdioma('App', 'zh'), []);
});

test('no texto misturado, só os pedaços na escrita própria levam o idioma, e nada se perde', () => {
  const texto = '저는 집___ 공부해요. (Estudo em casa.)';
  assert.deepEqual(noIdioma(texto, 'ko'), ['저는 집___ 공부해요.']);
  assert.equal(trechosPorEscrita(texto, 'ko').map(item => item.texto).join(''), texto);
  assert.deepEqual(noIdioma('Como se lê ‘값’ sozinha?', 'ko'), ['값']);
  assert.ok(noIdioma('汉字“水”是什么意思？', 'zh').join('').includes('水'));
  assert.equal(noIdioma('「コーヒー」はどんな意味?', 'ja').length, 1);
});

test('nos idiomas de alfabeto latino o texto vai inteiro', () => {
  assert.deepEqual(trechosPorEscrita('Je vais ___ Paris.', 'fr'), [{ texto: 'Je vais ___ Paris.', lingua: 'fr' }]);
});
