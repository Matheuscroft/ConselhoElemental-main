import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = resolve(root, 'src');

const walk = (dir) => readdirSync(dir).flatMap((entry) => {
  const path = join(dir, entry);
  return statSync(path).isDirectory() ? walk(path) : /\.(css|tsx?)$/.test(path) ? [path] : [];
});

// Always forward slashes: on Windows `relative` returns backslashes, and the cover exception below would not match.
const todos = walk(src).map((path) => [relative(root, path).replaceAll('\\', '/'), readFileSync(path, 'utf8')]);
const folhas = todos.filter(([arquivo]) => arquivo.endsWith('.css'));
// Tailwind's `backdrop-blur-*` classes live in .tsx and are the same cost as a
// declared backdrop-filter, but a guard that only read .css could not see them.
const classesBlur = /\bbackdrop-blur(?:-[a-z0-9]+)?\b/g;
const semPrefixo = /(?<!-)(?<!webkit-)\bbackdrop-filter:/g;
const comPrefixo = /-webkit-backdrop-filter:/g;

test('every blur carries its prefixed twin, or it does nothing on an iPhone', () => {
  // Safari 17 and earlier only blur behind -webkit-backdrop-filter. The app
  // had seven blurs and two prefixes: five panes were flat on an iPhone and
  // nobody could see it from a desktop browser.
  const desemparelhados = folhas
    .map(([arquivo, css]) => [arquivo, (css.match(semPrefixo) ?? []).length, (css.match(comPrefixo) ?? []).length])
    .filter(([, sem, pre]) => sem !== pre)
    .map(([arquivo, sem, pre]) => `${arquivo}: ${sem} sem prefixo, ${pre} com`);

  assert.deepEqual(desemparelhados, [], 'declare -webkit-backdrop-filter beside every backdrop-filter');
});

/**
 * No glass (Fábio, 28/11/2026). The app no longer blurs anything behind a
 * surface: whatever floats over scrolling content is a solid surface
 * (`.ds-glass`/`.ds-glass-float` are kept as names, but are opaque recipes).
 * The ceiling is zero and must stay zero: no new backdrop-filter, no
 * `backdrop-blur-*` class.
 *
 * One exception (Fábio, 13/12/2026): the tab cover asks for Liquid Glass. Its lenses
 * float over the cover's own still art, never over scrolling lists. Nowhere else.
 */
const COM_VIDRO = 'components/ui/capa-de-aba.css';
const TETO_VIDRO = 0;

test('the app has no glass: no backdrop-filter anywhere', () => {
  const total = todos.filter(([arquivo]) => !arquivo.endsWith(COM_VIDRO)).reduce((soma, [arquivo, texto]) => soma
    + (arquivo.endsWith('.css') ? (texto.match(semPrefixo) ?? []).length : (texto.match(classesBlur) ?? []).length), 0);
  assert.ok(
    total <= TETO_VIDRO,
    `found ${total} blurred surface(s); the ceiling is ${TETO_VIDRO}. Use a solid surface (.ds-pane / .ds-glass-float) instead of backdrop-filter.`,
  );
});

test('no script animates or sets a backdrop filter either', () => {
  const achados = todos
    .filter(([arquivo]) => /\.tsx?$/.test(arquivo))
    .filter(([, texto]) => /backdropFilter|WebkitBackdropFilter/.test(texto))
    .map(([arquivo]) => arquivo);
  assert.deepEqual(achados, [], 'backdropFilter is glass by another name');
});

test('the surface recipes exist and carry their own prefix', () => {
  const fundacao = folhas.find(([arquivo]) => arquivo.endsWith('elemental-fundacao.css'))[1];
  for (const receita of ['.ds-glass', '.ds-glass-float', '.ds-pane']) {
    assert.ok(fundacao.includes(receita), `${receita} must be part of the foundation`);
  }
  // The cheap recipe must stay cheap: the whole point of .ds-pane is that it
  // is the look without the blur.
  const pane = fundacao.slice(fundacao.indexOf('.ds-pane'));
  assert.equal(/backdrop-filter/.test(pane.slice(0, pane.indexOf('}'))), false,
    '.ds-pane must never blur, or it stops being the cheap one');
});
