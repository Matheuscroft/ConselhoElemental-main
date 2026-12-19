import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { loadComponent } from '../elemental/load-component.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ler = (f) => readFileSync(resolve(root, f), 'utf8');
const nodeRequire = createRequire(new URL('../../package.json', import.meta.url));

const { EXEMPLOS_DE_CRIACAO, preenchimentoDoExemplo } = loadComponent('src/components/criacao/exemplos-de-criacao.ts');
const { GuiaDeExemplos, BotaoDeExemplos, areaDoExemplo } = loadComponent('src/components/criacao/GuiaDeExemplos.tsx');
const { planoDaInvocacao } = loadComponent('src/components/invocation/invocation-payload.ts');
const { validateRecurrence } = loadComponent('src/lib/temporal/recurrence.ts');
const { periodOf } = loadComponent('src/lib/temporal/periodo.ts');
const { AREAS, ELEMENTS } = loadComponent('src/constants/index.ts');

/** Thursday 10/12/2026, the day the guide was asked for. */
const HOJE = new Date(2026, 11, 10, 12);

/** What each example must become, from Matheus's paper list. */
const ESPERADO = {
  dentista: { tipo: 'ACTION', prazo: { scope: 'day', date: '2026-12-17' }, area: 'area-saude-fisica' },
  relatorio: { tipo: 'ACTION', prazo: { scope: 'week', date: '2026-12-10' }, area: 'area-profissao' },
  disciplina: { tipo: 'ACTION', prazo: { scope: 'week', date: '2026-12-14' }, area: 'area-estudos' },
  shampoo: { tipo: 'ACTION', prazo: { scope: 'month', date: '2026-12-10' }, area: 'area-logistica' },
  passaporte: { tipo: 'ACTION', prazo: { scope: 'year', date: '2027-01-01' }, area: 'area-logistica' },
  fotos: { tipo: 'ACTION', prazo: { scope: 'day', date: '' }, area: null },
  internet: { tipo: 'HABIT', ritmo: { type: 'PERIOD', config: { per: 'month', windowFrom: 1, windowTo: 10 } }, area: 'area-financas' },
  suplemento: { tipo: 'HABIT', ritmo: { type: 'PERIOD', config: { per: 'month' } }, area: 'area-nutricao' },
  psn: { tipo: 'HABIT', ritmo: { type: 'PERIOD', config: { per: 'year', windowFrom: 11, windowTo: 12 } }, area: 'area-financas' },
  estudar: { tipo: 'HABIT', ritmo: { type: 'PERIOD', config: { per: 'week', times: 3 } }, area: 'area-estudos' },
  creatina: { tipo: 'HABIT', ritmo: { type: 'INTERVAL', config: { everyDays: 30, anchor: '2026-12-10', fromLast: true } }, area: 'area-nutricao' },
  'net-movel': { tipo: 'HABIT', ritmo: { type: 'MONTHLY', config: { daysOfMonth: [15] } }, area: 'area-financas' },
  aula: { tipo: 'HABIT', ritmo: { type: 'WEEKLY', config: { daysOfWeek: [2, 4] } }, area: 'area-estudos' },
  ler: { tipo: 'HABIT', ritmo: { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } }, area: 'area-leitura' },
};
const IDS = Object.keys(ESPERADO);
const campos = (p) => ({ title: p.titulo, description: '', element: 'terra', area: p.areaId ?? 'none', subarea: p.subareaId, effortLevel: 2, plannedTime: 30, schedule: p.ritmo, dueDate: p.prazo.date, dueScope: p.prazo.scope !== 'day' ? p.prazo.scope : null, reward: '' });

test('o guia tem os 14 casos da lista em papel: 6 encargos e 8 ciclos, sem id repetido', () => {
  assert.deepEqual(EXEMPLOS_DE_CRIACAO.map((e) => e.id), IDS);
  assert.equal(EXEMPLOS_DE_CRIACAO.filter((e) => e.tipo === 'ACTION').length, 6);
  assert.equal(EXEMPLOS_DE_CRIACAO.filter((e) => e.tipo === 'HABIT').length, 8);
  for (const e of EXEMPLOS_DE_CRIACAO) {
    assert.ok(e.titulo.trim() && e.comoFica.trim(), `${e.id}: nome e "como fica"`);
    assert.equal(e.tipo === 'ACTION' ? typeof e.ritmo : typeof e.prazo, 'undefined', `${e.id}: encargo não tem ritmo, ciclo não tem prazo`);
  }
  assert.equal(preenchimentoDoExemplo('nao-existe', HOJE), null);
  assert.equal(preenchimentoDoExemplo(null, HOJE), null);
});

