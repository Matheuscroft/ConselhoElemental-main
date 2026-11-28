import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { buildQuestTrails } = loadComponent('src/components/quests/quest-path.ts');
const { QuestTrailMap } = loadComponent('src/components/quests/QuestTrailMap.tsx');
const css = readFileSync(new URL('../../src/components/quests/trilha.css', import.meta.url), 'utf8');
const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');

const task = (id, extra = {}) => ({ id, title: `Ritual ${id}`, elementId: 'ar', parentId: null, isCompleted: false, childItems: [], plannedTimeMinutes: null, ...extra });
const quest = (id, tasks) => ({ id, title: `Jornada ${id}`, elementId: 'ar', tasks, habits: [], itemOrder: [], isCompleted: false });
const render = (data, props = {}) => {
  const [trail] = buildQuestTrails({ tasks: data.live, habits: [], quests: [quest('q', data.snap)], projects: [] });
  return renderToStaticMarkup(React.createElement(QuestTrailMap, { trail, onSelect() {}, detail: () => 'x', ...props }));
};
const todas = [task('a', { isCompleted: true }), task('b'), task('c'), task('gone')];

test('trilha.css: nenhum loop infinito, nenhuma duração escrita à mão, nenhum backdrop-filter, nenhum hex', () => {
  assert.doesNotMatch(semComentarios, /infinite/);
  assert.doesNotMatch(semComentarios, /backdrop-filter/);
  assert.doesNotMatch(semComentarios, /#[0-9a-fA-F]{3,8}\b/);
  const duracoes = [...semComentarios.matchAll(/(?<![\w-])(\d*\.?\d+)(ms|s)\b/g)].map(m => m[0]);
  assert.deepEqual(duracoes, [], 'use var(--ds-duration-*) e --ds-stagger');
  assert.doesNotMatch(semComentarios, /font-size:\s*[\d.]/);
});

test('trilha.css: o feixe respira por um número finito de voltas', () => {
  const m = semComentarios.match(/tr-feixe-respira[^;]*?\s(\d+) alternate/);
  assert.ok(m && Number(m[1]) > 1 && Number(m[1]) < 1000);
});

test('trilha.css: todo @keyframes é neutralizado em prefers-reduced-motion', () => {
  const reduzido = semComentarios.slice(semComentarios.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.ok(reduzido.includes('animation: none'));
  const usadoEm = [...semComentarios.matchAll(/([^{}]+)\{([^{}]*animation:[^{}]*)\}/g)]
    .filter(m => !m[1].includes('@keyframes') && m[0].indexOf('@media') < 0);
  const nomes = [...semComentarios.matchAll(/@keyframes (tr-[\w-]+)/g)].map(m => m[1]);
  assert.ok(nomes.length >= 8);
  for (const nome of nomes) {
    const regras = usadoEm.filter(m => m[2].includes(nome) && m.index < semComentarios.indexOf('@media (prefers-reduced-motion'));
    assert.ok(regras.length > 0, `${nome} não é usado`);
    for (const regra of regras) {
      for (const seletor of regra[1].split(',').map(s => s.trim()).filter(Boolean)) {
        assert.ok(reduzido.includes(seletor), `${nome}: ${seletor} não é neutralizado`);
      }
    }
  }
});

test('trilha.css: raios só 0, 12 e 50%', () => {
  const raios = [...semComentarios.matchAll(/border-radius:\s*([^;]+);/g)].map(m => m[1].trim());
  for (const r of raios) assert.match(r, /^(0|12px|50%)$/);
});

test('o mapa não usa vidro nem cadeado e só assume os seis estados', () => {
  const html = render({ live: todas.slice(0, 3), snap: todas });
  const estados = new Set([...html.matchAll(/data-estado="([^"]+)"/g)].map(m => m[1]));
  const permitidos = new Set(['adormecida', 'proxima', 'andamento', 'feita', 'ciclo', 'indisponivel']);
  for (const e of estados) assert.ok(permitidos.has(e), e);
  assert.deepEqual([...estados].sort(), ['adormecida', 'feita', 'indisponivel', 'proxima']);
  assert.doesNotMatch(html, /cadeado|Bloqueado|\block\b/i);
});

test('etapa em andamento (prop do timer) vira andamento e diz Em andamento ou Pausado', () => {
  const live = [task('a'), task('b')];
  assert.match(render({ live, snap: live }, { emAndamento: 'b' }), /data-estado="andamento"[\s\S]*Em andamento/);
  assert.match(render({ live, snap: live }, { emAndamento: 'b', pausado: true }), /Pausado/);
});

test('o mapa tem um botão por etapa e a corrente tem fio de latão e fio de ouro, sem pontilhado', () => {
  const html = render({ live: todas.slice(0, 3), snap: todas });
  assert.equal((html.match(/<button/g) ?? []).length, 4);
  assert.equal((html.match(/class="tr-fio"/g) ?? []).length, 3);
  assert.equal((html.match(/class="tr-fio-ouro"/g) ?? []).length, 3);
  assert.doesNotMatch((html.match(/<svg class="quest-connector".*?<\/svg>/g) ?? []).join(''), /dasharray/);
});
