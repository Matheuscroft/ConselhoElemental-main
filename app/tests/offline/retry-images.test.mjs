import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Uma imagem do app que falha é pedida de novo (Matheus, 25/12/2026: a estrela da Magia do Caos ficou quebrada).
const out = await build({ stdin: { contents: `export * from './src/lib/offline/retry-images';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { retryImages, ESPERAS_MS } = mod.exports;

function tela() {
  const doc = new Map(), janela = new Map(), fila = [];
  const surface = { navigator: { onLine: true }, setTimeout: (fn, ms) => fila.push({ fn, ms }), addEventListener: (tipo, fn) => janela.set(tipo, fn), document: { visibilityState: 'visible', addEventListener: (tipo, fn, captura) => doc.set(tipo, { fn, captura }) } };
  const imagem = (src, tagName = 'IMG') => { const img = { tagName, src, pedidos: 0, isConnected: true, naturalWidth: 0, getAttribute: () => img.src, setAttribute: (_, valor) => { img.src = valor; img.pedidos++; } }; return img; };
  retryImages(surface);
  return { surface, fila, doc, imagem, falha: img => doc.get('error').fn({ target: img }), abre: img => { img.naturalWidth = 960; doc.get('load').fn({ target: img }); }, passa: () => fila.shift().fn(), volta: tipo => (janela.get(tipo) ?? doc.get(tipo).fn)() };
}

test('a imagem que falhou é pedida de novo, no mesmo endereço, e para quando abre', () => {
  const t = tela(), img = t.imagem('/compendio/caos/cenas/estrela.webp');
  assert.equal(t.doc.get('error').captura, true); assert.equal(t.doc.get('load').captura, true);
  t.falha(img); assert.equal(t.fila[0].ms, ESPERAS_MS[0]); t.passa(); assert.equal(img.pedidos, 1); assert.equal(img.src, '/compendio/caos/cenas/estrela.webp');
  t.abre(img); t.volta('online'); assert.equal(img.pedidos, 1); assert.equal(t.fila.length, 0);
});

test('desiste depois das três esperas, e tenta outra vez quando a conexão ou o app voltam', () => {
  const t = tela(), img = t.imagem('/a.webp');
  t.falha(img); for (const [i] of ESPERAS_MS.entries()) { assert.equal(t.fila[0].ms, ESPERAS_MS[i]); t.passa(); t.falha(img); }
  assert.equal(img.pedidos, 3); assert.equal(t.fila.length, 0);
  t.volta('online'); assert.equal(img.pedidos, 4); t.falha(img); assert.equal(t.fila.length, 1);
  t.volta('visibilitychange'); assert.equal(img.pedidos, 5);
});

test('sem conexão ela espera a volta, sem pedir à toa', () => {
  const t = tela(), img = t.imagem('/a.webp'); t.surface.navigator.onLine = false;
  t.falha(img); t.passa(); assert.equal(img.pedidos, 0);
  t.surface.navigator.onLine = true; t.volta('online'); assert.equal(img.pedidos, 1);
});

test('não mexe no que saiu da tela, trocou de imagem, veio de fora ou não é imagem', () => {
  const t = tela(), saiu = t.imagem('/a.webp'), trocou = t.imagem('/b.webp');
  t.falha(saiu); saiu.isConnected = false; t.passa(); t.falha(trocou); trocou.src = '/c.webp'; t.passa(); t.volta('online'); assert.equal(saiu.pedidos + trocou.pedidos, 0);
  for (const img of [t.imagem('https://capas.test/x.jpg'), t.imagem('//capas.test/x.jpg'), t.imagem('blob:x'), t.imagem('data:image/png,x'), t.imagem(''), t.imagem('/x.js', 'SCRIPT')]) t.falha(img);
  t.falha(t.surface); assert.equal(t.fila.length, 0);
});

test('o app liga isso ao montar, e a abertura continua sem ele', () => { assert.match(readFileSync('src/App.tsx', 'utf8'), /^retryImages\(\);/m); assert.doesNotMatch(readFileSync('src/main.tsx', 'utf8'), /retryImages/); });
