import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { loadComponent } from './load-component.mjs';
const { DomainShowcase } = loadComponent('src/components/domains/DomainPresentation.tsx');
const area = Object.freeze({ id: 'existing-area-id', name: 'Estudo & prática', description: 'Descrição preservada', elementId: 'ar', color: '#abcdef', parentId: null, subareas: [], isCustom: true, isUserSelected: true });
const render = node => renderToStaticMarkup(React.createElement(MemoryRouter, null, node));

test('showcase shows the description and the counts at once, and its title shares the area rune transition name', () => {
  const html = render(React.createElement(DomainShowcase, { area, taskCount: 3, habitCount: 2, subareaCount: 7 }));
  assert.match(html, /<h1 style="view-transition-name:pilar-area-existing-area-id">Estudo &amp; prática<\/h1>/);
  assert.match(html, /Descrição preservada/);
  assert.doesNotMatch(html, /aria-expanded|inert=|<button/);
  assert.match(html, /<dd>3<\/dd>/);
  assert.match(html, /<dd>2<\/dd>/);
  assert.match(html, /<dd>7<\/dd>/);
  assert.doesNotMatch(html, /fragmentos|XP|100%/);
});
