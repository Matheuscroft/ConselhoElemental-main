import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { CartaDeTrilha, marcosDaTrilha } = loadComponent('src/components/quests/CartaDeTrilha.tsx');
const css = readFileSync(new URL('../../src/components/quests/carta-de-trilha.css', import.meta.url), 'utf8');
const fonte = readFileSync(new URL('../../src/components/quests/CartaDeTrilha.tsx', import.meta.url), 'utf8');

const base = { tipo: 'jornada', title: 'Domar o Fogo', element: 'fogo', done: 2, total: 5, proxima: 'Acender a chama', href: '/rituais?trilha=quest%3Aq1', onDetalhes: () => {} };
const html = (props = {}) => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(CartaDeTrilha, { ...base, ...props })));

test('a carta mostra título, elemento, andamento, losangos e as duas ações', () => {
  const h = html();
  assert.match(h, /Domar o Fogo/);
  assert.match(h, /Jornada · Fogo/);
  assert.match(h, /Etapa 3 de 5 · Próxima: Acender a chama/);
  assert.equal((h.match(/data-marco="feito"/g) ?? []).length, 2);
  assert.equal((h.match(/data-marco="atual"/g) ?? []).length, 1);
  assert.equal((h.match(/data-marco="resta"/g) ?? []).length, 2);
  assert.match(h, /aria-label="2 de 5 etapas concluídas"/);
  assert.match(h, /<a [^>]*href="\/rituais\?trilha=quest%3Aq1"[^>]*>Abrir trilha/);
  assert.match(h, /<button[^>]*>Detalhes<\/button>/);
  assert.doesNotMatch(h, /<details|aria-expanded|chevron/);
});

test('a Grande Obra, a selada e a arquivada dizem o que são', () => {
  assert.match(html({ tipo: 'obra', capitulo: 'Fundação' }), /Grande Obra · Fogo[\s\S]*Fundação · Etapa 3 de 5/);
  const selada = html({ selada: true, done: 5 });
  assert.match(selada, /Selada · 5 de 5/); assert.match(selada, /Consultar trilha/); assert.doesNotMatch(selada, /data-marco="atual"/);
  assert.match(html({ arquivada: true }), /Arquivada/);
  assert.match(html({ total: 0, done: 0 }), /Sem etapas ainda/);
});

test('o detalhe chama onDetalhes e a carta não vira botão inteira', () => {
  let n = 0;
  const arvore = CartaDeTrilha({ ...base, onDetalhes: () => n++ });
  const achar = (el, tipo) => !React.isValidElement(el) ? [] : [...(el.type === tipo ? [el] : []), ...React.Children.toArray(el.props.children).flatMap(c => achar(c, tipo))];
  const botoes = achar(arvore, 'button');
  assert.equal(botoes.length, 1);
  botoes[0].props.onClick();
  assert.equal(n, 1);
  assert.equal(arvore.type, 'article');
  assert.equal(arvore.props.onClick, undefined);
});

test('a fileira respeita o teto de 12 marcos e a proporção', () => {
  assert.deepEqual(marcosDaTrilha(3, 8), { marcos: 8, feitos: 3 });
  assert.deepEqual(marcosDaTrilha(50, 100), { marcos: 12, feitos: 6 });
  assert.deepEqual(marcosDaTrilha(99, 100), { marcos: 12, feitos: 11 });
  assert.deepEqual(marcosDaTrilha(100, 100), { marcos: 12, feitos: 12 });
  assert.deepEqual(marcosDaTrilha(0, 0), { marcos: 0, feitos: 0 });
});

test('o CSS da carta: sem vidro, sem font-size nem duração literais, movimento neutralizado', () => {
  assert.doesNotMatch(css, /backdrop-filter/);
  assert.doesNotMatch(css, /backdrop-blur/);
  assert.doesNotMatch(css, /infinite/);
  for (const [, v] of css.matchAll(/font-size:\s*([^;}]+)/g)) assert.match(v.trim(), /^var\(--ds-text-/);
  for (const [, v] of css.matchAll(/(?:animation|transition)(?:-duration|-delay)?:\s*([^;}]+)/g)) assert.doesNotMatch(v, /\b\d+(?:\.\d+)?m?s\b(?![^(]*\))/, `duração literal em: ${v}`);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*animation: none/);
  assert.doesNotMatch(fonte, /backdrop-blur|font-size|fontSize/);
});
