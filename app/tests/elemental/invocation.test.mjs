import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

const { InvocationChoices, INVOCATION_TYPES } = loadComponent('src/components/invocation/InvocationChoices.tsx');

test('invocation choices preserve all five entity identities with a single native selection', () => {
  assert.deepEqual(INVOCATION_TYPES.map(type => type.id), ['ACTION', 'HABIT', 'QUEST', 'PROJECT', 'DRAFT']);
  for (const choice of INVOCATION_TYPES) {
    const html = renderToStaticMarkup(React.createElement(InvocationChoices, { value: choice.id, onChange: () => {} }));
    assert.equal((html.match(/type="radio"/g) ?? []).length, 5);
    assert.equal((html.match(/checked=""/g) ?? []).length, 1);
    assert.match(html, new RegExp(`checked="" value="${choice.id}"`));
    assert.match(html, /<legend[^>]*>O que deseja invocar\?/);
    assert.doesNotMatch(html, /\+1.2 pts|\+5 pts|📜|🔄|🗺️|🏗️|📝/);
  }
});

test('selecting an invocation delegates only the selected type and does not create an entity', () => {
  const selected = [];
  const tree = InvocationChoices({ value: 'ACTION', onChange: value => selected.push(value) });
  const labels = tree.props.children[1];
  for (const label of labels) label.props.children[0].props.onChange();
  assert.deepEqual(selected, ['ACTION', 'HABIT', 'QUEST', 'PROJECT', 'DRAFT']);
});

test('the five doors are brass medallions with a name and what each is for, still one native radio each', () => {
  const html = renderToStaticMarkup(React.createElement(InvocationChoices, { value: 'HABIT', onChange: () => {} }));
  assert.equal((html.match(/class="invocation-choice"/g) ?? []).length, 5);
  assert.equal((html.match(/class="ds-medalhao invocation-choice-sigil"/g) ?? []).length, 5);
  assert.equal((html.match(/data-ativo=""/g) ?? []).length, 1, 'only the chosen door is lit');
  for (const choice of INVOCATION_TYPES) {
    assert.ok(html.includes(`<strong>${choice.name}</strong>`));
    assert.ok(html.includes(`id="invocation-example-${choice.id}"`), 'the example stays as the description of the radio');
  }
});

test('the steps are the three of the Creation Sheet, with the same markers the old progress had', () => {
  const { FolhaDeCriacao } = loadComponent('src/components/criacao/FolhaDeCriacao.tsx');
  const etapas = ['Escolher', 'Dar forma', 'Revisar'].map((rotulo, i) => ({ id: `e${i}`, rotulo, pergunta: rotulo, pronta: true, conteudo: null }));
  for (const step of [0, 1, 2]) {
    const html = renderToStaticMarkup(React.createElement(FolhaDeCriacao, { tipo: 'invocar', modo: 'pagina', etapas, elemento: null, cabeca: { nome: 'Invocar' }, resumo: '', acaoFinal: 'Invocar', onConcluir: () => {}, onCancelar: () => {}, etapaInicial: step }));
    assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
    assert.equal((html.match(/data-complete="true"/g) ?? []).length, step);
    for (const label of ['Escolher', 'Dar forma', 'Revisar']) assert.ok(html.includes(`<span>${label}</span>`));
    assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1);
  }
});
