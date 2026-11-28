import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

const { SeletorElemento } = loadComponent('src/components/elemental/SeletorElemento.tsx');
const { ElementStackSlider } = loadComponent('src/components/cycles/ElementStackSlider.tsx');
const { AURA } = loadComponent('src/lib/design/palette.ts');
const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const nomes = ['Terra', 'Fogo', 'Água', 'Ar'];
const render = (props) => renderToStaticMarkup(React.createElement(SeletorElemento, { onChange() {}, ...props }));

function luz(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test('a variante compacta tem 4 radios com nome visivel, inclusive o Ar', () => {
  const html = render({ valor: null, variante: 'compacta' });
  assert.match(html, /role="radiogroup"/);
  assert.equal((html.match(/role="radio"/g) ?? []).length, 4);
  for (const nome of nomes) assert.match(html, new RegExp(`<span class="ds-medalhao-nome">${nome}</span>`), nome);
  assert.doesNotMatch(html, /overflow-x:\s*(auto|scroll)/);
});

test('o ativo reflete aria-checked e so um radio e alcancavel pelo Tab', () => {
  const html = render({ valor: 'agua', variante: 'compacta' });
  assert.equal((html.match(/aria-checked="true"/g) ?? []).length, 1);
  assert.equal((html.match(/aria-checked="false"/g) ?? []).length, 3);
  assert.match(html, /aria-checked="true"[^>]*tabindex="0"|tabindex="0"[^>]*aria-checked="true"/);
  assert.equal((html.match(/tabindex="0"/g) ?? []).length, 1);
  assert.match(html, /--selo-wash:var\(--element-agua\)/);
  assert.match(html, /data-ativo/);
});

test('elementos limita o subconjunto, na ordem canonica', () => {
  const html = render({ valor: null, elementos: ['ar', 'terra'] });
  assert.equal((html.match(/role="radio"/g) ?? []).length, 2);
  assert.ok(html.indexOf('>Terra<') < html.indexOf('>Ar<'));
});

test('a variante grande renderiza os 4 elementos e sem Escolher quando e o seletor unico', () => {
  const html = render({ valor: 'fogo', variante: 'grande' });
  for (const id of ['terra', 'fogo', 'agua', 'ar']) assert.ok(html.includes(`/sanctuary/elements/${id}-v1.webp`), id);
  assert.doesNotMatch(html, /Escolher /);
  assert.doesNotMatch(html, /es-escolher/);
  assert.match(html, /aria-live="polite"[^>]*>Fogo, 2 de 4/);
  assert.doesNotMatch(html, /Sem elemento/);
  assert.match(render({ valor: 'fogo', variante: 'grande', opcional: true }), /Sem elemento/);
});

test('o slider continua com o botao Escolher por padrao e o esconde com semConfirmar', () => {
  const padrao = renderToStaticMarkup(React.createElement(ElementStackSlider, { elemento: null, onElemento() {} }));
  assert.match(padrao, /es-escolher/);
  assert.match(padrao, /Escolher Terra/);
  const sem = renderToStaticMarkup(React.createElement(ElementStackSlider, { elemento: null, onElemento() {}, semConfirmar: true }));
  assert.doesNotMatch(sem, /es-escolher/);
  assert.doesNotMatch(sem, /Escolher /);
  assert.match(sem, /Terra, 1 de 4/);
});

test('o Ar do seletor grande usa a cor de palette.ts, nao o azul-gelo', () => {
  const html = renderToStaticMarkup(React.createElement(ElementStackSlider, { elemento: 'ar', onElemento() {} }));
  assert.ok(html.includes(`--es-cor:${AURA.ar}`), 'o cartao do Ar lava com AURA.ar');
  assert.ok(!ler('src/components/cycles/ElementStackSlider.tsx').toLowerCase().includes('d3e6ef'));
  assert.ok(contraste(AURA.ar, '#0e1a22') >= 4.5, 'tinta sobre o cartao do Ar');
});

test('sem backdrop-filter novo e sem font-size literal nos arquivos do seletor', () => {
  for (const f of ['src/components/elemental/seletor-elemento.css', 'src/components/cycles/element-stack-slider.css']) {
    const css = ler(f);
    assert.doesNotMatch(css, /backdrop-filter/, f);
    for (const m of css.matchAll(/font-size:\s*([^;}]+)/g)) assert.match(m[1], /^var\(--ds-text-/, `${f}: ${m[0]}`);
  }
  const css = ler('src/components/elemental/seletor-elemento.css');
  assert.doesNotMatch(css, /transition[^;]*\b\d+(\.\d+)?m?s\b/, 'duracoes so por token');
});
