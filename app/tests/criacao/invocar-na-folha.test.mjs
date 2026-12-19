import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import ts from 'typescript';
import { loadComponent } from '../elemental/load-component.mjs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ler = (f) => readFileSync(resolve(root, f), 'utf8');
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const nodeRequire = createRequire(new URL('../../package.json', import.meta.url));

const payload = loadComponent('src/components/invocation/invocation-payload.ts');
const recurrence = loadComponent('src/lib/temporal/recurrence.ts');
const { AREAS } = loadComponent('src/constants/index.ts');
const fontePagina = ler('src/pages/Invocar.tsx');
const cssInvocacao = ler('src/components/invocation/invocation.css');

// ---------- the page, rendered for real on the Creation Sheet (store, router, layout and the two heavy pickers are doubles) ----------
const estado = { tasks: [], habits: [], quests: [], projects: [], drafts: [] };
const useAppStore = Object.assign((seletor) => (seletor ? seletor(estado) : estado), { getState: () => estado });
const marcador = (nome) => () => React.createElement('div', { 'data-duplo': nome });
function carregarPagina() {
  const modulo = { exports: {} };
  const saida = ts.transpileModule(ler('src/pages/Invocar.tsx'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  const requisitar = (id) => {
    if (id.endsWith('.css')) return {};
    if (id === '@/stores/appStore') return { useAppStore };
    if (id === '@/components/layout') return { AppLayout: ({ children }) => React.createElement('div', { 'data-layout': '' }, children) };
    if (id === 'react-router-dom') return { useNavigate: () => () => {}, useLocation: () => ({ state: null }), Link: 'a' };
    if (id === '@/lib/supabase') return { isSupabaseAuthEnabled: false, supabase: null };
    if (id === '@/components/cycles/CycleCategoryPicker') return { CycleCategoryPicker: marcador('seletor-de-elemento-e-area') };
    if (id === '@/components/cycles/RecurrenceEditor') return { RecurrenceEditor: marcador('agenda') };
    if (!id.startsWith('@/')) return nodeRequire(id);
    const alvo = resolve(root, 'src', id.slice(2));
    const arquivo = [`${alvo}.tsx`, `${alvo}.ts`, resolve(alvo, 'index.ts'), resolve(alvo, 'index.tsx')].find((c) => existsSync(c) && statSync(c).isFile());
    if (!arquivo) throw new Error(`Missing import ${id}`);
    return loadComponent(arquivo.slice(root.length));
  };
  new Function('require', 'module', 'exports', saida)(requisitar, modulo, modulo.exports);
  return modulo.exports.Invocar;
}
const Invocar = carregarPagina();
const pagina = (tipoInicial, etapaInicial) => renderToStaticMarkup(React.createElement(Invocar, { tipoInicial, etapaInicial }));
const TIPOS = ['ACTION', 'HABIT', 'QUEST', 'PROJECT', 'DRAFT'];
const ROTULOS = ['Escolher', 'Dar forma', 'Revisar'];

test('o Invocar é a Folha em modo página: três etapas, cabeça com Selo, passos em losango e UMA ação dourada por etapa', () => {
  for (const tipo of TIPOS) {
    for (const etapa of [0, 1, 2]) {
      const html = pagina(tipo, etapa);
      assert.match(html, /class="cr-folha"[^>]*data-tipo="invocar"[^>]*data-modo="pagina"/, `${tipo} etapa ${etapa + 1}: Folha em modo página`);
      assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1, `${tipo} etapa ${etapa + 1}: uma única ação dourada`);
      assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
      assert.equal((html.match(/data-complete="true"/g) ?? []).length, etapa);
      ROTULOS.forEach((r) => assert.ok(html.includes(`<span>${r}</span>`), `rótulo ${r}`));
      assert.match(html, /<header class="cr-cabeca">/);
      assert.match(html, /<ol class="cr-passos" aria-label="Etapas da invocação">/);
      assert.match(html, /<footer class="cr-pe">/);
      assert.match(html, /Criar encargo, ciclo ou trilha|class="cr-meta"/);
    }
  }
  const rotulosPrimarios = (tipo, etapa) => pagina(tipo, etapa).match(/data-tipo="primario"[^>]*>([^<]*)</)[1];
  assert.equal(rotulosPrimarios('HABIT', 0), 'Continuar com Ciclo');
  assert.equal(rotulosPrimarios('PROJECT', 0), 'Continuar com Grande Obra');
  assert.equal(rotulosPrimarios('ACTION', 1), 'Continuar');
  assert.equal(rotulosPrimarios('ACTION', 2), 'Invocar');
});

test('a etapa Escolher é a lista das cinco portas (rádio nativo) e a cabeça fica neutra, com o anel das quatro cores', () => {
  const html = pagina('QUEST', 0);
  assert.equal((html.match(/type="radio"/g) ?? []).length, 5);
  assert.equal((html.match(/checked=""/g) ?? []).length, 1);
  assert.match(html, /<legend class="sr-only">O que deseja invocar\?/);
  assert.equal((html.match(/class="ds-medalhao invocation-choice-sigil"/g) ?? []).length, 5);
  for (const nome of ['Encargo', 'Ciclo', 'Jornada', 'Grande Obra', 'Rascunho']) assert.ok(html.includes(`<strong>${nome}</strong>`));
  assert.match(html, /class="cr-selo-neutro"/, 'sem elemento a cabeça mostra o anel');
  assert.doesNotMatch(html, /data-elemento=/);
  // nada de formulário cru, select nativo nem cartão genérico
  assert.doesNotMatch(html, /<select|Nome do item/);
});

test('a etapa Dar forma deixa de ser formulário cru: campo principal por tipo, detalhes recolhidos, elemento e área na Folha', () => {
  const exemplos = { ACTION: 'Ex.: Ler o capítulo 3', HABIT: 'Ex.: Meditar 10 minutos', QUEST: 'Ex.: Correr minha primeira 5 km', PROJECT: 'Ex.: Reformar a casa', DRAFT: 'Ex.: Ideia para o aniversário' };
  for (const tipo of TIPOS) {
    const html = pagina(tipo, 1);
    assert.match(html, /<label class="cr-campo" for="invocar-title">/);
    assert.ok(html.includes(`placeholder="${exemplos[tipo]}"`), `${tipo}: exemplo real no campo`);
    assert.doesNotMatch(html, /Nome do item|Sem categoria|<select/);
    if (tipo === 'DRAFT') {
      assert.doesNotMatch(html, /seletor-de-elemento-e-area/, 'o rascunho não tem elemento nem área');
      assert.match(html, /<textarea id="invocar-description"/);
      assert.match(html, /Sugerir título e descrição/);
      assert.match(html, /class="cr-selo-neutro"/);
    } else {
      assert.match(html, /seletor-de-elemento-e-area/);
      assert.match(html, /Acrescentar detalhes/);
      assert.doesNotMatch(html, /<textarea id="invocar-description"/);
      assert.doesNotMatch(html, /data-elemento=/, 'sem área escolhida não há elemento: a cabeça mostra o anel das quatro cores');
    }
  }
});

test('a etapa Revisar usa cartões de valor (5 níveis), régua de tempo, data e o pergaminho, conforme o tipo', () => {
  const acao = pagina('ACTION', 2);
  assert.equal((acao.match(/class="cr-valor"/g) ?? []).length, 5);
  for (const nome of ['Automático', 'Leve', 'Moderado', 'Forte', 'Muito Alta']) assert.ok(acao.includes(`<strong>${nome}</strong>`));
  for (const dica of ['×1<', '×1,2<', '×1,5<', '×2<', '×2,8<']) assert.ok(acao.includes(dica), `dica ${dica}`);
  assert.match(acao, /class="cr-regua"/);
  assert.equal((acao.match(/<button type="button" aria-pressed/g) ?? []).length >= 6, true);
  assert.match(acao, /id="invocar-time" type="range"[^>]*min="5"[^>]*max="120"[^>]*step="5"/);
  assert.match(acao, /id="invocar-due" type="button" class="seletor-ficha data-ficha"/);
  assert.match(acao, /Prazo \(opcional\)/);
  assert.match(acao, /class="cr-pergaminho"/);
  assert.match(acao, /Sua invocação/);
  assert.equal((acao.match(/inv-mudar/g) ?? []).length, 3, 'Tipo, Nome e Elemento têm o seu "Mudar"');
  assert.match(acao, /\+1\.2/);

  const ciclo = pagina('HABIT', 2);
  assert.match(ciclo, /data-duplo="agenda"/);
  assert.match(ciclo, /\+10 por dia/);
  assert.doesNotMatch(ciclo, /id="invocar-due"/);

  for (const tipo of ['QUEST', 'PROJECT']) {
    const html = pagina(tipo, 2);
    assert.doesNotMatch(html, /class="cr-valor"/);
    assert.match(html, /Data limite \(opcional\)/);
    assert.match(html, /id="invocar-reward"/);
    assert.match(html, /Agrega \+ bônus XP/);
  }
  const rascunho = pagina('DRAFT', 2);
  assert.doesNotMatch(rascunho, /id="invocar-due"|id="invocar-reward"|class="cr-valor"/);
  assert.match(rascunho, /Nada foi salvo/);
});

// ---------- what is saved: identical to what the page handed to the store before ----------
/**
 * The switch of the old `handleSubmit`, written out by hand, so the plan is compared with a copy and not with itself. Since
 * 10/12/2026 the area is the choice (Matheus): the element is always the area's, and "Sem área" goes without a category
 * under Earth (null on an encargo, 'sem-categoria' on a ciclo, 'area-sem-categoria' on a journey), never into the first
 * area of an element as before.
 */
function antes(entityType, f, areas) {
  const { title, description, area, effortLevel, plannedTime, schedule, dueDate, reward } = f;
  const escolhida = area === 'none' ? undefined : areas.find((a) => a.id === area);
  const elementId = escolhida?.elementId ?? 'terra';
  switch (entityType) {
    case 'ACTION': return ['addTask', { title: title.trim(), dueDate: dueDate || null, description: description.trim(), baseValue: 1, effortLevel, plannedTimeMinutes: plannedTime, areaId: escolhida?.id ?? null, elementId }];
    // `title`, not `name`: the store reads only `title` since e07903c (the old copy froze the "Novo Ciclo" bug).
    case 'HABIT': return ['addHabit', { title: title.trim(), description: description.trim(), areaId: escolhida?.id ?? 'sem-categoria', elementId, plannedTimeMinutes: plannedTime, plannedPoints: effortLevel * 5, recurrenceType: schedule.type, recurrenceConfig: schedule.config }];
    case 'QUEST': return ['addQuest', { title: title.trim(), description: description.trim(), areaId: escolhida?.id ?? 'area-sem-categoria', elementId, status: 'active', dueDate: recurrence.dateFromInput(dueDate), reward: reward || undefined, xpBonus: 50 }];
    case 'PROJECT': return ['addProject', { title: title.trim(), description: description.trim(), areaId: escolhida?.id ?? 'area-sem-categoria', elementId, status: 'active', dueDate: recurrence.dateFromInput(dueDate), reward: reward || undefined, xpBonus: 100 }];
    default: return ['addDraft', title.trim(), description.trim()];
  }
}
const comando = { ACTION: 'addTask', HABIT: 'addHabit', QUEST: 'addQuest', PROJECT: 'addProject', DRAFT: 'addDraft' };
const agora = new Date(2026, 10, 28);
const diario = { type: 'DAILY', config: recurrence.defaultRecurrenceConfig('DAILY', agora) };
const semanal = { type: 'WEEKLY', config: { daysOfWeek: [1, 3] } };
const base = { title: '  Ler o capítulo 3 ', description: ' Com calma. ', element: 'terra', area: 'none', effortLevel: 2, plannedTime: 30, schedule: diario, dueDate: '', reward: '' };
const areaDoFogo = AREAS.find((a) => a.elementId === 'fogo').id;
const ENTRADAS = [
  base,
  { ...base, element: 'fogo', area: areaDoFogo, effortLevel: 5, plannedTime: 120, dueDate: '2026-11-15', reward: 'Um dia de descanso' },
  { ...base, element: 'agua', effortLevel: 1, plannedTime: 5, schedule: semanal, title: 'Meditar', description: '' },
  { ...base, element: 'ar', effortLevel: 4, plannedTime: 45, dueDate: '2027-02-28', reward: '' },
];

test('o que o Invocar entrega: o elemento é o da área, e sem área vai sem categoria (nunca só com o elemento)', () => {
  for (const tipo of TIPOS) {
    for (const entrada of ENTRADAS) {
      const plano = payload.planoDaInvocacao(tipo, entrada, AREAS);
      const [nome, ...esperado] = antes(tipo, entrada, AREAS);
      assert.equal(comando[plano.kind], nome);
      const entregue = plano.kind === 'DRAFT' ? [plano.title, plano.description] : [plano.data];
      assert.deepEqual(entregue, esperado, `${tipo} com ${entrada.element}`);
    }
  }
});

test('valores fixos: o ritual leva baseValue 1 e a escala de 5 níveis; o ciclo, esforço x 5; jornada 50 e obra 100 de bônus', () => {
  const ritual = payload.planoDaInvocacao('ACTION', base, AREAS);
  assert.deepEqual(JSON.parse(JSON.stringify(ritual.data)), { title: 'Ler o capítulo 3', dueDate: null, description: 'Com calma.', baseValue: 1, effortLevel: 2, plannedTimeMinutes: 30, areaId: null, elementId: 'terra' });
  const ciclo = payload.planoDaInvocacao('HABIT', { ...base, effortLevel: 3 }, AREAS);
  assert.equal(ciclo.data.plannedPoints, 15);
  assert.equal(ciclo.data.areaId, 'sem-categoria', 'sem área, vai sem categoria');
  assert.equal(payload.planoDaInvocacao('HABIT', { ...base, element: 'fogo' }, AREAS).data.elementId, 'terra', 'um elemento sem área não decide nada');
  const comSub = payload.planoDaInvocacao('HABIT', { ...base, area: 'area-saude', subarea: 'sub-x' }, AREAS).data;
  assert.deepEqual([comSub.areaId, comSub.subareaId, comSub.elementId], ['area-saude', 'sub-x', 'terra'], 'a subárea vai junto da área');
  assert.equal(payload.planoDaInvocacao('ACTION', { ...base, subarea: 'sub-x' }, AREAS).data.subareaId, undefined, 'sem área não há subárea');
  assert.equal(payload.planoDaInvocacao('QUEST', base, AREAS).data.xpBonus, 50);
  assert.equal(payload.planoDaInvocacao('PROJECT', base, AREAS).data.xpBonus, 100);
  assert.deepEqual([...payload.EFFORT_MULTIPLIERS], [1, 1.2, 1.5, 2, 2.8]);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => payload.pontosDaInvocacao('ACTION', n)), ['+1.0', '+1.2', '+1.5', '+2.0', '+2.8']);
  assert.equal(payload.pontosDaInvocacao('HABIT', 4), '+20 por dia');
  assert.equal(payload.pontosDaInvocacao('QUEST', 4), 'Agrega + bônus XP');
  assert.throws(() => payload.planoDaInvocacao('QUEST', { ...base, dueDate: '2026-02-30' }, AREAS), /data válida/);
});

