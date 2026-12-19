import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { loadComponent } from './load-component.mjs';
const { ElementoRuna } = loadComponent('src/components/elemento/ElementoRuna.tsx');
const { TrilhaPilares } = loadComponent('src/components/pilares/TrilhaPilares.tsx');
const { subareasDaArea } = loadComponent('src/lib/areas/subareas.ts');
const { transicaoDaArea } = loadComponent('src/components/pilares/transicao.ts');
const render = node => renderToStaticMarkup(React.createElement(MemoryRouter, null, node));

const runa = (props = {}) => render(React.createElement(ElementoRuna, {
  elemento: 'terra', nomeDoElemento: 'Terra', areaId: 'area-nutricao', nome: 'Nutrição', descricao: 'Comer bem',
  ativa: true, pontos: 12.5, rituais: 1, subareas: 4, fracao: .5, ordem: 0, busca: 'busca=nu', ...props,
}));

test('an area rune is one link into the area, with its numbers in sight and nothing to unfold', () => {
  const html = runa();
  assert.equal((html.match(/<a /g) ?? []).length, 1);
  assert.match(html, /href="\/pilares\/terra\/area-nutricao"/);
  assert.match(html, /Comer bem/);
  assert.match(html, /12,5<\/strong> pontos/);
  assert.match(html, /1<\/strong> encargo</);
  assert.match(html, /4<\/strong> subáreas/);
  assert.match(html, /view-transition-name:pilar-area-area-nutricao/);
  assert.doesNotMatch(html, /<button|aria-expanded|inert=/);
  assert.match(html, /class="glifo-area/, 'a built-in area wears its own glyph');
  assert.doesNotMatch(runa({ areaId: 'custom-1', nome: 'Minha' }), /class="glifo-area/, 'a custom area keeps the element rune');
  assert.match(runa({ ativa: false, pontos: 0, descricao: undefined }), /Ainda sem registros[\s\S]*Uma área da sua jornada em Terra\./);
});

test('the trail is one way back: from an element to Pilares, from an area to its element with its own filters', () => {
  const elemento = render(React.createElement(TrilhaPilares, { elemento: 'agua' }));
  assert.match(elemento, /class="ds-trilha trilha-pilares"/);
  assert.match(elemento, /<a class="ds-elo" href="\/pilares"[^>]*>.*Pilares<\/a>/);
  assert.equal((elemento.match(/<a /g) ?? []).length, 1);
  const area = render(React.createElement(TrilhaPilares, { elemento: 'agua', area: 'Sono', busca: 'busca=so&areas=ativas&x=1' }));
  assert.match(area, /<a class="ds-elo" href="\/pilares\/agua\?busca=so&amp;areas=ativas"[^>]*>.*Água<\/a>/);
  assert.equal((area.match(/<a /g) ?? []).length, 1);
});

test('subareas from every source count once; transition names are valid identifiers', () => {
  const sub = (id, parentId = 'a') => ({ id, name: id, parentId });
  const area = { id: 'a', subareas: [sub('s1'), sub('s2'), sub('outra', 'b')] };
  const catalogo = [area, { id: 'b', subareas: [sub('s2'), sub('s3')] }];
  assert.deepEqual(subareasDaArea(area, catalogo, { a: [sub('s1'), sub('p1')] }).map(item => item.id), ['s1', 's2', 's3', 'p1']);
  assert.deepEqual(subareasDaArea({ id: 'z' }, [], {}), []);
  assert.equal(transicaoDaArea('3f2a.b c'), 'pilar-area-3f2a-b-c');
});
