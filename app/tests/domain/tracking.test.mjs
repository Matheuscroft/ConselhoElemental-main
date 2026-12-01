import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Item 16b: minutes per area, adherence to the ciclos, workout volume — read only from what was recorded.
const bundle = async entry => {
  const out = await build({ stdin: { contents: `export * from '${entry}';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return { ...mod.exports, inputs: Object.keys(out.metafile.inputs) };
};
const tracking = await bundle('./src/lib/domain/tracking');
const volume = await bundle('./src/lib/workout/workout-volume');
const now = new Date(2026, 11, 20, 12);
const weeks = { granularity: 'week', count: 4, now, weekStartsOn: 1 };
const ev = over => ({ id: crypto.randomUUID(), source: 'cycle', subjectId: null, rootId: null, areaId: null, subareaId: null, occurredAt: null, day: null, element: 'agua', xp: 1, minutes: null, ruleset: null, ...over });

test('the selectors are pure', () => {
  for (const mod of [tracking, volume]) assert.deepEqual(mod.inputs.filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('minutes per area: executions with minutes in the window, most first; bonuses and other windows do not count', () => {
  const result = tracking.minutesByArea([
    ev({ day: '2026-12-15', areaId: 'area-saude', minutes: 30 }),
    ev({ day: '2026-12-16', areaId: 'area-saude', minutes: 15, source: 'task' }),
    ev({ day: '2026-12-16', areaId: 'area-estudos', minutes: 50, source: 'step' }),
    ev({ day: '2026-12-16', areaId: 'area-estudos', minutes: 99, source: 'spark' }),
    ev({ day: '2026-10-01', areaId: 'area-saude', minutes: 500 }),
    ev({ day: '2026-12-16', areaId: null, minutes: 20 }),
  ], weeks);
  assert.deepEqual(result.areas, [{ areaId: 'area-estudos', minutes: 50 }, { areaId: 'area-saude', minutes: 45 }]);
  assert.equal(result.total, 95);
});

test('adherence: due items of the closed days and how many were done, per period and per ciclo', () => {
  const core = {
    habits: [
      { id: 'a', completions: [{ id: '1', dateKey: '2026-12-14', completionDate: '2026-12-14T12:00:00' }, { id: '2', dateKey: '2026-12-15', completionDate: '2026-12-15T12:00:00' }] },
      { id: 'b', completions: [] },
    ],
    tasks: [{ id: 't', isCompleted: true }], sequenceMemberships: [],
    user: { dayCloses: [
      { id: '2026-12-14', due: [{ ref: 'habit:a', element: 'agua' }, { ref: 'habit:b', element: 'ar' }], closedAt: 'x' },
      { id: '2026-12-15', due: [{ ref: 'habit:a', element: 'agua' }, { ref: 'task:t', element: null }], closedAt: 'x' },
      { id: '2026-12-08', due: [{ ref: 'habit:b', element: 'ar' }], closedAt: 'x' },
    ] },
  };
  const result = tracking.cycleAdherence(core, weeks);
  const byStart = Object.fromEntries(result.periods.map(p => [new Date(p.start).getDate(), [p.done, p.due]]));
  assert.deepEqual(byStart[14], [3, 4], 'week of the 14th: a twice, the encargo; b missed');
  assert.deepEqual(byStart[7], [0, 1]);
  assert.deepEqual([result.done, result.due], [3, 5]);
  assert.deepEqual(result.cycles, [{ habitId: 'a', due: 2, done: 2 }, { habitId: 'b', due: 2, done: 0 }]);
});

test('workout volume: completed sessions per period, native and legacy, active time when there is one', () => {
  const native = { nativeHistory: [
    { id: 'n1', status: 'completed', completedAt: '2026-12-15T10:00:00', durationSeconds: 3600, activeDurationSeconds: 2400 },
    { id: 'n2', status: 'cancelled', completedAt: '2026-12-15T11:00:00', durationSeconds: 600 },
    { id: 'n3', status: 'completed', completedAt: '2026-12-08T10:00:00', durationSeconds: 1800 },
  ] };
  const legacy = { sessions: [
    { id: 'l1', status: 'completed', completedAt: '2026-12-16T09:00:00', durationSeconds: 900 },
    { id: 'n1', status: 'completed', completedAt: '2026-12-15T10:00:00', durationSeconds: 3600 },
  ] };
  const result = volume.workoutVolume({ native, legacy }, weeks);
  const byStart = Object.fromEntries(result.periods.map(p => [new Date(p.start).getDate(), [p.minutes, p.sessions]]));
  assert.deepEqual(byStart[14], [55, 2], '40 active minutes + 15; the same session is not counted twice');
  assert.deepEqual(byStart[7], [30, 1]);
  assert.deepEqual([result.minutes, result.sessions], [85, 3]);
});
