import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

function component(file, name) { return loadComponent(`src/components/elemental/${file}.tsx`)[name]; }
const ElementalTimer = await component('ElementalTimer', 'ElementalTimer');
const TimerControls = await component('ElementalTimer', 'TimerControls');
function nodes(element, type) {
  if (!React.isValidElement(element)) return [];
  return [...(element.type === type ? [element] : []), ...React.Children.toArray(element.props.children).flatMap(child => nodes(child, type))];
}

test('timer exposes the supplied time and passes controls to their existing owners once', () => {
  let toggle = 0; let complete = 0;
  const props = { title: 'Ritual de teste', element: 'agua', time: '01:02:03', running: true, onToggle: () => toggle++, onComplete: () => complete++ };
  const tree = TimerControls(props);
  const buttons = nodes(tree, 'button');
  assert.equal(buttons.length, 2);
  buttons[0].props.onClick(); buttons[1].props.onClick();
  assert.equal(toggle, 1); assert.equal(complete, 1);
  const html = renderToStaticMarkup(React.createElement(ElementalTimer, props));
  assert.match(html, /role="timer"/); assert.match(html, /01:02:03/); assert.match(html, /Pausar/);
  assert.doesNotMatch(html, /aria-live="assertive"/);
  const paused = renderToStaticMarkup(React.createElement(ElementalTimer, { ...props, running: false }));
  assert.match(paused, /Retomar/); assert.match(paused, /data-running="false"/);
});

