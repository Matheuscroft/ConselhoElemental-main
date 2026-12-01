import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// The Evolução tab: XP per element over time, read only from the ledger.
const out = await build({ stdin: { contents: `export * from './src/lib/domain/xp-timeline';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { xpTimeline, eventDate } = mod.exports;

const ev = (over) => ({ id: crypto.randomUUID(), source: 'cycle', subjectId: null, occurredAt: null, day: null, element: 'terra', xp: 10, minutes: null, ruleset: null, ...over });

test('the selector is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('a calendar day wins over the moment; a bad date is undated', () => {
  assert.equal(eventDate({ day: '2026-11-30', occurredAt: '2026-12-01T02:00:00Z' }).getTime(), new Date(2026, 10, 30).getTime());
  const moment = new Date(2026, 10, 3, 23, 30);
  assert.equal(eventDate({ day: null, occurredAt: moment.toISOString() }).getTime(), new Date(2026, 10, 3).getTime());
  assert.equal(eventDate({ day: null, occurredAt: 'ontem' }), null);
});

test('weeks: buckets in local time, respecting the first day of the week', () => {
  const now = new Date(2026, 11, 1, 12); // Tuesday
  const events = [
    ev({ day: '2026-11-30', element: 'fogo', xp: 5 }), // Monday
    ev({ day: '2026-11-29', element: 'fogo', xp: 7 }), // Sunday
    ev({ occurredAt: new Date(2026, 10, 24, 9).toISOString(), source: 'task', element: 'agua', xp: 3 }),
    ev({ day: '2026-01-01', xp: 100 }), // outside the window
    ev({ occurredAt: null, xp: 4 }), // undated
  ];
  const sunday = xpTimeline(events, { granularity: 'week', count: 4, now, weekStartsOn: 0 });
  assert.equal(sunday.periods.length, 4);
  assert.equal(sunday.periods.at(-1).start, new Date(2026, 10, 29).getTime());
  assert.equal(sunday.periods.at(-1).byElement.fogo, 12, 'Sunday opens the week');
  assert.equal(sunday.periods.at(-2).byElement.agua, 3);
  assert.equal(sunday.total, 15);
  assert.equal(sunday.undatedXp, 4);
  const monday = xpTimeline(events, { granularity: 'week', count: 4, now, weekStartsOn: 1 });
  assert.equal(monday.periods.at(-1).byElement.fogo, 5);
  assert.equal(monday.periods.at(-2).byElement.fogo, 7, 'Sunday closes the week before');
});

test('months, and the origins: native and legacy workouts are both "workout"', () => {
  const now = new Date(2026, 11, 1);
  const events = [
    ev({ day: '2026-12-01', source: 'native', xp: 2.5 }),
    ev({ occurredAt: new Date(2026, 10, 15).toISOString(), source: 'workout', xp: 1.25 }),
    ev({ occurredAt: new Date(2026, 10, 15).toISOString(), source: 'bonus', element: 'ar', xp: 40 }),
    ev({ occurredAt: new Date(2026, 10, 2).toISOString(), source: 'step', element: 'agua', xp: 0.1 }),
    ev({ occurredAt: new Date(2026, 10, 2).toISOString(), source: 'step', element: 'agua', xp: 0.2 }),
  ];
  const result = xpTimeline(events, { granularity: 'month', count: 3, now });
  assert.deepEqual(result.periods.map(p => new Date(p.start).getMonth()), [9, 10, 11]);
  assert.deepEqual(result.periods[1].byElement, { terra: 1.25, agua: 0.3, fogo: 0, ar: 40 }, 'sums are rounded, not 0.30000000000000004');
  assert.equal(result.byOrigin.workout.terra, 3.75);
  assert.equal(result.byOrigin.bonus.ar, 40);
  assert.equal(result.byOrigin.step.agua, 0.3);
  assert.equal(result.total, 44.05);
});

test('a year boundary keeps calendar months', () => {
  const result = xpTimeline([], { granularity: 'month', count: 3, now: new Date(2027, 0, 10) });
  assert.deepEqual(result.periods.map(p => { const d = new Date(p.start); return `${d.getFullYear()}-${d.getMonth() + 1}`; }), ['2026-11', '2026-12', '2027-1']);
  assert.ok(result.periods.every(p => p.total === 0));
});
