import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';

// Telas das tarefas de período (ADR-009): a lista da semana/mês/ano, o prazo do encargo e o "Por período" do ciclo.
// Rendered with the real store, in one bundle, without a browser or an account.
const out = await build({
  stdin: { contents: `
    export { useAppStore } from './src/stores/appStore';
    export { linhasDoPeriodo, VistaDoPeriodo } from './src/components/temporal/ListaDoPeriodo';
    export { SemanaInteira } from './src/components/temporal/SemanaInteira';
    export { PrazoDoEncargo } from './src/components/temporal/PrazoDoEncargo';
    export { RecurrenceEditor, resumoDaAgenda } from './src/components/cycles/RecurrenceEditor';
    export { periodOf } from './src/lib/temporal/periodo';
    export { planoDaInvocacao } from './src/components/invocation/invocation-payload';
    export { AREAS } from './src/constants/index';
    export { renderToStaticMarkup } from 'react-dom/server';
    export { createElement } from 'react';
    export { MemoryRouter } from 'react-router-dom';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', loader: { '.css': 'empty' }, jsx: 'automatic',
  alias: { '@': `${process.cwd()}/src` }, define: { 'import.meta.env': '{}' },
});
const memory = new Map();
const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
const mod = { exports: {} };
new Function('require', 'module', 'exports', 'window', 'localStorage', 'crypto', out.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports, { localStorage: storage }, storage, webcrypto);
const { useAppStore, linhasDoPeriodo, VistaDoPeriodo, SemanaInteira, PrazoDoEncargo, RecurrenceEditor, resumoDaAgenda, periodOf, planoDaInvocacao, AREAS, renderToStaticMarkup, createElement: h, MemoryRouter } = mod.exports;
const s = () => useAppStore.getState();
const render = element => renderToStaticMarkup(h(MemoryRouter, null, element));
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** The list as the screen draws it, from the store's current state. */
const ListaDoPeriodo = ({ range, hoje, soPendentes }) => h(VistaDoPeriodo, { range, today: key(hoje), soPendentes, onAlternar: () => {}, linhas: linhasDoPeriodo(s().tasks, s().habits, range, key(hoje)) });

test('the week list shows the encargos of the week, the carried-over ones and the 1× por semana ciclos, pending first', () => {
  const today = new Date();
  const week = periodOf('week', today);
  s().addTask({ title: 'Entregar relatório', elementId: 'fogo', dueScope: 'week' });
  const old = s().addTask({ title: 'Estudar harmonia', elementId: 'ar', dueScope: 'week' });
  const lastWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7, 12);
  s().updateTask(old.id, { dueScope: 'week', dueDate: periodOf('week', lastWeek).end });
  const faxina = s().addHabit({ title: 'Faxina', elementId: 'terra', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week' } });
  // Janela do mês inteiro: a lista é a de hoje de verdade, e um ciclo criado depois da janela não entra neste mês.
  s().addHabit({ title: 'Pagar internet', elementId: 'terra', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month', windowFrom: 1, windowTo: 31 } });
  s().completeHabit(faxina.id, 30, today);

  const html = render(h(ListaDoPeriodo, { range: week, hoje: today }));
  assert.match(html, /Desta semana/);
  assert.match(html, /Entregar relatório/);
  assert.match(html, /Estudar harmonia/);
  assert.match(html, /veio de/, 'the carried-over encargo says where it came from');
  assert.match(html, /Faxina/);
  assert.match(html, /feito em/);
  assert.doesNotMatch(html, /Pagar internet/, 'a monthly ciclo is in the month list, not the week');
  assert.match(html, /2 pendentes/);
  assert.ok(html.indexOf('Faxina') > html.indexOf('Estudar harmonia'), 'what is done goes to the end');

  const month = render(h(ListaDoPeriodo, { range: periodOf('month', today), hoje: today }));
  assert.match(month, /Deste mês/);
  assert.match(month, /Pagar internet/);
  assert.match(month, /do dia 1 ao 31/);

  const pending = render(h(ListaDoPeriodo, { range: periodOf('year', today), hoje: today, soPendentes: true }));
  assert.equal(pending, '', 'nothing pending: the Ciclos page shows nothing');
  // The PSN (November to December), seen in March of the next year: shown in the year, not pending yet.
  s().addHabit({ title: 'Renovar PSN', elementId: 'ar', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'year', windowFrom: 11, windowTo: 12 } });
  const march = new Date(today.getFullYear() + 1, 2, 1, 12);
  assert.match(render(h(ListaDoPeriodo, { range: periodOf('year', march), hoje: march })), /Renovar PSN.*ainda não abriu/);
  assert.equal(render(h(ListaDoPeriodo, { range: periodOf('year', march), hoje: march, soPendentes: true })), '', 'not pending before its window');
  const next = render(h(ListaDoPeriodo, { range: periodOf('week', new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7, 12)), hoje: today }));
  assert.match(next, /disabled/, 'another period is read only');
});

test('the whole week: each day with its agenda, and "livre" when empty', () => {
  const days = Array.from({ length: 7 }, (_, i) => ({ date: new Date(2026, 11, 7 + i, 12), dayStamp: new Date(2026, 11, 7 + i).getTime() }));
  const commitments = [{ id: 'c', sourceType: 'task', sourceId: 't', title: 'Dentista', date: days[3].date, dayStamp: days[3].dayStamp, kind: 'due' }];
  const html = render(h(SemanaInteira, { days, commitments, events: [], today: days[2].dayStamp, onEscolher: () => {}, returnTo: '/temporal/semana' }));
  assert.match(html, /A semana inteira/);
  assert.match(html, /Dentista/);
  assert.equal(html.match(/>livre</g).length, 6);
});

test('the deadline field offers day, week, month and year; a period shows this one and the next', () => {
  const day = render(h(PrazoDoEncargo, { value: { scope: 'day', date: '' }, onChange: () => {}, idDoDia: 'x' }));
  for (const label of ['Dia', 'Semana', 'Mês', 'Ano']) assert.match(day, new RegExp(`>${label}<`));
  assert.match(day, /id="x" type="button" class="seletor-ficha data-ficha"/);
  const week = render(h(PrazoDoEncargo, { value: { scope: 'week', date: '2026-12-09' }, onChange: () => {}, hoje: new Date(2026, 11, 9, 12) }));
  assert.match(week, /Esta semana/);
  assert.match(week, /Próxima semana/);
  assert.match(week, /07\/12 a 13\/12/);
  assert.match(week, /fora do dia impecável/);
});

test('the ciclo editor offers "Por período" only where asked, with the window of the month or of the year', () => {
  const value = { type: 'PERIOD', config: { per: 'month', windowFrom: 1, windowTo: 10 } };
  const html = render(h(RecurrenceEditor, { value, comPeriodo: true, onChange: () => assert.fail('render must not edit') }));
  assert.match(html, />Por período</);
  assert.match(html, /Do dia/);
  assert.match(html, /sem contar no dia impecável/);
  assert.doesNotMatch(render(h(RecurrenceEditor, { value: { type: 'DAILY', config: {} }, onChange: () => {} })), />Por período</, 'not offered by default (Botica, Leitura)');
  assert.equal(resumoDaAgenda(value), '1× por mês, do dia 1 ao 10');
  assert.equal(resumoDaAgenda({ type: 'PERIOD', config: { per: 'year', windowFrom: 11, windowTo: 12 } }), '1× por ano, de novembro a dezembro');
});

test('a ciclo invoked from Invocar keeps the name typed (it came out as "Novo Ciclo" since 03/12/2026)', () => {
  const schedule = { type: 'PERIOD', config: { per: 'month', windowFrom: 1, windowTo: 10 } };
  const plano = planoDaInvocacao('HABIT', { title: ' Pagar internet ', description: '', element: 'terra', area: 'none', effortLevel: 1, plannedTime: 5, schedule, dueDate: '', reward: '' }, AREAS);
  assert.equal(s().addHabit(plano.data).title, 'Pagar internet');
});

test('3× por semana: the editor has the count, the list shows "2 de 3" and the check marks today only once', () => {
  const editor = render(h(RecurrenceEditor, { value: { type: 'PERIOD', config: { per: 'week', times: 3 } }, onChange: () => {}, comPeriodo: true }));
  assert.match(editor, /Quantas vezes, em dias diferentes/);
  assert.match(editor, /<strong>3×<\/strong> por semana/);
  assert.match(editor, /3 vezes, em dias diferentes, por semana/);
  assert.equal(resumoDaAgenda({ type: 'PERIOD', config: { per: 'week', times: 3 } }), '3× por semana, qualquer dia');
  const today = new Date();
  const week = periodOf('week', today);
  const academia = s().addHabit({ title: 'Academia 3x', elementId: 'fogo', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week', times: 3 } });
  s().completeHabit(academia.id, 60, today);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12);
  if (key(yesterday) >= week.start) s().completeHabit(academia.id, 60, yesterday);
  const linha = linhasDoPeriodo(s().tasks, s().habits, week, key(today)).find(item => item.id === academia.id);
  const feitos = key(yesterday) >= week.start ? 2 : 1;
  assert.equal(linha.feito, false);
  assert.match(linha.meta, new RegExp(`3× · qualquer dia · ${feitos} de 3`));
  const html = render(h(ListaDoPeriodo, { range: week, hoje: today }));
  assert.match(html, /aria-label="Desmarcar hoje em Academia 3x"/, 'today is already checked: the button undoes today');
  assert.match(html, new RegExp(`data-parcial="true"[^>]*>(<[^>]+>)*${feitos}<`));
});

test('a cada N dias, da última vez: the editor option, and the week list until it is done', () => {
  const editor = render(h(RecurrenceEditor, { value: { type: 'INTERVAL', config: { everyDays: 30, anchor: '2026-12-01', fromLast: true } }, onChange: () => {}, comPeriodo: true }));
  assert.match(editor, /Contar da última vez que fiz/);
  assert.match(editor, /Primeira vez em/);
  assert.doesNotMatch(render(h(RecurrenceEditor, { value: { type: 'INTERVAL', config: { everyDays: 30, anchor: '2026-12-01' } }, onChange: () => {} })), /Contar da última vez/, 'not offered to the Botica');
  assert.equal(resumoDaAgenda({ type: 'INTERVAL', config: { everyDays: 30, fromLast: true } }), 'A cada 30 dias, da última vez');
  const today = new Date();
  const week = periodOf('week', today);
  const ontem = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3, 12);
  const creatina = s().addHabit({ title: 'Comprar creatina', elementId: 'terra', recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 30, anchor: key(ontem), fromLast: true } });
  let linha = linhasDoPeriodo(s().tasks, s().habits, week, key(today)).find(item => item.id === creatina.id);
  assert.equal(linha.feito, false);
  assert.match(linha.meta, /a cada 30 dias, da última vez · desde .*sem custo/);
  assert.match(render(h(ListaDoPeriodo, { range: week, hoje: today, soPendentes: true })), /Comprar creatina/, 'late: pending at the top of the Ciclos');
  s().completeHabit(creatina.id, 5, today);
  linha = linhasDoPeriodo(s().tasks, s().habits, week, key(today)).find(item => item.id === creatina.id);
  assert.equal(linha.feito, true);
  assert.match(linha.meta, /feito em .* · próxima /);
  const next = linhasDoPeriodo(s().tasks, s().habits, periodOf('week', new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30, 12)), key(today)).find(item => item.id === creatina.id);
  assert.ok(next && !next.feito && /vence /.test(next.meta), 'the week it comes back shows it');
});
