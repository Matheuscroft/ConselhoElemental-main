import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { AREA_DO_ELEMENTO } from '../support/area-do-elemento.mjs';

// Tarefas de período e Clareza do Planejamento (ADR-009; Matheus, 09/12/2026).
const bundle = async entry => {
  const out = await build({ stdin: { contents: `export * from '${entry}';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return { ...mod.exports, inputs: Object.keys(out.metafile.inputs) };
};
const periodo = await bundle('./src/lib/temporal/periodo');
const days = await bundle('./src/lib/domain/day-close');
const { collectLedger, reconcileXp } = await bundle('./src/lib/domain/ledger');
const { encodeCoreFaithfully, decodeCore } = await bundle('./src/lib/domain/format2');
const { validateRecurrence, recurrenceMatchesDate } = await bundle('./src/lib/temporal/recurrence');
const plain = value => JSON.parse(JSON.stringify(value));
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
const zero = { fogo: 0, agua: 0, ar: 0, terra: 0 };
const sources = (s, source) => collectLedger({ core: plain(s()) }).filter(event => event.source === source);
const sum = events => Math.round(events.reduce((total, event) => total + event.xp, 0) * 1000) / 1000;

test('the period helpers are pure', () => {
  assert.deepEqual(periodo.inputs.filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('periods: week Monday to Sunday (fixed), month and year', () => {
  assert.deepEqual(periodo.periodOf('week', '2026-12-09'), { scope: 'week', start: '2026-12-07', end: '2026-12-13' });
  assert.deepEqual(periodo.periodOf('week', '2026-12-13'), { scope: 'week', start: '2026-12-07', end: '2026-12-13' }, 'Sunday closes the week');
  assert.deepEqual(periodo.periodOf('week', '2026-12-31'), { scope: 'week', start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(periodo.periodOf('month', '2027-02-10'), { scope: 'month', start: '2027-02-01', end: '2027-02-28' });
  assert.deepEqual(periodo.periodOf('year', '2026-06-01'), { scope: 'year', start: '2026-01-01', end: '2026-12-31' });
  assert.deepEqual(periodo.shiftPeriod(periodo.periodOf('month', '2026-12-09'), 1), { scope: 'month', start: '2027-01-01', end: '2027-01-31' });
  assert.equal(periodo.periodLabel(periodo.periodOf('month', '2026-12-09')), 'dezembro de 2026');
  assert.equal(periodo.periodLabel(periodo.periodOf('week', '2026-12-09')), '07/12 a 13/12');
});

test('ciclo of a period: never "of a day"; windows of the month and of the year', () => {
  const internet = { recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month', windowFrom: 1, windowTo: 10 }, createdAt: '2026-11-01', completions: [] };
  assert.equal(recurrenceMatchesDate(internet, at(2026, 12, 5)), false);
  assert.doesNotThrow(() => validateRecurrence('PERIOD', { per: 'month', windowFrom: 1, windowTo: 10 }));
  assert.doesNotThrow(() => validateRecurrence('PERIOD', { per: 'year' }));
  assert.throws(() => validateRecurrence('PERIOD', { per: 'month', windowFrom: 12, windowTo: 3 }));
  assert.throws(() => validateRecurrence('PERIOD', { per: 'week', windowFrom: 1, windowTo: 3 }));
  assert.throws(() => validateRecurrence('PERIOD', {}));
  const feb = periodo.windowOf({ per: 'month', windowFrom: 25, windowTo: 31 }, '2027-02-03');
  assert.deepEqual([feb.start, feb.end], ['2027-02-25', '2027-02-28'], 'clamped to the month');
  const psn = periodo.windowOf({ per: 'year', windowFrom: 11, windowTo: 12 }, '2026-03-01');
  assert.deepEqual([psn.start, psn.end], ['2026-11-01', '2026-12-31']);

  const states = ['2026-12-01', '2026-12-10', '2026-12-20'].map(day => periodo.periodHabitStatus(internet, day).state);
  assert.deepEqual(states, ['aberto', 'vence-hoje', 'atrasado']);
  assert.equal(periodo.periodHabitStatus({ ...internet, recurrenceConfig: { per: 'year', windowFrom: 11, windowTo: 12 } }, '2026-03-01').state, 'antes');
  const paid = { ...internet, completions: [{ dateKey: '2026-12-15' }] };
  assert.equal(periodo.periodHabitStatus(paid, '2026-12-20').doneOn, '2026-12-15', 'late still counts within the period');
  assert.equal(periodo.periodHabitStatus(paid, '2027-01-02').doneOn, null, 'the next period starts clean');
  assert.equal(periodo.periodHabitStatus({ ...internet, createdAt: '2026-12-20' }, '2026-12-20'), null, 'created after the window: from the next period');
});

test('encargos of a period: the current one, and unfinished earlier ones carried over', () => {
  const tasks = [
    { id: 'now', dueScope: 'week', dueDate: '2026-12-13' },
    { id: 'old', dueScope: 'week', dueDate: '2026-12-06' },
    { id: 'old-done', dueScope: 'week', dueDate: '2026-12-06', isCompleted: true },
    { id: 'next', dueScope: 'week', dueDate: '2026-12-20' },
    { id: 'month', dueScope: 'month', dueDate: '2026-12-31' },
    { id: 'day', dueDate: '2026-12-10' },
  ];
  const week = periodo.periodOf('week', '2026-12-09');
  assert.deepEqual(periodo.tasksOfPeriod(tasks, week, '2026-12-09').map(task => task.id), ['now', 'old']);
  assert.deepEqual(periodo.tasksOfPeriod(tasks, periodo.shiftPeriod(week, 1), '2026-12-09').map(task => task.id), ['next'], 'a future week shows only its own');
  assert.equal(periodo.periodTaskStatus(tasks[1], '2026-12-09').when, 'anterior');
  assert.equal(periodo.plannedAhead({ dueDate: '2026-12-09' }, '2026-12-09'), false, 'today is not ahead');
  assert.equal(periodo.plannedAhead({ dueDate: '2026-12-10' }, '2026-12-09'), true);
  assert.equal(periodo.plannedAhead({ dueScope: 'month', dueDate: '2026-12-31' }, '2026-12-31'), true);
});

test('the day close: an encargo of a period has no day; a ciclo of a period closes on the period\'s last day', () => {
  const state = {
    habits: [
      { id: 'weekly', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week' }, createdAt: '2026-11-01', elementId: 'agua', areaId: 'area-emocoes' },
      { id: 'internet', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month', windowFrom: 1, windowTo: 10 }, createdAt: '2026-11-01', elementId: 'terra', areaId: 'area-saude' },
    ],
    tasks: [{ id: 'relatorio', dueScope: 'week', dueDate: '2026-12-13' }, { id: 'dentista', dueDate: '2026-12-13' }],
  };
  assert.deepEqual(days.dueOnDate(state, '2026-12-13'), [{ ref: 'habit:weekly', element: 'agua', since: '2026-12-07' }, { ref: 'task:dentista', element: null }]);
  assert.deepEqual(days.dueOnDate(state, '2026-12-31'), [{ ref: 'habit:internet', element: 'terra', since: '2026-12-01' }]);
  assert.deepEqual(days.dueOnDate(state, '2026-12-10'), [], 'the last day of the window is not a due day');
});

function setup() {
  const f = fixture(), s = () => f.core.getState();
  const habit = (title, recurrenceType, recurrenceConfig, elementId = 'agua') => {
    const h = s().addHabit({ title, elementId, areaId: AREA_DO_ELEMENTO[elementId], recurrenceType, recurrenceConfig });
    f.core.setState(state => ({ habits: state.habits.map(item => item.id === h.id ? { ...item, createdAt: at(2026, 11, 1), startDate: at(2026, 11, 1) } : item) }));
    return h;
  };
  return { f, s, habit };
}

test('Harmonia: a pending ciclo of a period never keeps a day from being impecável', () => {
  const { s, habit } = setup();
  const daily = habit('Água', 'DAILY', {});
  const weekly = habit('Faxina', 'PERIOD', { per: 'week' });
  for (let day = 1; day <= 6; day++) s().completeHabit(daily.id, 5, at(2026, 12, day));
  s().closePastDays(at(2026, 12, 7, 8));
  assert.deepEqual([...new Set(sources(s, 'harmony').map(event => event.day))], ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.ok(s().user.dayCloses.find(close => close.id === '2026-12-06').due.some(item => item.ref === `habit:${weekly.id}` && item.since === '2026-11-30'));
});

test('marcos sem mudança: 1× por semana done every week of a month earns the monthly milestone; 1× por mês earns none', () => {
  const { s, habit } = setup();
  const weekly = habit('Faxina', 'PERIOD', { per: 'week' });
  const monthly = habit('Internet', 'PERIOD', { per: 'month', windowFrom: 1, windowTo: 10 }, 'terra');
  for (const day of [2, 9, 16, 23]) s().completeHabit(weekly.id, 30, at(2026, 12, day));
  s().completeHabit(monthly.id, 5, at(2026, 12, 4));
  s().closePastDays(at(2027, 1, 1, 8));
  const milestones = sources(s, 'milestone');
  assert.deepEqual(milestones.map(event => event.id), [`milestone:month:2026-12:${weekly.id}`]);
  assert.equal(milestones[0].xp, 80);
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
  s().uncompleteHabit(weekly.id, at(2026, 12, 16));
  assert.deepEqual(sources(s, 'milestone'), [], 'a missed week takes the milestone back');
});

test('N× por período: 3× por semana in different days; the occurrence counts only with all three', () => {
  assert.doesNotThrow(() => validateRecurrence('PERIOD', { per: 'week', times: 3 }));
  assert.throws(() => validateRecurrence('PERIOD', { per: 'week', times: 8 }), /1 a 7 vezes por semana/);
  assert.throws(() => validateRecurrence('PERIOD', { per: 'month', windowFrom: 1, windowTo: 2, times: 3 }), /menos dias/);
  const academia = { recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week', times: 3 }, createdAt: '2026-11-01',
    completions: [{ dateKey: '2026-12-07' }, { dateKey: '2026-12-07' }, { dateKey: '2026-12-09' }] };
  const half = periodo.periodHabitStatus(academia, '2026-12-10');
  assert.deepEqual([half.days, half.times, half.doneOn], [['2026-12-07', '2026-12-09'], 3, null], 'the same day twice counts once');
  academia.completions.push({ dateKey: '2026-12-12' });
  assert.equal(periodo.periodHabitStatus(academia, '2026-12-13').doneOn, '2026-12-12', 'done on the third day');
  assert.deepEqual(days.dueOnDate({ habits: [{ id: 'academia', elementId: 'fogo', areaId: 'area-carreira', ...academia }] }, '2026-12-13'), [{ ref: 'habit:academia', element: 'fogo', since: '2026-12-07', times: 3 }]);

  const { s, habit } = setup();
  const treino = habit('Academia', 'PERIOD', { per: 'week', times: 3 }, 'fogo');
  for (const day of [1, 2, 3, 8, 9, 10, 15, 16, 17, 22, 23, 24]) s().completeHabit(treino.id, 60, at(2026, 12, day));
  s().closePastDays(at(2027, 1, 1, 8));
  assert.deepEqual(sources(s, 'milestone').map(event => event.id), [`milestone:month:2026-12:${treino.id}`], 'three a week, every week: the monthly milestone');
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
  s().uncompleteHabit(treino.id, at(2026, 12, 17));
  assert.deepEqual(sources(s, 'milestone'), [], 'two in one week is not the week');
  assert.equal(sources(s, 'harmony').length, 0, 'never in the Harmonia');
});

test('a cada N dias, da última vez: due N days after the last time, never of a day, outside the Harmonia and the marcos', () => {
  const creatina = { recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 30, anchor: '2026-12-05', fromLast: true }, createdAt: '2026-11-01', completions: [] };
  assert.equal(recurrenceMatchesDate(creatina, at(2026, 12, 5)), false, 'no fixed day');
  assert.deepEqual(periodo.afterHabitStatus(creatina, '2026-12-01'), { due: '2026-12-05', last: null, every: 30, state: 'antes' }, 'never done: the reference day');
  assert.equal(periodo.afterHabitStatus(creatina, '2026-12-09').state, 'atrasado');
  creatina.completions.push({ dateKey: '2026-12-09' });
  assert.deepEqual(periodo.afterHabitStatus(creatina, '2026-12-09'), { due: '2027-01-08', last: '2026-12-09', every: 30, state: 'antes' }, 'late moves the next one: it counts from the new day');
  assert.equal(periodo.afterHabitStatus({ ...creatina, recurrenceConfig: { ...creatina.recurrenceConfig, until: '2027-01-01' } }, '2026-12-10'), null, 'after its end date');
  assert.deepEqual(days.dueOnDate({ habits: [{ id: 'creatina', elementId: 'terra', ...creatina }] }, '2027-01-08'), []);

  const { s, habit } = setup();
  const daily = habit('Água', 'DAILY', {});
  habit('Lâmina', 'INTERVAL', { everyDays: 7, anchor: '2026-12-01', fromLast: true });
  for (let day = 1; day <= 6; day++) s().completeHabit(daily.id, 5, at(2026, 12, day));
  s().closePastDays(at(2026, 12, 7, 8));
  assert.equal(new Set(sources(s, 'harmony').map(event => event.day)).size, 6, 'the late lâmina never takes a day from the Harmonia');
});

test('Clareza do Planejamento: +1 Ar for planning ahead, at most 10 a week; +10% in Ar when done', () => {
  const { s } = setup();
  const now = new Date();
  const week = periodo.periodOf('week', now);
  const today = periodo.keyOf(now);
  const later = periodo.keyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 12));

  const relatorio = s().addTask({ title: 'Entregar relatório', elementId: 'fogo', dueScope: 'week' });
  assert.equal(relatorio.dueDate, week.end, 'saved with the last day of the week');
  assert.equal(relatorio.dueScope, 'week');
  assert.equal(relatorio.planningBonus.amount, 1);
  assert.equal(s().addTask({ title: 'Hoje', elementId: 'fogo', dueDate: today }).planningBonus, undefined, 'today is not planning ahead');
  assert.equal(s().addTask({ title: 'Sem data', elementId: 'fogo' }).planningBonus, undefined);

  const made = Array.from({ length: 10 }, (_, i) => s().addTask({ title: `Item ${i}`, elementId: 'terra', dueDate: later }));
  assert.deepEqual(made.map(task => task.planningBonus.amount), [1, 1, 1, 1, 1, 1, 1, 1, 1, 0], 'the eleventh of the week pays 0 but stays planned');
  assert.equal(sum(sources(s, 'planning')), 10);

  // Giving a day later pays once; changing it again pays nothing more.
  const loose = s().addTask({ title: 'Solto', elementId: 'terra' });
  s().deleteTask(made[0].id);
  s().updateTask(loose.id, { dueDate: later });
  assert.equal(s().tasks.find(task => task.id === loose.id).planningBonus.amount, 1, 'deleting a planned encargo frees its place');
  const stamp = s().tasks.find(task => task.id === loose.id).planningBonus;
  s().updateTask(loose.id, { dueScope: 'month' });
  assert.deepEqual(s().tasks.find(task => task.id === loose.id).planningBonus, stamp);
  assert.equal(s().tasks.find(task => task.id === loose.id).dueDate, periodo.periodOf('month', new Date(`${later}T12:00:00`)).end, 'the month of the day it had, which near the end of a month is the next one');

  // Done: 10% of what it paid, in Ar, also past the cap.
  s().completeTask(relatorio.id, 30);
  const done = s().tasks.find(task => task.id === relatorio.id);
  assert.ok(done.completionXp.amount > 0);
  assert.equal(done.completionXp.airPlan, Math.round(done.completionXp.amount * 0.1 * 1000) / 1000);
  s().completeTask(made[9].id, 10);
  assert.ok(s().tasks.find(task => task.id === made[9].id).completionXp.airPlan > 0);
  const unplanned = s().addTask({ title: 'Agora', elementId: 'fogo' });
  s().completeTask(unplanned.id, 10);
  assert.equal(s().tasks.find(task => task.id === unplanned.id).completionXp.airPlan, undefined);
  assert.ok(sources(s, 'planning').every(event => event.element === 'ar' && event.areaId === null));
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);

  // Undo takes the completion share back; the planning point stays with the encargo.
  s().uncompleteTask(relatorio.id);
  assert.equal(sources(s, 'planning').filter(event => event.subjectId === relatorio.id).length, 1);

  // Saved and read back the same, with no new kind of event on the server.
  const encoded = encodeCoreFaithfully(plain(s()));
  assert.ok(encoded, 'the saved format comes back exactly');
  assert.deepEqual([...new Set(encoded.events.map(event => event.kind))].filter(kind => !['cycle_completion', 'daily_entry', 'task_completion', 'execution', 'goal_bonus', 'clarity', 'day_close'].includes(kind)), []);
  const back = decodeCore(encoded);
  assert.deepEqual(back.tasks.find(task => task.id === relatorio.id).planningBonus, relatorio.planningBonus);
  assert.equal(back.tasks.find(task => task.id === relatorio.id).dueScope, 'week');
  assert.equal(back.user.xp_air, s().user.xp_air);
});

test('a step of an aggregator encargo planned ahead pays its 10% in Ar', () => {
  const { s } = setup();
  const task = s().addTask({ title: 'Faxina', elementId: 'terra', dueScope: 'month' });
  s().addTaskItem(task.id, { title: 'Pia', semanticType: 'VALUABLE', baseValue: 5 });
  s().completeTask(task.id, 20);
  const step = s().tasks.find(item => item.id === task.id).childItems[0];
  assert.ok(step.completionXp.amount > 0);
  assert.equal(step.completionXp.airPlan, Math.round(step.completionXp.amount * 0.1 * 1000) / 1000);
});
