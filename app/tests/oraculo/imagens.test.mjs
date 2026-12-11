import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A arte das cartas (ADR-014): uma imagem por carta em cada tamanho, com o ID como nome, e a origem declarada ao lado.
const out = await build({ stdin: { contents: `export { CARTAS } from './src/lib/oraculo/cartas'; export * from './src/components/oraculo/imagem';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { CARTAS, imagemDaCarta } = mod.exports;

test('as 78 cartas têm imagem WebP nos dois tamanhos, sem sobra, e leves para o celular', () => {
  for (const [pasta, grande, teto] of [['p', false, 40], ['g', true, 180]]) {
    const esperadas = CARTAS.map(carta => `${carta.id}.webp`).sort();
    assert.deepEqual(readdirSync(`public/oraculo/${pasta}`).sort(), esperadas);
    for (const carta of CARTAS) {
      const caminho = `public${imagemDaCarta(carta.id, grande)}`, bytes = readFileSync(caminho);
      assert.equal(bytes.toString('latin1', 8, 12), 'WEBP', caminho);
      assert.ok(statSync(caminho).size <= teto * 1024, `${caminho} passa de ${teto} KB`);
    }
  }
});

test('a pasta diz de onde vieram as imagens e com que licença', () => {
  const origem = readFileSync('public/oraculo/ORIGEM-E-LICENCA.txt', 'utf8');
  for (const termo of ['Pamela Colman Smith', 'Saskia Jansen', 'commons.wikimedia.org', 'PD-old-70-expired']) assert.ok(origem.includes(termo), termo);
  const tela = readFileSync('src/components/oraculo/SobreAsCartas.tsx', 'utf8');
  for (const termo of ['Pamela Colman Smith', 'Saskia Jansen', 'commons.wikimedia.org']) assert.ok(tela.includes(termo), termo);
});
