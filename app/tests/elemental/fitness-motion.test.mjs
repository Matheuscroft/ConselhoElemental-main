import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

const { ExerciseCard } = loadComponent('src/components/fitness-kit/ExerciseCard.tsx');
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));

test('exercise disclosure keeps fields mounted but inert while closed and shows real progress', () => {
  const props = { title: 'Exercício', subtitle: '1 de 4 séries', state: 'active', progress: 25, onToggle: () => {}, children: React.createElement('input', { 'aria-label': 'Repetições' }) };
  for (const expanded of [false, true]) {
    const html = render(ExerciseCard, { ...props, expanded });
    assert.match(html, /aria-label="Repetições"/);
    assert.equal(html.includes('inert=""'), !expanded);
    assert.equal(html.includes('aria-hidden="true"><div class="elemental-reveal-inner"'), !expanded);
    assert.match(html, /transform:scaleX\(0.25\)/);
    const id = html.match(/aria-controls="([^"]+)"/)[1];
    assert.ok(html.includes(`id="${id}"`));
  }
});