test('cada área e subárea sugerida existe no app (ou é Sem área)', () => {
  for (const e of EXEMPLOS_DE_CRIACAO) {
    if (e.areaId === null) { assert.equal(e.subareaId, null); assert.equal(areaDoExemplo(e), 'Sem área'); continue; }
    const area = AREAS.find((a) => a.id === e.areaId);
    assert.ok(area, `${e.id}: área ${e.areaId}`);
    if (e.subareaId) assert.ok(area.subareas.some((s) => s.id === e.subareaId), `${e.id}: subárea ${e.subareaId} é de ${e.areaId}`);
    assert.equal(areaDoExemplo(e).startsWith(area.name), true);
  }
});

for (const id of IDS) {
  test(`"Criar assim" em ${id}: tipo, prazo ou ritmo e área preenchidos, e o que vai para o store`, () => {
    const p = preenchimentoDoExemplo(id, HOJE);
    const esperado = ESPERADO[id];
    assert.equal(p.tipo, esperado.tipo);
    assert.equal(p.areaId, esperado.area);
    assert.equal(p.titulo, p.exemplo.titulo);
    const plano = planoDaInvocacao(p.tipo, campos(p), AREAS);
    assert.equal(plano.kind, esperado.tipo);
    if (esperado.tipo === 'ACTION') {
      assert.deepEqual(p.prazo, esperado.prazo);
      assert.equal(plano.data.dueDate, esperado.prazo.date || null);
      assert.equal(plano.data.dueScope, esperado.prazo.scope === 'day' ? undefined : esperado.prazo.scope);
      assert.equal(plano.data.areaId, esperado.area);
      if (esperado.area) assert.equal(plano.data.subareaId, p.subareaId ?? undefined);
    } else {
      assert.deepEqual(p.ritmo, esperado.ritmo);
      assert.doesNotThrow(() => validateRecurrence(p.ritmo.type, p.ritmo.config, HOJE), `${id}: agenda válida`);
      assert.equal(plano.data.recurrenceType, esperado.ritmo.type);
      assert.deepEqual(plano.data.recurrenceConfig, esperado.ritmo.config);
      assert.equal(plano.data.areaId, esperado.area);
      assert.equal(plano.data.elementId, AREAS.find((a) => a.id === esperado.area).elementId);
    }
  });
}

test('as datas seguem o dia de hoje: a quinta, esta e a próxima semana, o ano que vem', () => {
  const quarta = new Date(2026, 11, 9, 12);
  assert.equal(preenchimentoDoExemplo('dentista', quarta).prazo.date, '2026-12-10', 'na quarta, "na quinta" é amanhã');
  assert.equal(preenchimentoDoExemplo('dentista', new Date(2026, 11, 13, 12)).prazo.date, '2026-12-17', 'no domingo, a quinta que vem');
  const domingo = new Date(2026, 11, 13, 12);
  const proxima = preenchimentoDoExemplo('disciplina', domingo).prazo.date;
  assert.equal(proxima, '2026-12-14');
  assert.notEqual(periodOf('week', proxima).start, periodOf('week', '2026-12-13').start, 'a semana que vem é outra semana');
  assert.equal(preenchimentoDoExemplo('passaporte', new Date(2027, 5, 1, 12)).prazo.date, '2028-01-01');
  assert.equal(preenchimentoDoExemplo('creatina', domingo).ritmo.config.anchor, '2026-12-13');
});

