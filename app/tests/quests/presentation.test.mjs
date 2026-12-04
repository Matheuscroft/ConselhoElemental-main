import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { QuestRune, QuestVictorySeal } = loadComponent('src/components/quests/QuestRune.tsx');
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));




test('element artwork is distinct, decorative and independent from remote assets', () => {
  const icons = ['terra', 'fogo', 'agua', 'ar'].map(element => render(QuestRune, { element }));
  assert.equal(new Set(icons).size, 4);
  for (const html of icons) {
    assert.match(html, /aria-hidden="true"/);
    assert.match(html, /focusable="false"/);
    assert.doesNotMatch(html, /https?:|<image|<animate|<script|id="/);
  }
});

test('celebration has no interactive or announcement content that can delay dismissal', () => {
  const html = render(QuestVictorySeal);
  assert.match(html, /aria-hidden="true"/);
  assert.doesNotMatch(html, /<button|tabindex|aria-live|<audio|<video/);
});

test('activity guide keeps task, habit, quest and project concepts linked to their own areas', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { ActivityGuide } = loadComponent('src/components/quests/ActivityGuide.tsx');
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(ActivityGuide)));
  for (const path of ['/rituais', '/ciclos', '/jornadas', '/grandes-obras']) assert.ok(html.includes(`href="${path}"`));
  for (const name of ['Encargos · tarefas', 'Ciclos · hábitos', 'Jornadas · quests', 'Grandes Obras · projetos']) assert.ok(html.includes(name));
  assert.match(html, /sem repetição automática/);
  assert.match(html, /dias ou datas da sua recorrência/);
});

test('chapter details link exact steps, distinguish unavailable references and preserve registered progress', async () => {
  const { MemoryRouter } = await import('react-router-dom');
  const { ProjectChapters } = loadComponent('src/components/quests/ProjectChapters.tsx');
  const { trailHref } = loadComponent('src/components/quests/quest-path.ts');
  const trail = { key: 'project:p', element: 'terra', completed: false, archived: false,
    chapters: [{ id: 'a', title: 'Estudar', progress: 12 }, { id: 'b', title: 'Estudar', progress: 0 }],
    steps: [{ key: 'task:one', title: 'Ler', chapterId: 'a', kind: 'task', available: true, completed: false, element: 'ar' },
      { key: 'task:lost', title: 'Removido', chapterId: 'a', kind: 'task', available: false, completed: false, element: 'terra' },
      { key: 'task:done', title: 'Revisar', chapterId: 'b', kind: 'task', available: true, completed: true, element: 'agua' }] };
  const markup = t => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(ProjectChapters, { trail: t })));
  const html = markup(trail);
  assert.ok(html.includes(trailHref(trail.key, 'task:one').replaceAll('&', '&amp;')));
  assert.match(html, /0 de 2 encargos concluídos/);
  assert.match(html, /1 de 1 encargos concluídos/);
  assert.match(html, /Progresso registrado do capítulo: 12%/);
  assert.match(html, /Referência indisponível/);
  assert.doesNotMatch(html, /href="[^"]*task%3Alost/);
  assert.doesNotMatch(markup({ ...trail, archived: true }), /Continuar capítulo/);
  assert.match(markup({ ...trail, chapters: [] }), /Organize esta obra em capítulos/);
});
