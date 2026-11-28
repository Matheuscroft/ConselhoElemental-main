import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const folha = loadComponent('src/components/rituals/RitualCreateSheet.tsx');
const { ESFORCOS, DURACOES } = loadComponent('src/components/cycles/CycleCreationWizard.tsx');
const fonteSheet = ler('src/components/rituals/RitualCreateSheet.tsx');
const cssSheet = semComentarios(ler('src/components/rituals/ritual-create-sheet.css'));
const rituais = ler('src/pages/Rituais.tsx');

const areas = [{ id: 'area-saude', name: 'Exercício Físico', elementId: 'terra' }, { id: 'area-emocoes', name: 'Emoções', elementId: 'agua' }];
const noop = () => {};
const render = (props = {}) => renderToStaticMarkup(React.createElement(folha.RitualCreateSheet, {
  name: '', onNameChange: noop, areas, elemento: 'terra', areaId: null, onElemento: noop, onArea: noop,
  esforco: 1, onEsforco: noop, minutos: 0, onMinutos: noop, onSubmit: noop, onCancel: noop, ...props,
}));

test('a folha do ritual tem 3 etapas (O quê, Elemento, Valor) e UMA ação dourada', () => {
  const html = render({ name: 'Organizar a mesa' });
  assert.match(html, /class="cr-folha"[^>]*data-tipo="ritual"/);
  assert.equal((html.match(/<li data-estado=/g) ?? []).length, 3);
  ['O quê', 'Elemento', 'Valor'].forEach((rotulo) => assert.match(html, new RegExp(`<span>${rotulo}</span>`)));
  assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1);
  assert.match(html, /data-tipo="primario"[^>]*>Continuar</);
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
  assert.match(html, /O que você vai fazer\?/);
  assert.match(html, /Criar só com o nome/);
  // sem nome o primário fica apagado e o rodapé explica
  assert.match(render(), /data-tipo="primario" disabled=""/);
  assert.match(render(), /Dê um nome para continuar/);
  // sem escolher elemento a raiz mostra o anel das quatro cores, mesmo com Terra guardada pelo chamador
  assert.doesNotMatch(html, /data-elemento=/);
  // as etapas do código: elemento sem botão de confirmar, valor com a ação final
  assert.match(fonteSheet, /id: 'que'/); assert.match(fonteSheet, /id: 'elemento'/); assert.match(fonteSheet, /id: 'valor'/);
  assert.match(fonteSheet, /semConfirmar/);
  assert.match(fonteSheet, /acaoFinal="Criar ritual"/);
  assert.match(fonteSheet, /Continuar com \$\{ELEMENTS\[alvo\]\.name\}/);
});

