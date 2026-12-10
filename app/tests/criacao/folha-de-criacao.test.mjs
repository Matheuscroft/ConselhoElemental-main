import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { FolhaDeCriacao } = loadComponent('src/components/criacao/FolhaDeCriacao.tsx');
const { ListaDeCartas, CartasDeFeitico } = loadComponent('src/components/criacao/CartasDeFeitico.tsx');
const { CartoesDeValor } = loadComponent('src/components/criacao/CartoesDeValor.tsx');
const { ReguaDeTempo } = loadComponent('src/components/criacao/ReguaDeTempo.tsx');
const wizard = loadComponent('src/components/cycles/CycleCreationWizard.tsx');
const { ATALHOS } = loadComponent('src/components/cycles/CycleRhythmPresets.tsx');
const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const css = ler('src/styles/elemental-criacao.css');
const regras = css.replace(/\/\*[\s\S]*?\*\//g, '');

const etapas = [
  { id: 'a', rotulo: 'O quê', pergunta: 'O que?', pronta: true, conteudo: React.createElement('p', null, 'um') },
  { id: 'b', rotulo: 'Elemento', pergunta: 'Qual?', pronta: true, conteudo: React.createElement('p', null, 'dois') },
  { id: 'c', rotulo: 'Ritmo', pergunta: 'Quando?', pronta: true, conteudo: React.createElement('p', null, 'tres') },
];
const folha = (props) => renderToStaticMarkup(React.createElement(FolhaDeCriacao, {
  tipo: 'ciclo', etapas, elemento: 'agua', cabeca: { nome: 'Meditar', meta: 'A partir de hoje' }, resumo: 'Meditar · Água', acaoFinal: 'Conjurar ciclo',
  onConcluir() {}, onCancelar() {}, ...props,
}));

test('a folha tem cabeçalho com título, indicador de etapas e rodapé com UMA ação primária, em todas as etapas', () => {
  etapas.forEach((e, i) => {
    const html = folha({ etapaInicial: i });
    assert.match(html, /<strong class="cr-nome">Meditar<\/strong>/);
    assert.match(html, /<small class="cr-kicker">Novo ciclo · Água<\/small>/);
    assert.match(html, /<ol class="cr-passos" aria-label="Passos da criação">/);
    assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1, 'um passo atual');
    assert.equal((html.match(/data-complete="true"/g) ?? []).length, i, 'os passos feitos');
    assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1, 'uma única ação dourada');
    assert.match(html, /<footer class="cr-pe">/);
    assert.match(html, new RegExp(`id="cr-pergunta-${e.id}"`));
    assert.match(html, /class="ds-filete"/);
  });
  assert.match(folha({ etapaInicial: 2 }), /data-tipo="primario"[^>]*>Conjurar ciclo</);
  assert.match(folha({ etapaInicial: 0, rotuloContinuar: () => 'Continuar com Água' }), /data-tipo="primario"[^>]*>Continuar com Água</);
  assert.match(folha({ etapaInicial: 0 }), /data-tipo="secundario"[^>]*>Cancelar</);
  assert.match(folha({ etapaInicial: 1 }), /data-tipo="secundario"[^>]*>Voltar</);
});