test('a página entrega o plano ao store pelos mesmos cinco comandos e não grava por conta própria', () => {
  const corpo = semComentarios(fontePagina);
  for (const cmd of ['addTask(plan.data)', 'addHabit(plan.data)', 'addQuest(plan.data)', 'addProject(plan.data)', 'addDraft(plan.title, plan.description)']) assert.ok(corpo.includes(cmd), cmd);
  assert.match(corpo, /planoDaInvocacao\(entityType, \{ title, description, element: selectedElement, area: selectedArea, subarea: subareaChosen\?\.id \?\? null, effortLevel, plannedTime, schedule, dueDate, dueScope: entityType === 'ACTION' && dueScope !== 'day' \? dueScope : null, reward \}, todasAsAreas\)/);
  // the areas are every one the person can pick, built-in and their own, and the element is the chosen area's
  assert.match(corpo, /\[\.\.\.AREAS, \.\.\.customAreas\]/);
  assert.match(corpo, /const selectedElement: ElementId = areaChosen\?\.elementId \?\? 'terra';/);
  assert.doesNotMatch(corpo, /<Select|SelectTrigger|ds-glass|backdrop/);
  assert.match(ler('src/components/invocation/invocation-payload.ts'), /^import \{ dateFromInput \}/m);
  assert.doesNotMatch(semComentarios(ler('src/components/invocation/invocation-payload.ts')), /useAppStore|localStorage|persist/);
});