test('o guia mostra duas colunas, Encargo (feito uma vez) e Ciclo (se repete), com um "Criar assim" por exemplo', () => {
  const escolhidos = [];
  const html = renderToStaticMarkup(React.createElement(GuiaDeExemplos, { aoCriar: (id) => escolhidos.push(id) }));
  const colunas = [...html.matchAll(/<section[^>]*data-tipo="(ACTION|HABIT)"/g)].map((m) => m[1]);
  assert.deepEqual(colunas, ['ACTION', 'HABIT']);
  assert.match(html, /Encargo <small>\(feito uma vez\)<\/small>/);
  assert.match(html, /Ciclo <small>\(se repete\)<\/small>/);
  assert.deepEqual([...html.matchAll(/data-exemplo="([^"]+)"/g)].map((m) => m[1]), IDS);
  assert.equal((html.match(/>Criar assim<span class="sr-only">: /g) ?? []).length, IDS.length, 'cada botão diz para que exemplo é');
  for (const e of EXEMPLOS_DE_CRIACAO) assert.ok(html.includes(e.comoFica), `${e.id}: "como fica" na tela`);
  assert.doesNotMatch(html, /data-tipo="primario"/, 'o guia não disputa a ação dourada da folha');
});

test('o botão abre uma janela acessível (Radix: foco preso, Escape e véu fecham, foco volta ao botão)', () => {
  const html = renderToStaticMarkup(React.createElement(BotaoDeExemplos, { aoCriar: () => {} }));
  assert.match(html, /<button type="button"[^>]*aria-haspopup="dialog"[^>]*aria-expanded="false"/);
  assert.match(html, /Exemplos: o que criar\?/);
  const fonte = ler('src/components/criacao/GuiaDeExemplos.tsx');
  assert.match(fonte, /DialogTitle/);
  assert.match(fonte, /aria-label="Fechar os exemplos"/);
  assert.match(fonte, /showCloseButton=\{false\}/);
  const css = ler('src/components/criacao/guia-de-exemplos.css');
  assert.match(css, /max-block-size: 92dvh; overflow-y: auto/, 'cabe e rola no celular');
  assert.match(css, /max-inline-size: 456px/, 'cabe na coluna do app (uma interface só, a do celular)');
  assert.match(css, /\.cr-guia-coluna-titulo \{ position: sticky/, 'o título de cada coluna fica visível enquanto a lista rola');
  assert.doesNotMatch(css, /@media \(min-width/, 'sem layout de tela larga: o build o remove');
  assert.match(css, /prefers-reduced-motion: reduce/);
});

// ---------- the Invocar, rendered for real, opened by an example ----------
const estado = { tasks: [], habits: [], quests: [], projects: [], drafts: [] };
const useAppStore = Object.assign((seletor) => (seletor ? seletor(estado) : estado), { getState: () => estado });
const marcador = (nome) => ({ value }) => React.createElement('div', { 'data-duplo': nome, 'data-valor': value ? JSON.stringify(value) : undefined });
function carregarPagina(estadoDaNavegacao) {
  const modulo = { exports: {} };
  const saida = ts.transpileModule(ler('src/pages/Invocar.tsx'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText;
  const requisitar = (id) => {
    if (id.endsWith('.css')) return {};
    if (id === '@/stores/appStore') return { useAppStore };
    if (id === '@/components/layout') return { AppLayout: ({ children }) => React.createElement('div', { 'data-layout': '' }, children) };
    if (id === 'react-router-dom') return { useNavigate: () => () => {}, useLocation: () => ({ state: estadoDaNavegacao }), Link: 'a' };
    if (id === '@/lib/supabase') return { isSupabaseAuthEnabled: false, supabase: null };
    if (id === '@/components/cycles/CycleCategoryPicker') return { CycleCategoryPicker: ({ areaId, subareaId }) => React.createElement('div', { 'data-duplo': 'area', 'data-area': areaId ?? 'sem', 'data-subarea': subareaId ?? 'sem' }) };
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
const paginaCom = (props, estadoDaNavegacao = null) => renderToStaticMarkup(React.createElement(carregarPagina(estadoDaNavegacao), props));

test('o Invocar oferece os exemplos na escolha do tipo', () => {
  const html = paginaCom({});
  assert.match(html, /Exemplos: o que criar\?/);
  assert.equal((html.match(/data-tipo="primario"/g) ?? []).length, 1, 'continua com uma só ação dourada');
});

for (const id of IDS) {
  test(`o Invocar aberto pelo exemplo ${id} já está na revisão, preenchido`, () => {
    const p = preenchimentoDoExemplo(id);
    const html = paginaCom({ exemploInicial: id });
    assert.match(html, /aria-current="step"[^>]*>[\s\S]*?Revisar/, 'abre na revisão');
    assert.match(html, /Revise sua invocação/);
    assert.ok(html.includes(`Preenchido pelo exemplo: ${p.exemplo.comoFica}`));
    assert.ok(html.includes(`>${p.titulo}<`), 'o nome vem preenchido');
    assert.match(html, new RegExp(`<small>Tipo</small><strong>${p.tipo === 'ACTION' ? 'Encargo' : 'Ciclo'}</strong>`));
    if (p.areaId) {
      const area = AREAS.find((a) => a.id === p.areaId);
      const linha = [ELEMENTS[area.elementId].name, area.name, area.subareas.find((s) => s.id === p.subareaId)?.name].filter(Boolean).join(' · ').replace(/&/g, '&amp;');
      assert.ok(html.includes(`<small>Área</small><strong>${linha}</strong>`), `a área sugerida: ${linha}`);
    }
    else assert.match(html, /Sem área \(dá para escolher depois\)/);
    if (p.tipo === 'HABIT') {
      const agenda = html.match(/data-duplo="agenda" data-valor="([^"]+)"/);
      assert.ok(agenda, 'o editor da agenda recebe o ritmo');
      assert.deepEqual(JSON.parse(agenda[1].replace(/&quot;/g, '"')), p.ritmo);
    } else {
      const rotulo = { day: 'Dia', week: 'Semana', month: 'Mês', year: 'Ano' }[p.prazo.scope];
      assert.match(html, new RegExp(`role="radio" aria-checked="true" class="rec-segmento">${rotulo}<`), `prazo ${rotulo}`);
      if (p.prazo.scope === 'day') {
        const [ano, mes, dia] = p.prazo.date.split('-');
        assert.match(html, p.prazo.date ? new RegExp(`class="seletor-ficha data-ficha"[^>]*aria-label="Prazo[^"]*: [^"]*"[^>]*>.*?data-numerica">${dia}/${mes}/${ano.slice(2)}<`) : /class="seletor-ficha data-ficha"[^>]*aria-label="[^"]*: sem data"/);
      }
      else assert.match(html, /aria-pressed="true"/, 'esta ou próxima marcada');
    }
  });
}

test('vindo de outra folha, o exemplo chega pelo estado da navegação', () => {
  const html = paginaCom({}, { exemplo: 'psn' });
  assert.match(html, /Preenchido pelo exemplo: Por período: 1× por ano, de novembro a dezembro\./);
  assert.match(paginaCom({}, { exemplo: 42 }), /O que deseja invocar\?/, 'estado estranho é ignorado');
});

test('o novo ciclo e o novo encargo têm o mesmo botão, e levam ao Invocar preenchido', () => {
  const { conteudoDoQue } = loadComponent('src/components/cycles/CycleCreationWizard.tsx');
  const { RitualCreateSheet } = loadComponent('src/components/rituals/RitualCreateSheet.tsx');
  const noop = () => {};
  const ciclo = (extra) => renderToStaticMarkup(React.createElement(React.Fragment, null, conteudoDoQue({ name: '', onNameChange: noop, areas: AREAS, onSugestao: noop, ...extra })));
  assert.match(ciclo({ aoCriarExemplo: noop }), /Exemplos: o que criar\?/);
  assert.doesNotMatch(ciclo({}), /Exemplos: o que criar\?/, 'sem destino, sem botão');
  const encargo = (extra) => renderToStaticMarkup(React.createElement(RitualCreateSheet, { name: '', onNameChange: noop, areas: AREAS, areaId: null, onArea: noop, esforco: 1, onEsforco: noop, minutos: 0, onMinutos: noop, onSubmit: noop, onCancel: noop, ...extra }));
  assert.match(encargo({ aoCriarExemplo: noop }), /Exemplos: o que criar\?/);
  assert.doesNotMatch(encargo({}), /Exemplos: o que criar\?/);
  for (const pagina of ['src/pages/Ciclos.tsx', 'src/pages/Rituais.tsx']) {
    assert.match(ler(pagina), /aoCriarExemplo=\{\(exemplo\) => \{ set\w+\(false\); navigate\('\/invocar', \{ state: \{ exemplo \} \}\); \}\}/, pagina);
  }
});
