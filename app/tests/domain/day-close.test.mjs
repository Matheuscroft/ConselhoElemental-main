import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Closing the day: Harmonia do dia and the milestones of each ciclo (02-Motor §9; Matheus, 01/12/2026).
const bundle = async entry => {
  const out = await build({ stdin: { contents: `export * from '${entry}';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return { ...mod.exports, inputs: Object.keys(out.metafile.inputs) };
};
const days = await bundle('./src/lib/domain/day-close');
const { collectLedger, reconcileXp } = await bundle('./src/lib/domain/ledger');
const { encodeCore, decodeCore, canonicalJson } = await bundle('./src/lib/domain/format2');
const { mergeProgressSnapshots } = await bundle('./src/lib/backup/account-merge');
const plain = value => JSON.parse(JSON.stringify(value));
const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
const zero = { fogo: 0, agua: 0, ar: 0, terra: 0 };

/** A store whose ciclos already existed in November, so every December day schedules them. */
function setup() {
  const f = fixture(), s = () => f.core.getState();
  const habit = name => {
    // An area of Água: with no area the points wait for one (10/12/2026).
    const h = s().addHabit({ title: name, elementId: 'agua', areaId: 'area-emocoes', recurrenceType: 'DAILY', recurrenceConfig: {} });
    f.core.setState(state => ({ habits: state.habits.map(item => item.id === h.id ? { ...item, createdAt: at(2026, 11, 1), startDate: at(2026, 11, 1) } : item) }));
    return h;
  };
  return { f, s, habit };
}
const sources = (s, source) => collectLedger({ core: plain(s()) }).filter(event => event.source === source);

test('the day closer is pure', () => {
  assert.deepEqual(days.inputs.filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('what was due: ciclos scheduled that day, active sequences and encargos with that date', () => {
  const state = {
    habits: [
      { id: 'daily', recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01', elementId: 'fogo', areaId: 'area-carreira' },
      { id: 'mondays', recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [1] }, createdAt: '2026-11-01', elementId: 'ar' },
      { id: 'later', recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-12-10', elementId: 'ar' },
      { id: 'member', recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01', elementId: 'ar', controlledBySequenceId: 'seq' },
    ],
    cycleSequences: [{ id: 'seq', status: 'ACTIVE', recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01' }, { id: 'off', status: 'PAUSED', recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01' }],
    tasks: [{ id: 'due', dueDate: '2026-12-02' }, { id: 'other', dueDate: '2026-12-03' }, { id: 'none' }],
  };
  assert.deepEqual(days.dueOnDate(state, '2026-12-02'), [{ ref: 'habit:daily', element: 'fogo' }, { ref: 'sequence:seq', element: null }, { ref: 'task:due', element: null }]);
  assert.deepEqual(days.dueOnDate(state, '2026-12-07').map(item => item.ref), ['habit:daily', 'habit:mondays', 'sequence:seq'], 'a Monday');
});

test('closing: past days from the start of the rules, never today, never twice', () => {
  assert.deepEqual(days.daysToClose([], at(2026, 12, 1)), [], 'nothing before the rules started');
  assert.deepEqual(days.daysToClose([], at(2026, 12, 4, 0, 5)), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual(days.daysToClose([{ id: '2026-12-02' }], at(2026, 12, 4)), ['2026-12-01', '2026-12-03']);
});

test('Harmonia: a day with everything due completed pays 25 in each element; completing later pays, undoing takes it back', () => {
  const { s, habit } = setup();
  const h = habit('Água');
  s().completeHabit(h.id, 5, at(2026, 12, 1));
  s().completeHabit(h.id, 5, at(2026, 12, 2));
  assert.equal(s().closePastDays(at(2026, 12, 4, 8)), 3);
  assert.deepEqual(s().user.dayCloses.map(close => close.id), ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual([...new Set(sources(s, 'harmony').map(event => event.day))], ['2026-12-01', '2026-12-02']);
  assert.equal(s().closePastDays(at(2026, 12, 4, 9)), 0, 'a day is closed once');
  const fire = s().user.xp_fire;
  s().completeHabit(h.id, 5, at(2026, 12, 3));
  assert.deepEqual([...new Set(sources(s, 'harmony').map(event => event.day))], ['2026-12-01', '2026-12-02', '2026-12-03'], 'the forgotten completion counts');
  assert.ok(s().user.xp_fire >= fire + 25);
  s().uncompleteHabit(h.id, at(2026, 12, 1));
  assert.deepEqual([...new Set(sources(s, 'harmony').map(event => event.day))], ['2026-12-02', '2026-12-03']);
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero, 'XP is exactly the sum of the events');
});

test('an encargo with that date must be completed too; a day with nothing due pays nothing', () => {
  const { s, habit } = setup();
  const h = habit('Água');
  const task = s().addTask({ title: 'Entregar', elementId: 'terra', dueDate: '2026-12-02' });
  s().completeHabit(h.id, 5, at(2026, 12, 2));
  s().closePastDays(at(2026, 12, 3));
  assert.equal(sources(s, 'harmony').length, 0);
  s().completeTask(task.id, 10);
  assert.deepEqual([...new Set(sources(s, 'harmony').map(event => event.day))], ['2026-12-02']);
  const empty = setup();
  empty.s().closePastDays(at(2026, 12, 3));
  assert.equal(sources(empty.s, 'harmony').length, 0, 'never impecável by emptiness');
});

test('hydration stays out of the Harmonia: below the goal never blocks the day, and alone it pays nothing', () => {
  const { f, s, habit } = setup();
  const h = habit('Meditar');
  const water = habit('Hidratação');
  f.core.setState(state => ({ habits: state.habits.map(item => item.id === water.id ? { ...item, sourceModule: 'modulo_hidratacao' } : item) }));
  s().completeHabit(h.id, 5, at(2026, 12, 1));
  s().closePastDays(at(2026, 12, 3));
  assert.ok(s().user.dayCloses[0].due.some(item => item.ref === `habit:${water.id}`), 'still listed as due that day');
  assert.deepEqual([...new Set(sources(s, 'harmony').map(event => event.day))], ['2026-12-01'], 'the day without water is impecável; the day with nothing else done is not');
  const only = setup();
  const alone = only.habit('Hidratação');
  only.f.core.setState(state => ({ habits: state.habits.map(item => item.id === alone.id ? { ...item, sourceModule: 'modulo_hidratacao' } : item) }));
  only.s().completeHabit(alone.id, 0, at(2026, 12, 1));
  only.s().closePastDays(at(2026, 12, 2));
  assert.equal(sources(only.s, 'harmony').length, 0, 'never impecável by water alone');
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
});

test('milestones: a ciclo with every occurrence of a whole week (Monday to Sunday) pays 20, of a whole month 80', () => {
  const { s, habit } = setup();
  const h = habit('Água'), partial = habit('Às vezes');
  for (let d = 1; d <= 31; d++) s().completeHabit(h.id, 5, at(2026, 12, d));
  for (const d of [8, 9, 10]) s().completeHabit(partial.id, 5, at(2026, 12, d));
  s().closePastDays(at(2027, 1, 1, 8));
  const milestones = sources(s, 'milestone').filter(event => event.subjectId === h.id);
  // Whole weeks of December under the rules: 7–13, 14–20, 21–27 (30/11–6/12 started before the rules; 28/12–3/1 is not over).
  assert.deepEqual(milestones.filter(event => event.id.includes(':week:')).map(event => event.id.split(':')[2]), ['2026-12-07', '2026-12-14', '2026-12-21']);
  assert.deepEqual(milestones.filter(event => event.id.includes(':month:')).map(event => [event.id.split(':')[2], event.xp, event.element]), [['2026-12', 80, 'agua']]);
  assert.ok(milestones.every(event => event.element === 'agua' && (event.xp === 20 || event.xp === 80)));
  assert.equal(sources(s, 'milestone').filter(event => event.subjectId === partial.id).length, 0, 'a missed occurrence means no milestone');
  assert.deepEqual(reconcileXp({ core: plain(s()) }).unexplained, zero);
});

test('format 2 keeps the closed days in events and rebuilds the same XP', () => {
  const { f, s, habit } = setup();
  const h = habit('Água');
  s().completeHabit(h.id, 5, at(2026, 12, 1));
  s().closePastDays(at(2026, 12, 3));
  const snapshot = plain(f.captureProgress('http://fixture.test'));
  const encoded = encodeCore(snapshot.stores.core.state);
  assert.equal('dayCloses' in encoded.user, false);
  assert.equal(encoded.events.filter(event => event.kind === 'day_close').length, 2);
  const decoded = decodeCore(encoded, snapshot.stores.fitness.state);
  assert.equal(canonicalJson(decoded.user), canonicalJson(snapshot.stores.core.state.user), 'closed days and XP (with the Harmonia) come back');
});

test('two devices closing the same day keep one record of it', () => {
  const a = setup(), b = setup();
  a.s().closePastDays(at(2026, 12, 3, 7));
  b.s().closePastDays(at(2026, 12, 3, 9));
  const local = plain(a.f.captureProgress('http://fixture.test')), remote = plain(b.f.captureProgress('http://fixture.test'));
  const merged = mergeProgressSnapshots(null, local, remote).snapshot;
  assert.deepEqual(merged.stores.core.state.user.dayCloses.map(close => close.id), ['2026-12-01', '2026-12-02']);
});
