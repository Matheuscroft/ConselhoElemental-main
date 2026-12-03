import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

const helper = (await build({ stdin: { contents: `export * from './src/lib/cycles/completion-day';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' })).outputFiles[0].text;

/** Runs `body` in a separate Node process with the given time zone, like a device elsewhere. */
function inZone(timeZone, body) {
  const script = `const module={exports:{}};(function(module,exports){${helper}})(module,module.exports);const {completionDay,completionDateKey}=module.exports;process.stdout.write(JSON.stringify((()=>{${body}})()));`;
  return JSON.parse(execFileSync(process.execPath, ['-e', script], { env: { ...process.env, TZ: timeZone }, encoding: 'utf8' }));
}

test('a cycle completed for 30/11 on a phone in UTC+1 counts for 30/11 on a notebook in Brasília', () => {
  // The phone stores local midnight of the chosen day and, now, that calendar day.
  const phone = inZone('Europe/Paris', `const at=new Date(2026,10,30);return {completionDate:at.toISOString(),dateKey:completionDateKey(at)};`);
  assert.deepEqual(phone, { completionDate: '2026-11-29T23:00:00.000Z', dateKey: '2026-11-30' });
  const notebook = inZone('America/Fortaleza', `const c=${JSON.stringify(phone)};return {withDay:completionDay(c).toDateString(),legacy:completionDay({completionDate:c.completionDate}).toDateString()};`);
  assert.equal(notebook.withDay, 'Mon Nov 30 2026');
  // Completions saved before the day was stored keep the old reading: the case Matheus saw.
  assert.equal(notebook.legacy, 'Sun Nov 29 2026');
});

test('completing a cycle stores the calendar day and every "done that day" check reads it', () => {
  const app = fixture();
  const habit = app.core.getState().addHabit({ title: 'Ler livro 20 minutos', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  const day = new Date(2026, 10, 30);
  app.core.getState().completeHabit(habit.id, 20, day);
  const completion = app.core.getState().habits.find(h => h.id === habit.id).completions[0];
  assert.equal(completion.dateKey, '2026-11-30');
  // Unchecking that day finds it through the stored day too.
  app.core.getState().uncompleteHabit(habit.id, day);
  assert.equal(app.core.getState().habits.find(h => h.id === habit.id).completions.length, 0);
});

test('a malformed stored day falls back to the saved instant instead of inventing a date', () => {
  const app = inZone('America/Fortaleza', `return [completionDay({completionDate:'2026-11-30T15:00:00.000Z',dateKey:'30/11/2026'}).toISOString(),completionDay({completionDate:'2026-11-30T15:00:00.000Z',dateKey:null}).toISOString()];`);
  assert.deepEqual(app, ['2026-11-30T15:00:00.000Z', '2026-11-30T15:00:00.000Z']);
});
