import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const carregar = (arquivo, extra = {}) => {
  const saida = ts.transpileModule(readFileSync(resolve(root, arquivo), 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const modulo = { exports: {} };
  new Function('require', 'module', 'exports', saida)((id) => extra[id] ?? (() => { throw new Error(`unexpected import ${id}`); })(), modulo, modulo.exports);
  return modulo.exports;
};
const areasFile = carregar('src/constants/areas-with-subareas.ts');
const foco = carregar('src/lib/sanctuary/foco-inicial.ts', { '@/constants/areas-with-subareas': areasFile });

test('the opening offers the thirty-eight top-level areas, grouped by the four elements (Técnica in Terra since 19/12/2026, Lazer in Água since 22/12/2026, Fonte in Água, Vontade, Respiração and Natureza since 23/12/2026)', () => {
  const por = Object.fromEntries(foco.ORDEM_DO_FOCO.map((e) => [e, foco.areasDoElemento(e).length]));
  assert.deepEqual(por, { terra: 13, fogo: 9, agua: 8, ar: 8 });
  assert.deepEqual([...foco.ORDEM_DO_FOCO], ['terra', 'fogo', 'agua', 'ar']);
});

test('the opening only presents the areas: nothing is chosen or counted (every area belongs to everyone)', () => {
  assert.equal(foco.sanearAreas, undefined);
  assert.equal(foco.contagemPorElemento, undefined);
  const tela = readFileSync(resolve(root, 'src/components/entry/FocoInicial.tsx'), 'utf8');
  assert.ok(!tela.includes('aria-pressed'), 'no area can be toggled');
  assert.ok(tela.includes('todas já são suas'));
});

test('the opening stays light: the focus step reads the areas file, never the constants barrel or the store', () => {
  const fonte = `${readFileSync(resolve(root, 'src/lib/sanctuary/foco-inicial.ts'), 'utf8')}\n${readFileSync(resolve(root, 'src/components/entry/FocoInicial.tsx'), 'utf8')}`;
  for (const proibido of ["from '@/constants'", '@/stores/', '@/lib/backup']) assert.ok(!fonte.includes(proibido), proibido);
  assert.ok(!fonte.includes('.webp'), 'no heavy sphere images before the account exists');
});
