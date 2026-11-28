import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

const { SIGILOS } = loadComponent('src/components/elemental/sigilos.ts');
const { ArcaneIcon, ElementIcon } = loadComponent('src/components/elemental/ArcaneIcon.tsx');
const ELEMENTOS = ['terra', 'fogo', 'agua', 'ar'];

test('ElementIcon (tone color) nao emite gradiente e usa a cor do elemento', () => {
  for (const element of ELEMENTOS) {
    const html = renderToStaticMarkup(React.createElement(ElementIcon, { element, size: 24 }));
    assert.doesNotMatch(html, /linearGradient|radialGradient/);
    assert.ok(html.includes(`color:var(--element-${element})`), element);
    assert.ok(html.includes(`d="${SIGILOS[element].traco}"`), element);
  }
});

test('tracos dos elementos usam so M L H V A Z e numeros', () => {
  for (const element of ELEMENTOS) {
    for (const campo of ['traco', 'nucleo', 'ornamento']) {
      assert.match(SIGILOS[element][campo], /^[MLHVAZmlhvaz0-9.,\s-]+$/, `${element}.${campo}`);
    }
  }
});

test('os quatro tracos sao distintos', () => {
  assert.equal(new Set(ELEMENTOS.map((e) => SIGILOS[e].traco)).size, 4);
});

test('semOrnamento suprime o ornamento', () => {
  for (const element of ELEMENTOS) {
    const com = renderToStaticMarkup(React.createElement(ArcaneIcon, { name: element, size: 24 }));
    const sem = renderToStaticMarkup(React.createElement(ArcaneIcon, { name: element, size: 24, semOrnamento: true }));
    assert.ok(com.includes(SIGILOS[element].ornamento));
    assert.ok(!sem.includes(SIGILOS[element].ornamento));
  }
});
