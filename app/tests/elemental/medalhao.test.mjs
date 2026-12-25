import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';
import { fileURLToPath } from 'node:url';

const { SeloElemental } = loadComponent('src/components/elemental/SeloElemental.tsx');
const root = fileURLToPath(new URL('../../', import.meta.url));
const css = readFileSync(resolve(root, 'src/styles/elemental-blocos.css'), 'utf8');
const regras = css.replace(/\/\*[\s\S]*?\*\//g, '');
const render = (props) => renderToStaticMarkup(React.createElement(SeloElemental, props));
const ELEMENTOS = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
const DISCOS = { filtro: [32, 16], aba: [40, 20], vazio: [64, 32] };

test('os quatro elementos nos tres tamanhos: disco, glifo, gema e feixe', () => {
  for (const element of Object.keys(ELEMENTOS)) {
    for (const [size, [disco, glifo]] of Object.entries(DISCOS)) {
      const html = render({ element, size });
      assert.ok(html.includes(`--md-d:${disco}px`), `${element} ${size} disco`);
      assert.ok(html.includes(`width="${glifo}"`), `${element} ${size} glifo`);
      assert.ok(html.includes(`data-size="${size}"`));
      assert.ok(html.includes(`--md-cor:var(--element-${element})`));
      assert.match(html, /ds-medalhao-gema/);
      assert.match(html, /ds-medalhao-feixe/);
    }
  }
  assert.ok(render({ element: 'ar' }).includes('data-size="aba"'), 'aba e o padrao');
});

test('o Ar tem glifo e nome acessivel, nao so cor', () => {
  const html = render({ element: 'ar' });
  assert.match(html, /<svg/);
  assert.match(html, /role="img"/);
  assert.match(html, /aria-label="Ar"/);
  for (const [element, nome] of Object.entries(ELEMENTOS)) assert.ok(render({ element }).includes(`aria-label="${nome}"`), element);
  assert.ok(render({ element: 'agua', label: 'Elemento Água' }).includes('aria-label="Elemento Água"'));
});

test('rotulo mostra o nome sob o disco e o disco fica mudo; decorativo some da arvore', () => {
  const comRotulo = render({ element: 'terra', rotulo: true });
  assert.match(comRotulo, /<span class="ds-medalhao-nome">Terra<\/span>/);
  assert.doesNotMatch(comRotulo, /role="img"/);
  const decorativo = render({ element: 'fogo', decorativo: true });
  assert.match(decorativo, /aria-hidden="true"/);
  assert.doesNotMatch(decorativo, /aria-label/);
});

test('ativo e desabilitado aparecem no invólucro e o ativo e o desabilitado vem do CSS', () => {
  assert.match(render({ element: 'fogo', ativo: true }), /data-ativo=""/);
  assert.doesNotMatch(render({ element: 'fogo' }), /data-ativo|data-desabilitado/);
  assert.match(render({ element: 'fogo', desabilitado: true }), /data-desabilitado=""/);
  for (const aria of ['aria-selected="true"', 'aria-pressed="true"', 'aria-current="true"']) {
    assert.ok(regras.includes(`[${aria}]`), aria);
  }
  assert.match(regras, /\.ds-medalhao\[data-ativo\]::after[^{]*\{\s*opacity: 1/);
});

test('o medalhao nao usa backdrop-filter nem fonte literal nem duracao literal', () => {
  // A regra do próprio medalhão, no começo da linha: `.ds-vazio-losango > .ds-medalhao {` vem antes no arquivo.
  const inicio = regras.indexOf('\n.ds-medalhao {');
  const fim = regras.indexOf('@media (prefers-reduced-motion', inicio);
  const bloco = regras.slice(inicio, fim);
  assert.ok(bloco.length > 500);
  assert.equal(/backdrop-filter/.test(bloco), false);
  assert.equal(/font-size:\s*[\d.]/.test(bloco), false);
  assert.equal(/\d(ms|s)\b/.test(bloco.replace(/var\(--ds-duration-[a-z]+\)/g, '')), false);
  assert.equal(/transition:[^;]*all/.test(bloco), false);
  assert.match(bloco, /@media \(hover: hover\)/);
});

test('movimento reduzido apaga exatamente as transicoes do medalhao', () => {
  const reduzido = regras.slice(regras.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.ok(reduzido.includes('.ds-medalhao::before, .ds-medalhao::after, .ds-medalhao-feixe, .ds-medalhao > svg { transition: none; }'));
});

test('grimorio: o cartao de maestria usa o selo, nao a miniatura fotografica', () => {
  const fonte = readFileSync(resolve(root, 'src/components/grimorio/ElementMasteryCard.tsx'), 'utf8');
  assert.match(fonte, /<SeloElemental/);
  assert.doesNotMatch(fonte, /<img/);
  assert.doesNotMatch(fonte, /\/sanctuary\/elements\//);
});