test('as sugestões de ritual são as cinco aprovadas, cada uma com o seu elemento', () => {
  assert.deepEqual(folha.SUGESTOES_DE_RITUAL.map((s) => [s.texto, s.elemento]), [
    ['Beber um copo d\'água e alongar o corpo', 'terra'],
    ['Escrever a tarefa mais importante de hoje', 'fogo'],
    ['Mandar uma mensagem para alguém querido', 'agua'],
    ['Ler uma página de algo que você quer aprender', 'ar'],
    ['Organizar a mesa', 'terra'],
  ]);
  const html = render();
  assert.equal((html.match(/class="cr-carta"/g) ?? []).length, 5);
  assert.match(html, /--carta-cor:#8bcee3/);
});

test('a escala de esforço e tempo é a mesma de antes (só o visual muda)', () => {
  assert.deepEqual(ESFORCOS.map((e) => [e.pontos, e.nome]), [[1, 'Leve'], [3, 'Médio'], [5, 'Intenso']]);
  assert.deepEqual([...DURACOES], [0, 5, 15, 30, 60]);
});

test('o resumo do rodapé conta o que será criado', () => {
  assert.equal(folha.resumoDoRitual({ nome: 'Organizar a mesa', elemento: 'terra', area: 'Casa', esforco: 3, minutos: 15 }), 'Organizar a mesa · Terra · Casa · Médio · 15 min');
  assert.equal(folha.resumoDoRitual({ nome: 'X', elemento: null, esforco: 1, minutos: 0 }), 'X');
});

test('o que o ritual grava é idêntico: o comando da página não mudou e entrega os mesmos valores ao addTask', () => {
  const m = rituais.match(/const handleQuickCreate = \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(m, 'handleQuickCreate continua na página');
  const corpo = m[1];
  const chamadas = [];
  const estado = [];
  const set = (nome) => (v) => estado.push([nome, v]);
  const exec = (entrada) => {
    chamadas.length = 0;
    new Function('quickCreateName', 'quickAreaId', 'allAreasForEdit', 'quickEffort', 'quickElement', 'quickMinutes', 'addTask', 'setQuickCreateName', 'setQuickAreaId', 'setQuickEffort', 'setQuickMinutes', 'setShowQuickCreate', corpo)(
      entrada.nome, entrada.areaId, areas, entrada.esforco, entrada.elemento, entrada.minutos, (c) => chamadas.push(c),
      set('nome'), set('area'), set('esforco'), set('minutos'), set('aberto'));
    return JSON.parse(JSON.stringify(chamadas));
  };
  // entradas fixas e o objeto que o código ANTERIOR entregava
  assert.deepEqual(exec({ nome: '  Organizar a mesa ', areaId: null, esforco: 1, elemento: 'terra', minutos: 0 }),
    [{ title: 'Organizar a mesa', areaPrimaryId: null, baseValue: 1, elementId: 'terra', plannedTimeMinutes: null }]);
  assert.deepEqual(exec({ nome: 'Meditar', areaId: 'area-emocoes', esforco: 3, elemento: 'terra', minutos: 15 }),
    [{ title: 'Meditar', areaId: 'area-emocoes', areaPrimaryId: 'area-emocoes', baseValue: 3, elementId: 'agua', plannedTimeMinutes: 15 }]);
  assert.deepEqual(exec({ nome: 'Escrever', areaId: null, esforco: 5, elemento: 'fogo', minutos: 60 }),
    [{ title: 'Escrever', areaPrimaryId: null, baseValue: 5, elementId: 'fogo', plannedTimeMinutes: 60 }]);
  assert.deepEqual(exec({ nome: '   ', areaId: null, esforco: 1, elemento: 'terra', minutos: 0 }), [], 'sem nome nada é criado');
  // a folha não cria nada por si: só entrega valores pelos callbacks do chamador
  assert.doesNotMatch(fonteSheet, /useTaskStore|addTask|useStore/);
  // a página ainda passa à folha os mesmos controles, e o contêiner passou a bottom sheet pela classe
  assert.match(rituais, /<RitualCreateSheet name=\{quickCreateName\}/);
  assert.match(rituais, /className="cycle-dialog cycle-composer-dialog cr-dialogo" aria-labelledby="ritual-create-title"/);
  assert.match(rituais, /onElemento=\{\(elemento\) => \{ setQuickElement\(elemento \?\? 'terra'\); setQuickAreaId\(null\); \}\}/);
});

test('a folha do ritual não traz vidro, tamanho de fonte nem duração escritos à mão', () => {
  for (const fonte of [cssSheet, semComentarios(fonteSheet)]) {
    assert.doesNotMatch(fonte, /backdrop-filter/);
    assert.doesNotMatch(fonte, /font-size:\s*[\d.]+(px|rem|em)/);
    assert.doesNotMatch(fonte, /font:\s*[^;]*\d+(px|rem)/);
    assert.doesNotMatch(fonte, /\b\d+(\.\d+)?m?s\b(?=\s*(var|ease|cubic|;|\)))/);
  }
  assert.match(cssSheet, /font-size: var\(--ds-text-small\)/);
});
