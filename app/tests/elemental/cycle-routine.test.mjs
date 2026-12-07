import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';
const { CycleRoutineToolbar } = loadComponent('src/components/cycles/CycleRoutineToolbar.tsx');
const { CycleSubitemComposer } = loadComponent('src/components/cycles/CycleSubitemComposer.tsx');
const { CycleFilters } = loadComponent('src/components/cycles/CycleFilters.tsx');
const nodes = (element, type) => !React.isValidElement(element) ? [] : [...(element.type === type ? [element] : []), ...React.Children.toArray(element.props.children).flatMap(child => nodes(child, type))];
const props = { title: 'Ciclos de hoje', filters: { query: 'Água', element: 'terra', status: 'all' }, total: 13, completed: 4, shown: 1, view: 'all', defaultView: 'all', onChange: () => {}, onView: () => {}, onDefaultView: () => {}, density: 'detalhado', onDensity: () => {} };

test('routine views switch the view only, never touching the filters, the order or any item', () => {
  const changes = [], views = [], defaults = [], densities = [];
  const tree = CycleRoutineToolbar({ ...props, view: 'pending', onChange: value => changes.push(value), onView: value => views.push(value), onDefaultView: value => defaults.push(value), onDensity: value => densities.push(value) });
  const buttons = nodes(tree, 'button');
  assert.equal(buttons.length, 9); // five views, the "make default" button and the three densities
  for (let i = 0; i < 5; i++) buttons[i].props.onClick();
  assert.deepEqual(views, ['all', 'pending', 'completed', 'time', 'element']);
  assert.deepEqual(changes, []);
  buttons[5].props.onClick();
  assert.deepEqual(defaults, ['pending']); // the view on screen, not the one it replaces
  // the densities, in their own row, with Conta last: they change only the density, never the view or the filters
  for (let i = 6; i < 9; i++) buttons[i].props.onClick();
  assert.deepEqual(densities, ['detalhado', 'linha', 'conta']);
  assert.deepEqual(buttons.slice(6).map(b => [b.props['aria-label'], b.props['aria-pressed']]), [['Detalhado', true], ['Linha compacta', false], ['Conta', false]]);
  assert.equal(views.length, 5);
  assert.deepEqual(changes, []);
});

test('the pressed view is the only pressed tab and the default view is marked, not offered again', () => {
  const html = renderToStaticMarkup(React.createElement(CycleRoutineToolbar, { ...props, filters: { query: '', element: 'all', status: 'all' }, view: 'element', defaultView: 'element' }));
  const tabs = html.slice(html.indexOf('class="aba-grupo cycle-quick-status"'), html.indexOf('</div>', html.indexOf('class="aba-grupo cycle-quick-status"')));
  assert.equal((tabs.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.match(html, /<button[^>]*aria-pressed="true"[^>]*>Elementos<\/button>/); // no count: it is a layout, not a subset
  assert.match(html, /Visão padrão/);
  assert.doesNotMatch(html, /Tornar padrão/);
  assert.match(html, /Nesta visão a ordem é só de leitura/);
  const other = renderToStaticMarkup(React.createElement(CycleRoutineToolbar, { ...props, view: 'pending', defaultView: 'all' }));
  assert.match(other, /Tornar padrão/);
  assert.match(other, /Definir Pendentes como /);
});

test('routine progress uses supplied day counts, independently of a narrower search', () => {
  const html = renderToStaticMarkup(React.createElement(CycleRoutineToolbar, props));
  assert.match(html, /4 de 13 itens concluídos/);
  assert.match(html, /aria-valuemax="13" aria-valuenow="4"/);
  assert.match(html, /Pendentes<span>9<\/span>/);
  assert.match(html, /1 de 13/);
  assert.equal((html.match(/<select/g) ?? []).length, 0); // the views replace the status picker and the order picker
  const empty = renderToStaticMarkup(React.createElement(CycleRoutineToolbar, { ...props, total: 0, completed: 0, shown: 0 }));
  assert.doesNotMatch(empty, /NaN|Infinity/);
});

test('element and clear controls keep explicit filtering contracts', () => {
  const changes = [];
  const tree = CycleFilters({ filters: { ...props.filters, status: 'pending' }, onChange: next => changes.push(next), shown: 1, total: 13, showStatus: false });
  nodes(tree, 'button').find(item => item.props['aria-label'] === 'Filtrar por ar').props.onClick();
  assert.deepEqual(changes[0], { query: 'Água', element: 'ar', status: 'pending' });
  nodes(tree, 'button').at(-1).props.onClick();
  assert.deepEqual(changes[1], { query: '', element: 'all', status: 'all' });
});

test('subitem composer exposes labelled controls, explicit cancel and no writes on render', () => {
  let writes = 0;
  const composerProps = { name: '', points: 1, minutes: '', onName: () => writes++, onPoints: () => writes++, onMinutes: () => writes++, onAdd: () => writes++, onCancel: () => writes++ };
  const html = renderToStaticMarkup(React.createElement('div', null, React.createElement(CycleSubitemComposer, composerProps), React.createElement(CycleSubitemComposer, { ...composerProps, name: 'Ler' })));
  assert.equal(writes, 0);
  const ids = [...html.matchAll(/<input id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 6); assert.equal(new Set(ids).size, 6);
  for (const id of ids) assert.ok(html.includes(`for="${id}"`));
  assert.equal((html.match(/aria-label="Cancelar novo subitem"/g) ?? []).length, 2);
  assert.equal((html.match(/type="submit" disabled=""/g) ?? []).length, 1);
  assert.match(html, /Pontos previstos/); assert.match(html, /Minutos previstos/);
});

const { CycleExecutionActions } = loadComponent('src/components/cycles/CycleExecutionActions.tsx');

test('execution action exposes only the explicit start command and stops propagation', () => {
  const calls = [];
  let stopped = 0;
  const commands = { name: 'Ler', completed: false, onStart: () => calls.push('start') };
  const pending = CycleExecutionActions(commands);
  assert.deepEqual(calls, []);
  const buttons = nodes(pending, 'button');
  assert.equal(buttons[0].props['aria-label'], 'Executar Ler');
  buttons[0].props.onClick({ stopPropagation: () => stopped++ });
  assert.deepEqual(calls, ['start']);
  const done = CycleExecutionActions({ ...commands, completed: true });
  const undo = nodes(done, 'button');
  assert.equal(undo.length, 0);
  assert.equal(stopped, 1);
});

test('the disclosure only filters by element; there is no second ordering control', () => {
  const html = renderToStaticMarkup(React.createElement(CycleRoutineToolbar, { ...props, filters: { query: '', element: 'all', status: 'all' } }));
  const details = html.slice(html.indexOf('<details'), html.indexOf('</details>'));
  assert.match(details, /Filtrar por terra/);
  assert.doesNotMatch(details, /<select|Minha ordem|Organizar/);
  assert.doesNotMatch(details, /<details[^>]* open/);
  assert.doesNotMatch(html, /cycle-order-hint/); // nothing is filtered, so there is nothing to explain
});
