import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { FolhaDeConquista, planoDaFolha } = loadComponent('src/components/quests/QuestComposer.tsx');
const { createQuestPlan, validateQuestPlan } = loadComponent('src/components/quests/quest-commands.ts');
const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const fonte = ler('src/components/quests/QuestComposer.tsx');
const css = ler('src/components/quests/quests.css').replace(/\/\*[\s\S]*?\*\//g, '');

const folha = (kind, etapaInicial) => renderToStaticMarkup(React.createElement(FolhaDeConquista, { initialKind: kind, accountId: 'a', onCreated() {}, onClose() {}, etapaInicial }));
const ROTULOS = ['O quê', 'Elemento', 'Etapas'];

test('a Folha de Jornada e a de Grande Obra renderizam as três etapas, com UMA ação dourada em cada', () => {
  for (const [kind, kicker, acao] of [['quest', 'Nova jornada', 'Desenhar a jornada'], ['project', 'Nova grande obra', 'Erguer a obra']]) {
    for (const i of [0, 1, 2]) {
      const html = folha(kind, i);
      assert.match(html, new RegExp(`<small class="cr-kicker">${kicker}</small>`), `${kind} etapa ${i + 1}: kicker`);
      assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1, `${kind} etapa ${i + 1}: uma única ação dourada`);
      assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
      ROTULOS.forEach((r) => assert.ok(html.includes(`<span>${r}</span>`), `rótulo ${r}`));
      assert.match(html, /<footer class="cr-pe">/);
    }
    assert.match(folha(kind, 2), new RegExp(`data-tipo="primario"[^>]*>${acao}<`));
    assert.match(folha(kind, 0), /data-tipo="primario"[^>]*>Continuar</);
  }
});

test('a primeira etapa mostra o campo e a forma em dois cartões; sem elemento a folha mostra o anel; sem select nativo', () => {
  const html = folha('quest', 0);
  assert.match(html, /<h3[^>]*>O que você quer conquistar\?<\/h3>/);
  assert.match(html, /class="cr-escolhas qc-formas" data-colunas="2"/);
  assert.match(html, /aria-pressed="true"[^>]*><svg[\s\S]*?<strong>Jornada<\/strong>/);
  assert.match(folha('project', 0), /aria-pressed="true"[^>]*>(?:(?!<\/button>)[\s\S])*<strong>Grande Obra<\/strong>/);
  assert.doesNotMatch(html, /<select/);
  assert.doesNotMatch(html, /data-elemento=/);
  assert.match(html, /class="cr-selo-neutro"/);
});

test('a etapa final tem linhas numeradas; o primeiro capítulo só existe na Grande Obra', () => {
  const jornada = folha('quest', 2);
  const obra = folha('project', 2);
  assert.match(jornada, /class="qc-linhas"/);
  assert.match(jornada, /class="qc-no"/);
  assert.doesNotMatch(jornada, /Primeiro capítulo/);
  assert.match(obra, /Primeiro capítulo/);
  assert.match(obra, /value="Primeiros passos"/);
  assert.match(jornada, /Adicionar etapa/);
});

test('o QuestPlan entregue é idêntico ao que o diálogo antigo montava (mesmos cinco campos, Terra por padrão)', () => {
  const antigo = (kind, title, element, steps, chapter) => ({ kind, title, element, steps, chapter });
  const casos = [
    [{ kind: 'quest', title: ' Aprender desenho ', elemento: 'ar', steps: [' Escolher material ', 'Praticar'], chapter: 'Primeiros passos' }, antigo('quest', ' Aprender desenho ', 'ar', [' Escolher material ', 'Praticar'], 'Primeiros passos')],
    [{ kind: 'project', title: 'Reformar a casa', elemento: 'fogo', steps: ['Pintar'], chapter: ' Sala ' }, antigo('project', 'Reformar a casa', 'fogo', ['Pintar'], ' Sala ')],
    [{ kind: 'quest', title: 'X', elemento: null, steps: [''], chapter: 'Primeiros passos' }, antigo('quest', 'X', 'terra', [''], 'Primeiros passos')],
  ];
  for (const [entrada, esperado] of casos) {
    const plano = planoDaFolha(entrada);
    assert.deepEqual(plano, esperado);
    assert.deepEqual(Object.keys(plano), ['kind', 'title', 'element', 'steps', 'chapter']);
  }
  // and the command receives it unchanged: same calls as the command test expects
  const calls = [];
  const state = { currentAccountId: 'a', quests: [], projects: [], tasks: [],
    addQuest(d) { calls.push(['quest', d]); return { id: 'q1' }; }, addProject(d) { calls.push(['project', d]); return { id: 'p1' }; },
    addMissionToProject(id, d) { calls.push(['mission', id, d]); }, addTaskToQuest(id, d) { calls.push(['task', id, d]); }, addTaskToMission() {} };
  const key = createQuestPlan(() => state, 'a', planoDaFolha(casos[0][0]));
  assert.equal(key, 'quest:q1');
  assert.deepEqual(calls, [['quest', { title: 'Aprender desenho', elementId: 'ar', areaId: 'area-sem-categoria' }], ['task', 'q1', { title: 'Escolher material', elementId: 'ar' }], ['task', 'q1', { title: 'Praticar', elementId: 'ar' }]]);
  assert.equal(validateQuestPlan(planoDaFolha(casos[2][0])), 'Dê um nome a cada etapa.');
});

test('o compositor não ganha vidro nem tamanho literal, nem emoji, nem área nova', () => {
  assert.doesNotMatch(fonte, /backdrop-filter|font-size|fontSize|style=\{\{[^}]*font/i);
  assert.doesNotMatch(css, /backdrop-filter/);
  const literais = [...css.matchAll(/font-size\s*:\s*([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => !/^var\(--ds-(text|fluid)-/.test(v));
  assert.deepEqual(literais, [], 'font-size só pelos degraus');
  assert.doesNotMatch(css.slice(css.indexOf('.qc-forma') - 200, css.indexOf('.qc-mais') + 100), /\d+ms|\d+(\.\d+)?s\b/, 'sem duração escrita à mão no bloco novo');
  assert.doesNotMatch(fonte, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  assert.doesNotMatch(fonte, /areaId|area:/, 'Jornada e Grande Obra continuam sem área');
  assert.match(fonte, /FolhaDeCriacao/);
  assert.doesNotMatch(fonte, /<select/);
});
