import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { loadComponent } from './load-component.mjs';
const { focusDomainSection } = loadComponent('src/components/domains/navigation.ts');
const { DomainAreaNavigator } = loadComponent('src/components/domains/DomainNavigation.tsx');

const areas = [{ id: 'a', name: 'Primeira', elementId: 'terra' }, { id: 'b', name: 'Segunda', elementId: 'terra' }, { id: 'c', name: 'Outra', elementId: 'ar' }];
test('area switch includes all areas while previous and next stay in the current element', () => {
  for (const current of areas) {
    const tree = DomainAreaNavigator({ areas, current, returnSearch: 'q=estudo', onSelect: () => {} });
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, tree));
    const seletor = tree.props.children[1];
    assert.equal(seletor.props.opcoes.length, 3);
    assert.equal(seletor.props.value, current.id);
    assert.ok(seletor.props.opcoes.some(opcao => opcao.valor === current.id));
    if (current.id === 'a') { assert.match(html, /href="\/pilares\/terra\/b"/); assert.doesNotMatch(html, /href="\/pilares\/ar\/c"/); }
    if (current.id === 'c') assert.doesNotMatch(html, /href=/);
  }
  const selected = [];
  const tree = DomainAreaNavigator({ areas, current: areas[0], returnSearch: '', onSelect: id => selected.push(id) });
  tree.props.children[1].props.onChange('c');
  assert.deepEqual(selected, ['c']);
});

test('section shortcuts transfer focus and respect reduced motion; absent targets are harmless', () => {
  const priorDocument = globalThis.document, priorWindow = globalThis.window;
  const calls = [];
  try {
    globalThis.document = { getElementById: id => id === 'missing' ? null : { focus: options => calls.push(['focus', options]), scrollIntoView: options => calls.push(['scroll', options]) } };
    globalThis.window = { matchMedia: () => ({ matches: true }) };
    focusDomainSection('target');
    assert.deepEqual(calls, [['focus', { preventScroll: true }], ['scroll', { block: 'start', behavior: 'instant' }]]);
    focusDomainSection('missing'); assert.equal(calls.length, 2);
    globalThis.window.matchMedia = () => ({ matches: false });
    focusDomainSection('target'); assert.equal(calls[3][1].behavior, 'smooth');
  } finally {
    if (priorDocument === undefined) delete globalThis.document; else globalThis.document = priorDocument;
    if (priorWindow === undefined) delete globalThis.window; else globalThis.window = priorWindow;
  }
});
