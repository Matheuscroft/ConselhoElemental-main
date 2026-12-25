import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

function component(file, name) { return loadComponent(`src/components/elemental/${file}.tsx`)[name]; }
const ElementalTimer = await component('ElementalTimer', 'ElementalTimer');

test('timer exposes the supplied time and offers pausing and completing once each', () => {
  const props = { title: 'Ritual de teste', element: 'agua', time: '01:02:03', running: true, onToggle() {}, onComplete() {} };
  const html = renderToStaticMarkup(React.createElement(ElementalTimer, props));
  assert.match(html, /role="timer"/); assert.match(html, /01:02:03/); assert.match(html, /Pausar/);
  assert.equal((html.match(/class="ds-botao foco-pausar"/g) || []).length, 1); assert.equal((html.match(/class="ds-botao foco-concluir"/g) || []).length, 1);
  assert.doesNotMatch(html, /aria-live="assertive"/);
  const paused = renderToStaticMarkup(React.createElement(ElementalTimer, { ...props, running: false }));
  assert.match(paused, /Retomar/); assert.match(paused, /data-running="false"/);
});

