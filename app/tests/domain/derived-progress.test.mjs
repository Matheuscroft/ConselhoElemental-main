import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Item 13: values computed from the records are never saved.
const bundle = async entry => {
  const out = await build({ stdin: { contents: `export * from '${entry}';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return { ...mod.exports, inputs: Object.keys(out.metafile.inputs) };
};
const derived = await bundle('./src/lib/domain/derived-progress');
const { encodeCore } = await bundle('./src/lib/domain/format2');
const plain = value => JSON.parse(JSON.stringify(value));

test('the calculators are pure', () => {
  assert.deepEqual(derived.inputs.filter(path => /stores|services|supabase|backup/.test(path)), []);
});

test('streaks and points follow the records in the store; a value written by hand does not stick', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 10, new Date());
  const computed = { totalScore: s().user.totalScore, streak: s().user.streak, longestStreak: s().user.longestStreak };
  assert.equal(computed.streak, 1);
  s().updateUser({ streak: 99, longestStreak: 99, totalScore: 9999 });
  assert.deepEqual({ totalScore: s().user.totalScore, streak: s().user.streak, longestStreak: s().user.longestStreak }, computed);
  s().updateHabit(habit.id, { streak: 50, longestStreak: 50 });
  const stored = s().habits.find(item => item.id === habit.id);
  assert.deepEqual([stored.streak, stored.longestStreak], [1, 1]);
});

test('format 2 does not save them; reading rebuilds the same values', () => {
  const f = fixture(), s = () => f.core.getState();
  const habit = s().addHabit({ title: 'Respirar', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().addHabitChild(habit.id, { title: 'Contar', elementId: 'agua', plannedPoints: 2 });
  s().completeHabit(habit.id, 10, new Date());
  const core = plain(f.captureProgress('http://fixture.test')).stores.core.state;
  const encoded = encodeCore(core);
  for (const key of ['totalScore', 'streak', 'longestStreak']) assert.equal(key in encoded.user, false, key);
  // Encargos, ciclos and steps are one flat actions list in format 2 (D.3 parts 2 and 3).
  const habits = encoded.actions.filter(item => item.kind === 'habit');
  assert.equal(habits.length, 2);
  for (const h of habits) for (const key of ['streak', 'longestStreak', 'lastCompletedAt']) assert.equal(key in h, false, key);
});
