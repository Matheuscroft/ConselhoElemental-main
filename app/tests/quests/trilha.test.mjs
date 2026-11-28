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

test('trilha.css: raios só 0, 12, 16 e 50%', () => {
  const raios = [...semComentarios.matchAll(/border-radius:\s*([^;]+);/g)].map(m => m[1].trim());
  for (const r of raios) assert.match(r, /^(0|12px|16px|50%)$/);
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

const hub = readFileSync(new URL('../../src/components/quests/QuestHub.tsx', import.meta.url), 'utf8');
const regrasDoPainel = [...semComentarios.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter(m => /tr-painel|quest-step-detail|tr-moldura/.test(m[1]));

test('painel da etapa: o elemento só tinge borda e véu, nunca é o background-color', () => {
  assert.ok(regrasDoPainel.length >= 8);
  for (const [, seletor, corpo] of regrasDoPainel) {
    for (const m of corpo.matchAll(/background(?:-color)?:\s*([^;]+);/g)) {
      if (/^background-color/.test(m[0]) || !/gradient|url|none/.test(m[1])) {
        assert.doesNotMatch(m[1], /--quest-accent|--elem-acento|--elem-tinta/, `${seletor.trim()}: ${m[0]}`);
      }
    }
  }
  assert.doesNotMatch(semComentarios, /\.quest-balao|quest-botao3d/);
});

test('painel da etapa: sem backdrop-filter, sem font-size nem duração literal', () => {
  for (const [, , corpo] of regrasDoPainel) {
    assert.doesNotMatch(corpo, /backdrop-filter|font-size:\s*[\d.]|(?<![\w-])\d*\.?\d+m?s\b/);
  }
  assert.match(semComentarios, /tr-painel-abre var\(--ds-duration-reveal\)/);
});

test('painel da etapa: o detalhe padrão tem exatamente um primário e mantém Detalhes e edição', () => {
  const montar = fn => fn.replace(/\s+/g, ' ');
  const padrao = hub.slice(hub.indexOf("return painel('padrao'"), hub.indexOf('};', hub.indexOf("return painel('padrao'")));
  assert.equal((padrao.match(/data-tipo="primario"/g) ?? []).length, 1);
  assert.match(montar(padrao), /Iniciar etapa/);
  assert.match(padrao, /className="ds-elo".*Detalhes e edição/);
  assert.match(hub, /emAndamento=\{timer\.entityType === 'TASK'/);
  assert.match(hub, /pausado=\{!timer\.isRunning\}/);
  const adicionar = hub.slice(hub.indexOf('Adicionar ritual') - 120, hub.indexOf('Adicionar ritual'));
  assert.match(adicionar, /data-tipo="secundario"/);
  assert.doesNotMatch(hub, /quest-botao3d|quest-balao/);
});

test('botão do painel: placa própria (.tr-iniciar), sem ds-botao no primário, afunda no toque e respeita movimento reduzido', () => {
  assert.match(semComentarios, /\.tr-iniciar:active \.tr-iniciar-placa \{ transform: translateY/);
  assert.match(semComentarios, /prefers-reduced-motion: reduce\)[\s\S]*\.tr-iniciar-placa \{ transition: none; \}/);
  assert.doesNotMatch(hub, /className="ds-botao" data-tipo="primario"/);
  assert.equal((hub.match(/className="tr-iniciar"/g) ?? []).length, 3);
});

test('interação do painel: tocar de novo recolhe, a rolagem é salva e restaurada e Esc fecha', () => {
  assert.match(hub, /if \(aberta === key\) \{\s*setFechada\(true\)/);
  assert.match(hub, /rolagemSalva/);
  assert.match(hub, /event\.key !== 'Escape'/);
  assert.match(hub, /aria-expanded|selectedKey=\{aberta\}/);
});

test('rótulo ao lado do nó: lado oposto ao balanço, sem invadir o fio nem o nó vizinho, em 360 e 390 px (6 a 10 etapas)', () => {
  for (const n of [6, 10]) {
    const live = Array.from({ length: n }, (_, i) => task(`t${i}`));
    const html = render({ live, snap: live });
    const lis = [...html.matchAll(/<li style="([^"]*)" data-estado="[^"]*" data-lado="(esq|dir)"/g)];
    assert.equal(lis.length, n);
    const off = lis.map(m => Number(m[1].match(/--step-offset:(-?\d+)/)[1]));
    for (const largura of [294, 324]) { // largura útil do mapa a 360 e a 390 px
      const swing = Math.min(56, Math.max(28, (largura + 64) * 0.13));
      lis.forEach((m, i) => {
        const cx = largura / 2 + off[i] * swing;
        const lado = m[2];
        if (off[i] > 0) assert.equal(lado, 'esq');
        if (off[i] < 0) assert.equal(lado, 'dir');
        const livre = lado === 'dir' ? largura - (cx + 54) : cx - 54;
        assert.ok(livre >= 90, `etapa ${i + 1} a ${largura}px: só ${livre}px para o rótulo`);
        // o fio vai do centro deste nó ao do vizinho; o rótulo tem de ficar fora desse trecho
        for (const j of [i - 1, i + 1]) {
          if (j < 0 || j >= n) continue;
          const fim = largura / 2 + off[j] * swing;
          const borda = lado === 'dir' ? cx + 54 : cx - 54;
          assert.ok(lado === 'dir' ? borda > Math.max(cx, fim) : borda < Math.min(cx, fim), `etapa ${i + 1}: o rótulo toca o fio`);
        }
      });
    }
  }
});
