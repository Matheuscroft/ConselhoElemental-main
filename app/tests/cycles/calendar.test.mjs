import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';
const date = new Date(2026, 11, 31);
const props = { date, selected: true, today: false, completed: 2, total: 5, onSelect: () => {} };





test('selecting a visible date keeps the window fixed so expansion can occur in place', async () => {
  const { readFile } = await import('node:fs/promises');
  const { default: ts } = await import('typescript');
  const source = await readFile(new URL('../../src/pages/Ciclos.tsx', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('Ciclos.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'selectRelativeVisibleDay') initializer = node.initializer.getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(initializer);
  const js = ts.transpileModule(`const select = ${initializer};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const center = new Date(2026, 11, 31); let selected; let recentered = false;
  const select = new Function('visibleDaysCenterDate', 'normalizeDate', 'selectCalendarDate', `${js}; return select;`)(center, d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), (d, recenter) => { selected = d; if (recenter) recentered = true; });
  select(1);
  assert.equal(selected.getFullYear(), 2027); assert.equal(selected.getMonth(), 0); assert.equal(selected.getDate(), 1);
  assert.equal(recentered, false); assert.equal(center.getDate(), 31);
});