test('o wash do elemento entra em todas as etapas; sem elemento a raiz marca o anel das quatro cores', () => {
  etapas.forEach((_, i) => {
    const com = folha({ etapaInicial: i });
    assert.match(com, /class="cr-folha"[^>]*data-elemento="agua"/);
    assert.match(com, /--cr-cor:#8bcee3/);
    assert.match(com, /class="cr-wash"/);
    const sem = folha({ etapaInicial: i, elemento: null });
    assert.doesNotMatch(sem, /data-elemento=/);
    assert.match(sem, /class="cr-wash"/);
    assert.match(sem, /class="cr-selo-neutro"/);
  });
  // the step can override the element (the element step shows the one in view)
  const html = folha({ etapaInicial: 1, elemento: null, etapas: etapas.map((e, i) => (i === 1 ? { ...e, elemento: 'fogo' } : e)) });
  assert.match(html, /data-elemento="fogo"/);
  assert.match(html, /Novo ciclo · Fogo/);
});

test('o erro fica no rodapé e o primário se apaga quando a etapa não está pronta', () => {
  const html = folha({ etapaInicial: 0, erro: React.createElement('p', { role: 'alert' }, 'Falhou'), etapas: etapas.map((e) => ({ ...e, pronta: false })) });
  assert.match(html, /<footer class="cr-pe"><div class="cr-erro"><p role="alert">Falhou<\/p><\/div>/);
  assert.match(html, /<button type="submit" class="ds-botao" data-tipo="primario" disabled="">/);
});

test('o CSS da folha obedece o sistema: sem blur, sem tamanho literal, durações e raios por regra', () => {
  assert.equal(css.includes('backdrop-filter'), false);
  assert.equal(/backdrop-blur/.test(css), false);
  for (const [, valor] of regras.matchAll(/font-size:\s*([^;}]+)/g)) assert.match(valor.trim(), /^var\(--ds-(text|fluid)-[a-z-]+\)$/, `font-size "${valor}"`);
  assert.equal(/(^|[\s;{])font:/.test(regras), false, 'sem a abreviação font:');
  assert.equal(/\d(ms|s)\b/.test(regras.replace(/\bvar\(--ds-duration-[a-z]+\)/g, '')), false, 'sem duração literal');
  for (const [, declaracao] of regras.matchAll(/border-radius:\s*([^;}]+)/g)) {
    for (const parte of declaracao.trim().split(/\s+/)) assert.ok(['0', 'inherit', '50%', '12px', '16px'].includes(parte), `raio "${declaracao}"`);
  }
  const sem = (regras.match(/(?<!-webkit-)\bmask-image:/g) ?? []).length;
  assert.equal(sem, (regras.match(/-webkit-mask-image:/g) ?? []).length, 'mask-image sempre com o par -webkit-');
  // every keyframes that moves is neutralised under reduced motion; the sheet only fades
  const reduzido = regras.slice(regras.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.ok(reduzido.includes('cr-aparece') && reduzido.includes('cr-some'));
  assert.match(reduzido, /\.cr-wash::after[^{]*\{[^}]*animation:\s*none/);
  // only transform and opacity move: no layout property inside a keyframe
  for (const [, nome, corpo] of regras.matchAll(/@keyframes\s+([a-z-]+)\s*\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) {
    for (const [, prop] of corpo.matchAll(/([a-z-]+):/g)) assert.ok(['opacity', 'transform'].includes(prop), `${nome} anima ${prop}`);
  }
  // the components write no font size or duration of their own
  for (const arquivo of ['FolhaDeCriacao', 'CartasDeFeitico', 'CartoesDeValor', 'ReguaDeTempo']) {
    const fonte = ler(`src/components/criacao/${arquivo}.tsx`);
    assert.equal(/fontSize|font-size|backdropFilter|\bduration:\s*\d/.test(fonte), false, arquivo);
  }
});

// ---- the values the cycle hands to its caller are the ones it always handed ----

/** Every <button> under a React element, expanding the pure components (the ones without state). */
function botoes(no, achados = []) {
  if (no == null || typeof no === 'boolean' || typeof no === 'string' || typeof no === 'number') return achados;
  if (Array.isArray(no)) { no.forEach((filho) => botoes(filho, achados)); return achados; }
  if (typeof no.type === 'function') {
    if (no.type === CartasDeFeitico) return botoes(React.createElement(ListaDeCartas, { cartas: no.props.cartas, ativa: no.props.ativa, aberta: false, onEscolher: no.props.onEscolher }), achados);
    if (no.type === ListaDeCartas || no.type === CartoesDeValor || no.type === ReguaDeTempo) return botoes(no.type(no.props), achados);
    return achados;
  }
  if (no.type === 'button') achados.push(no.props);
  return botoes(no.props?.children, achados);
}
const texto = (no) => (typeof no === 'string' || typeof no === 'number' ? String(no) : Array.isArray(no) ? no.map(texto).join('') : no?.props ? texto(no.props.children) : '');

const AREAS = [
  { id: 'area-leitura', elementId: 'ar' }, { id: 'area-saude', elementId: 'terra' }, { id: 'area-emocoes', elementId: 'agua' },
  { id: 'area-nutricao', elementId: 'terra' }, { id: 'area-estudos', elementId: 'ar' },
];

test('esforço, tempo, ritmo e sugestões entregam exatamente os mesmos valores de antes', () => {
  assert.deepEqual(wizard.ESFORCOS.map((e) => [e.pontos, e.nome]), [[1, 'Leve'], [3, 'Médio'], [5, 'Intenso']]);
  assert.deepEqual([...wizard.DURACOES], [0, 5, 15, 30, 60]);

  const chamadas = { esforco: [], minutos: [], ritmo: [], sugestao: [], personalizar: [] };
  const passo3 = wizard.conteudoDoRitmo({
    ritmo: ATALHOS[0].valor, onRitmo: (v) => chamadas.ritmo.push(v), editor: null, personalizar: false, onPersonalizar: (v) => chamadas.personalizar.push(v),
    esforco: 1, onEsforco: (v) => chamadas.esforco.push(v), minutos: 0, onMinutos: (v) => chamadas.minutos.push(v),
  });
  const todos = botoes(passo3);
  const por = (rotulo) => todos.filter((b) => (b['aria-label'] ?? texto(b.children)).includes(rotulo));
  for (const nome of ['Leve', 'Médio', 'Intenso']) por(nome)[0].onClick();
  assert.deepEqual(chamadas.esforco, [1, 3, 5]);
  for (const nome of ['Sem tempo', '5 min', '15 min', '30 min', '1 h']) por(nome)[0].onClick();
  assert.deepEqual(chamadas.minutos, [0, 5, 15, 30, 60]);
  for (const nome of ['Todo dia', 'Dias úteis', 'Sáb e dom']) por(nome)[0].onClick();
  assert.deepEqual(chamadas.ritmo, [
    { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } },
    { type: 'WEEKLY', config: { daysOfWeek: [1, 2, 3, 4, 5] } },
    { type: 'WEEKLY', config: { daysOfWeek: [0, 6] } },
  ]);
  assert.deepEqual(chamadas.personalizar, [false, false, false], 'escolher um ritmo fecha a agenda completa');

  const passo1 = wizard.conteudoDoQue({ name: '', onNameChange() {}, areas: AREAS, onSugestao: (s) => chamadas.sugestao.push(s) });
  const cartas = botoes(passo1).filter((b) => b.className === 'cr-carta');
  cartas.forEach((b) => b.onClick());
  assert.deepEqual(chamadas.sugestao, [
    { texto: 'Ler 20 minutos', areaId: 'area-leitura' }, { texto: 'Treinar', areaId: 'area-saude' }, { texto: 'Meditar', areaId: 'area-emocoes' },
    { texto: 'Beber água', areaId: 'area-nutricao' }, { texto: 'Estudar', areaId: 'area-estudos' },
  ]);
});

test('a frase do rodapé e as bordas das cartas dizem o que será gravado', () => {
  assert.equal(wizard.resumoDoCiclo({ nome: 'Meditar', elemento: 'agua', area: 'Emoções', agendaResumo: 'Todo dia', esforco: 3, minutos: 15 }), 'Meditar · Água · Emoções · Todo dia · Médio · 15 min');
  assert.equal(wizard.resumoDoCiclo({ nome: 'Meditar', elemento: null, agendaResumo: 'Todo dia', esforco: 1, minutos: 0 }), 'Meditar · Todo dia', 'leve e sem tempo não entram');
  const html = renderToStaticMarkup(React.createElement(ListaDeCartas, { cartas: [{ chave: 'Treinar', texto: 'Treinar', areaId: 'area-saude', elemento: 'terra', valor: 1 }], ativa: 'Treinar', aberta: false, onEscolher() {} }));
  assert.match(html, /--carta-cor:#a3ce9b/);
  assert.match(html, /data-ativa="true"/);
});

test('Ciclos.tsx só ganhou a classe do contêiner e o assistente antigo saiu', () => {
  const ciclos = ler('src/pages/Ciclos.tsx');
  assert.equal((ciclos.match(/cycle-composer-dialog cr-dialogo/g) ?? []).length, 1);
  assert.match(ler('src/components/cycles/CycleCreationWizard.tsx'), /FolhaDeCriacao/);
  assert.equal(/ciclos-assistente|ciclo-assistente/.test(ler('src/components/cycles/CycleCreationWizard.tsx')), false);
});

test('com a Folha de Criação aberta, o mini-player do cronômetro sai da frente dos botões do rodapé', () => {
  // the mini-player floats where the sheet's Continue/Invocar buttons are; it steps aside while a sheet is open (the clock keeps running)
  const css = ler('src/components/elemental/elemental-timer.css');
  assert.match(css, /body:has\(\.cr-folha\) \.active-timer-bar\.foco-mini \{ display: none; \}/);
});
