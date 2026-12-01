import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { QuestCompletionBody } = loadComponent('src/components/quests/QuestCompletionBody.tsx');
const { Dialog } = loadComponent('src/components/ui/dialog.tsx');
const lerCss = (caminho) => readFileSync(new URL(`../../${caminho}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const hub = readFileSync(new URL('../../src/components/quests/QuestHub.tsx', import.meta.url), 'utf8');

const base = { title: 'Praticar', xp: 2, points: 1, minutes: 0.1, element: 'ar', milestone: { trail: { key: 'quest:q', title: 'Aprender', done: 1, total: 4, allRitualsDone: false, recurring: 0 }, level: null } };
const html = (receipt, nextTitle) => renderToStaticMarkup(React.createElement(Dialog, { open: true }, React.createElement(QuestCompletionBody, { receipt, nextTitle, onContinue() {}, onDismiss() {} })));

test('o recibo tem exatamente uma ação dourada e a saída discreta; o tempo só aparece a partir de 1 min', () => {
  const saida = html(base, 'Próximo passo');
  assert.equal((saida.match(/data-tipo="primario"/g) ?? []).length, 1);
  assert.match(saida, /Ver próxima etapa/);
  assert.match(saida, /Fechar resultado/);
  assert.match(saida, /Pontos registrados 1/);
  assert.doesNotMatch(saida, /min dedicados/);
  assert.match(html({ ...base, minutes: 3 }), /3 min dedicados/);
});

test('a variante final diz "Todos os rituais" e mantém um único primário', () => {
  const final = html({ ...base, milestone: { trail: { ...base.milestone.trail, done: 4, allRitualsDone: true, recurring: 1 }, level: null } });
  assert.match(final, /Todos os encargos realizados/);
  assert.match(final, /Pronto para selar/);
  assert.match(final, /Voltar à trilha/);
  assert.equal((final.match(/data-tipo="primario"/g) ?? []).length, 1);
  assert.doesNotMatch(final, /Jornada concluída|Grande Obra concluída/);
});

test('recibo-de-etapa.css: sem backdrop-filter, sem font-size nem duração literal, sem loop', () => {
  const css = lerCss('src/components/quests/recibo-de-etapa.css');
  assert.doesNotMatch(css, /backdrop-filter|infinite/);
  assert.doesNotMatch(css, /font-size:\s*[^v\s]/);
  assert.doesNotMatch(css, /\d(ms|s)\b/);
  assert.match(css, /prefers-reduced-motion/);
});

test('o preenchimento da barra não deforma: sem raio nem sombra, e o brilho vive numa cabeça separada', () => {
  const css = lerCss('src/components/rewards/recibo-uau.css');
  const regra = css.match(/\.elemental-reward-track > span \{([^}]*)\}/)[1];
  assert.doesNotMatch(regra, /box-shadow/);
  assert.doesNotMatch(regra, /border-radius:\s*[1-9]/);
  assert.doesNotMatch(css, /track > span::before/);
  assert.match(css, /\.elemental-reward-cabeca/);
  assert.doesNotMatch(css, /calc\(var\(--ds-duration-conjure\) \* (1\.|2|3)/);
});

test('o recibo fica no mapa: fecha sem sair da tela, devolve o foco ao nó e só então celebra', () => {
  assert.match(hub, /showCloseButton=\{false\}/);
  assert.match(hub, /recemConcluida=\{celebrar\}/);
  assert.match(hub, /if \(destination\?\.next\) select\(/);
  assert.doesNotMatch(hub, /navigate\([^)]*trilh/);
  assert.match(hub, /focus\(\{ preventScroll: true \}\)/);
});
