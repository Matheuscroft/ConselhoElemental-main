import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, createMemoryRouter } from 'react-router-dom';
import { loadComponent } from './load-component.mjs';

const { RevealPanel } = loadComponent('src/components/motion/RevealPanel.tsx');
const { APP_ROUTES } = loadComponent('src/lib/app-routes.ts');
const { readAtlasFilters, updateAtlasFilters } = loadComponent('src/components/elemental/atlas-navigation.ts');
const render = (node, location = '/mapa') => renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [location] }, node));

test('disclosure preserves content and excludes closed controls from focus and assistive navigation', () => {
  for (const open of [false, true]) {
    const markup = render(React.createElement(RevealPanel, { id: 'existing-panel', open }, React.createElement('button', null, 'Ação existente')));
    assert.match(markup, /id="existing-panel"/);
    assert.match(markup, /Ação existente/);
    assert.equal(markup.includes('inert=""'), !open);
    assert.equal(markup.includes('aria-hidden="true"'), !open);
  }
});


test('atlas filters round trip accents and spaces, discard invalid categories and retain unrelated params', () => {
  const search = updateAtlasFilters('?origem=menu', { query: 'Saúde e rotina ', group: 'Tempo e ciclos' });
  assert.deepEqual(readAtlasFilters(search.toString()), { query: 'Saúde e rotina ', group: 'Tempo e ciclos' });
  assert.equal(search.get('origem'), 'menu');
  assert.equal(updateAtlasFilters(search.toString(), { query: '', group: null }).toString(), 'origem=menu');
  assert.deepEqual(readAtlasFilters('?categoria=https://example.com&busca=água'), { group: null, query: 'água' });
});
