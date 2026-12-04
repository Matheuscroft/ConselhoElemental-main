import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { loadComponent } from './load-component.mjs';

const { ArcaneIcon, ElementIcon, RouteIcon } = loadComponent('src/components/elemental/ArcaneIcon.tsx');
const { APP_ROUTES } = loadComponent('src/lib/app-routes.ts');
const html = (component, props) => renderToStaticMarkup(React.createElement(component, props));

test('element marks preserve distinct meaning, optional names and decorative defaults', () => {
  const paths = new Set();
  for (const element of ['terra', 'fogo', 'agua', 'ar']) {
    const markup = html(ElementIcon, { element, label: element });
    assert.match(markup, /role="img"/);
    assert.ok(markup.includes(`aria-label="${element}"`));
    assert.doesNotMatch(markup, /aria-hidden="true"|\p{Extended_Pictographic}/u);
    paths.add(markup.match(/<path d="([^"]+)"/)[1]);
  }
  assert.equal(paths.size, 4);
  assert.match(html(ArcaneIcon, { name: 'conquista' }), /aria-hidden="true"/);
  assert.match(html(ArcaneIcon, { name: 'ritual', label: '<teste>' }), /aria-label="&lt;teste&gt;"/);
});