// ---------- the same guards the rest of the design system keeps ----------
test('o CSS do Invocar não traz vidro, tamanho de fonte nem duração escritos à mão, e respeita o movimento reduzido', () => {
  const regras = semComentarios(cssInvocacao);
  assert.equal(regras.includes('backdrop-filter'), false);
  assert.doesNotMatch(regras, /backdrop-blur/);
  for (const [, valor] of regras.matchAll(/font-size:\s*([^;}]+)/g)) assert.match(valor.trim(), /^var\(--ds-(text|fluid)-[a-z-]+\)$/, `font-size "${valor}" deve ser um degrau`);
  assert.equal(/(^|[\s;{])font:/.test(regras), false);
  assert.equal(/\d(ms|s)\b/.test(regras.replace(/\bvar\(--ds-duration-[a-z]+\)/g, '')), false, 'nenhuma duração literal');
  for (const declaracao of [...regras.matchAll(/border-radius:\s*([^;}]+)/g)].map(([, v]) => v.trim())) {
    for (const parte of declaracao.split(/\s+/)) assert.ok(['0', 'inherit', '50%', '12px', '16px'].includes(parte), `raio "${declaracao}" fora de 12/16/50%`);
  }
  const inicio = regras.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(inicio > 0);
  const reduzido = regras.slice(inicio);
  for (const [, nome] of regras.matchAll(/@keyframes\s+([a-z-]+)/g)) {
    const usos = [...regras.slice(0, inicio).matchAll(new RegExp(`([^{}]+)\\{[^{}]*\\banimation:[^;}]*\\b${nome}\\b`, 'g'))].map(([, s]) => s.trim());
    assert.ok(usos.length > 0, `${nome} é usado`);
    for (const seletor of usos) assert.ok(reduzido.includes(seletor), `"${seletor}" anima com ${nome} e o movimento reduzido não a para`);
  }
  for (const [, seletor] of [...regras.slice(0, inicio).matchAll(/([^{}]+)\{[^{}]*\btransition:/g)]) assert.ok(reduzido.includes(seletor.trim()), `"${seletor.trim()}" tem transição e nenhum gêmeo reduzido`);
  // só transform e opacity se movem nas animações do arquivo
  for (const [, corpo] of regras.matchAll(/@keyframes\s+[a-z-]+\s*\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(corpo, /\b(width|height|top|left|margin|padding|inline-size|block-size)\s*:/);
  assert.equal((regras.match(/(?<!-webkit-)\bmask-image:/g) ?? []).length, (regras.match(/-webkit-mask-image:/g) ?? []).length);
});

test('as peças velhas do Invocar saíram: sem cena, sem painel de vidro, sem passos próprios', () => {
  for (const arquivo of ['CenaInvocar.tsx', 'PassoInvocar.tsx', 'useEntradaInvocar.ts', 'invocation-uau.css']) assert.equal(existsSync(resolve(root, 'src/components/invocation', arquivo)), false, arquivo);
  assert.doesNotMatch(ler('src/components/invocation/InvocationChoices.tsx'), /InvocationProgress|InvocationStepTitle/);
});

test('o selo de criação mantém os dois caminhos e a frase que o recibo exige', () => {
  const { CreationResult } = loadComponent('src/components/invocation/CreationResult.tsx');
  for (const [tipo, kicker] of [['ACTION', 'Encargo conjurado'], ['DRAFT', 'Rascunho guardado']]) {
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(CreationResult, { type: tipo, title: 'Meditar', elemento: tipo === 'DRAFT' ? null : 'agua' })));
    assert.match(html, /class="cr-selo-final"/);
    assert.ok(html.includes(kicker));
    assert.equal((html.match(/<a /g) ?? []).length, 2);
    assert.match(html, /Você escolhe o próximo passo/);
    assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1);
  }
});
