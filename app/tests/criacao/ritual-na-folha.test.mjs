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

test('a folha do ritual tem 3 etapas (O quê, Área, Valor) e UMA ação dourada', () => {
  const html = render({ name: 'Organizar a mesa' });
  assert.match(html, /class="cr-folha"[^>]*data-tipo="ritual"/);
  assert.equal((html.match(/<li data-estado=/g) ?? []).length, 3);
  ['O quê', 'Área', 'Valor'].forEach((rotulo) => assert.match(html, new RegExp(`<span>${rotulo}</span>`)));
  assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1);
  assert.match(html, /data-tipo="primario"[^>]*>Continuar</);
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
  assert.match(html, /O que você vai fazer\?/);
  assert.match(html, /Criar só com o nome/);
  // sem nome o primário fica apagado e o rodapé explica
  assert.match(render(), /data-tipo="primario" disabled=""/);
  assert.match(render(), /Dê um nome para continuar/);
  // sem área escolhida a raiz mostra o anel das quatro cores, mesmo com Terra guardada pelo chamador
  assert.doesNotMatch(html, /data-elemento=/);
  // com área, o elemento é o dela
  assert.match(render({ name: 'X', areaId: 'area-emocoes' }), /data-elemento="agua"/);
  // as etapas do código: a área (o elemento só filtra), valor com a ação final; pular é ir sem área
  assert.match(fonteSheet, /id: 'que'/); assert.match(fonteSheet, /id: 'elemento'/); assert.match(fonteSheet, /id: 'valor'/);
  assert.match(fonteSheet, /acaoFinal="Criar encargo"/);
  assert.match(fonteSheet, /Continuar com \$\{area\.name\}/);
  assert.match(fonteSheet, /'Continuar sem área'/);
  assert.match(fonteSheet, /'Sem área: vai sem categoria'/);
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

test('o que o ritual grava: o comando da página entrega ao addTask a área, a subárea e o elemento da área', () => {
  const m = rituais.match(/const handleQuickCreate = \(\) => \{([\s\S]*?)\n  \};/);
  assert.ok(m, 'handleQuickCreate continua na página');
  const corpo = m[1];
  const chamadas = [];
  const estado = [];
  const set = (nome) => (v) => estado.push([nome, v]);
  const exec = (entrada) => {
    chamadas.length = 0;
    new Function('quickCreateName', 'quickAreaId', 'quickSubareaId', 'allAreasForEdit', 'quickEffort', 'quickElement', 'quickMinutes', 'addTask', 'setQuickCreateName', 'setQuickAreaId', 'setQuickSubareaId', 'setQuickEffort', 'setQuickMinutes', 'setShowQuickCreate', 'intencaoNova', corpo)(
      entrada.nome, entrada.areaId, entrada.subareaId ?? null, areas, entrada.esforco, entrada.elemento, entrada.minutos, (c) => chamadas.push(c),
      set('nome'), set('area'), set('subarea'), set('esforco'), set('minutos'), set('aberto'), { gravar() {} });
    return JSON.parse(JSON.stringify(chamadas));
  };
  // entradas fixas e o objeto que o código ANTERIOR entregava
  assert.deepEqual(exec({ nome: '  Organizar a mesa ', areaId: null, esforco: 1, elemento: 'terra', minutos: 0 }),
    [{ title: 'Organizar a mesa', areaId: null, baseValue: 1, elementId: 'terra', plannedTimeMinutes: null }]);
  assert.deepEqual(exec({ nome: 'Meditar', areaId: 'area-emocoes', esforco: 3, elemento: 'terra', minutos: 15 }),
    [{ title: 'Meditar', areaId: 'area-emocoes', baseValue: 3, elementId: 'agua', plannedTimeMinutes: 15 }]);
  // desde 10/12/2026 (Matheus) um elemento sem área não decide nada: sem área vai sem categoria, sob Terra
  assert.deepEqual(exec({ nome: 'Escrever', areaId: null, esforco: 5, elemento: 'fogo', minutos: 60 }),
    [{ title: 'Escrever', areaId: null, baseValue: 5, elementId: 'terra', plannedTimeMinutes: 60 }]);
  assert.deepEqual(exec({ nome: 'Meditar', areaId: 'area-emocoes', subareaId: 'sub-respirar', esforco: 1, elemento: 'terra', minutos: 0 }),
    [{ title: 'Meditar', areaId: 'area-emocoes', subareaId: 'sub-respirar', baseValue: 1, elementId: 'agua', plannedTimeMinutes: null }], 'a subárea vai junto');
  assert.deepEqual(exec({ nome: '   ', areaId: null, esforco: 1, elemento: 'terra', minutos: 0 }), [], 'sem nome nada é criado');
  // a folha não cria nada por si: só entrega valores pelos callbacks do chamador
  assert.doesNotMatch(fonteSheet, /useTaskStore|addTask|useStore/);
  // a página ainda passa à folha os mesmos controles, e o contêiner passou a bottom sheet pela classe
  assert.match(rituais, /<RitualCreateSheet name=\{quickCreateName\}/);
  assert.match(rituais, /className="cycle-dialog cycle-composer-dialog cr-dialogo" aria-labelledby="ritual-create-title"/);
  assert.match(rituais, /onArea=\{\(area\) => \{ setQuickAreaId\(area\?\.id \?\? null\); setQuickSubareaId\(null\);/);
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

// ---- lote R5: o Novo encargo maduro (a mesma Folha, só a cabeça, as cartas e o valor mudam) ----
const { CartoesDeValor } = loadComponent('src/components/criacao/CartoesDeValor.tsx');
const { ReguaDeTempo } = loadComponent('src/components/criacao/ReguaDeTempo.tsx');
const { LequeDeCartas } = loadComponent('src/components/criacao/LequeDeCartas.tsx');
const { FolhaDeCriacao } = loadComponent('src/components/criacao/FolhaDeCriacao.tsx');
const cssFolha = semComentarios(ler('src/styles/elemental-criacao.css'));

test('a cabeça do ritual é a carta: janela em arco com o selo, título e a meta só na última etapa', () => {
  const html = render({ name: 'Organizar a mesa' });
  assert.match(html, /class="cr-folha"[^>]*data-madura="true"/);
  assert.match(html, /<header class="cr-cabeca cr-previa">/);
  assert.match(html, /class="cr-janela"/);
  assert.doesNotMatch(html, /data-heroi=/, 'a prévia tem 72 px nas três etapas, sem a cabeça gigante');
  assert.doesNotMatch(html, /class="cr-meta"/, 'a meta (tempo e pontos) só chega na etapa 3');
  const etapas = [0, 1, 2].map((i) => ({ id: `e${i}`, rotulo: `E${i}`, pergunta: 'P?', pronta: true, conteudo: null }));
  const ultima = renderToStaticMarkup(React.createElement(FolhaDeCriacao, { tipo: 'ritual', madura: true, etapaInicial: 2, etapas, elemento: 'agua', cabeca: { nome: 'X', meta: 'Médio · 15 min · +3 pts' }, resumo: 'X', acaoFinal: 'Criar encargo', onConcluir: noop, onCancelar: noop }));
  assert.match(ultima, /<p class="cr-meta">Médio · 15 min · \+3 pts<\/p>/);
  assert.match(ultima, /class="cr-anel"/, 'completa, o anel de luz sai do botão');
  assert.equal((ultima.match(/data-tipo="primario"/g) ?? []).length, 1);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(FolhaDeCriacao, { tipo: 'ciclo', etapaInicial: 2, etapas, elemento: null, cabeca: { nome: 'X' }, resumo: 'X', acaoFinal: 'Ok', onConcluir: noop, onCancelar: noop })), /cr-previa|cr-primario|data-madura/, 'os outros fluxos não mudam');
});

test('as sugestões são um leque de cartas e entregam o mesmo valor; a etapa 1 segue com um só primário', () => {
  const html = render();
  assert.match(html, /class="cr-leque"/);
  assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1);
  const toques = [];
  const el = LequeDeCartas({ titulo: 'T', cartas: folha.SUGESTOES_DE_RITUAL.map((s) => ({ chave: s.texto, texto: s.texto, elemento: s.elemento, valor: s })), ativa: 'Organizar a mesa', onEscolher: (v) => toques.push(v.texto) });
  const botoes = el.props.children[1].props.children;
  assert.equal(botoes.length, 5);
  botoes.forEach((b) => b.props.onClick());
  assert.deepEqual(toques, folha.SUGESTOES_DE_RITUAL.map((s) => s.texto));
  assert.equal(botoes[4].props['aria-pressed'], true);
  assert.match(cssFolha, /\.cr-leque/);
  assert.match(cssFolha, /inline-size: 96px; block-size: 128px/);
});

test('esforço em runas e tempo com leitura gravam exatamente os mesmos valores de antes', () => {
  const pontos = []; const minutos = [];
  const opcoes = ESFORCOS.map((e) => ({ valor: e.pontos, nome: e.nome, dica: e.dica }));
  const runas = CartoesDeValor({ opcoes, valor: 3, onChange: (v) => pontos.push(v), rotulo: 'Esforço', variante: 'runas' });
  const html = renderToStaticMarkup(runas);
  assert.equal((html.match(/class="cr-runas"/g) ?? []).length, 3);
  assert.equal((html.match(/data-aceso="true"/g) ?? []).length, 6, '1 + 2 + 3 losangos acesos');
  ['+1 pts', '+3 pts', '+5 pts'].forEach((t) => assert.match(html, new RegExp(t.replace('+', '\\+'))));
  runas.props.children.forEach((b) => b.props.onClick());
  assert.deepEqual(pontos, [1, 3, 5]);
  const nos = DURACOES.map((d) => (d === 0 ? { valor: d, rotulo: 'Sem', nome: 'Sem tempo' } : { valor: d, rotulo: `${d} min` }));
  const regua = ReguaDeTempo({ nos, valor: 15, onChange: (v) => minutos.push(v), rotulo: 'Tempo', leitura: true });
  assert.match(renderToStaticMarkup(regua), /class="cr-regua-leitura"[^>]*>15 min</);
  regua.props.children[1].props.children.forEach((b) => b.props.onClick());
  assert.deepEqual(minutos, [0, 5, 15, 30, 60]);
  // a Invocação e o Ciclo seguem com as chamas e a régua simples
  assert.match(renderToStaticMarkup(CartoesDeValor({ opcoes, valor: 1, onChange: noop, rotulo: 'E' })), /class="cr-chama"/);
  assert.doesNotMatch(renderToStaticMarkup(ReguaDeTempo({ nos, valor: 0, onChange: noop, rotulo: 'T' })), /cr-regua-leitura/);
});

test('o selar da confirmação só usa os batimentos: nada de blur, fonte ou duração escritos à mão, e o movimento reduzido apaga', () => {
  for (const arquivo of ['LequeDeCartas', 'FolhaDeCriacao', 'CartoesDeValor', 'ReguaDeTempo']) {
    const fonte = semComentarios(ler(`src/components/criacao/${arquivo}.tsx`));
    assert.doesNotMatch(fonte, /backdropFilter|backdrop-filter|fontSize|font-size|\bduration:\s*\d|setTimeout\([^)]*,\s*\d/, arquivo);
  }
  assert.match(ler('src/components/criacao/FolhaDeCriacao.tsx'), /setTimeout\(onConcluir, DURATION\.settle\)/);
  assert.match(ler('src/components/criacao/FolhaDeCriacao.tsx'), /if \(!madura \|\| reduzido\) \{ onConcluir\(\); return; \}/);
  const reduzido = cssFolha.slice(cssFolha.indexOf('@media (prefers-reduced-motion: reduce)'));
  for (const classe of ['.cr-anel', '.cr-previa[data-selando]', '.cr-cartas-secao .cr-leque .cr-carta']) assert.ok(reduzido.includes(classe), `${classe} em movimento reduzido`);
  assert.doesNotMatch(cssFolha, /infinite/);
});
