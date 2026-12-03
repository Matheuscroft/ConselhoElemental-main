import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// D.3 part 1: one name per field in encargos, ciclos and steps (docs/01-Domain-Core/00-Entidades.md §1).
const out = await build({ stdin: { contents: `export * from './src/lib/domain/canonical-fields';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { canonicalList, FIELD_SYNONYMS } = mod.exports;
const CORE = 'conselho-elemental-storage';

test('the conversion is pure: no stores, storage or network', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /stores|services|supabase|backup|sync/.test(path)), []);
});

test('the old name goes into the kept one only when that is empty; the old one is dropped; steps at any depth too; untouched lists stay the same array', () => {
  const steps = [{ id: 's', name: 'Passo antigo', childHabits: [{ id: 'n', name: 'Neto', title: '' }] }];
  const habits = [{ id: 'h', name: 'Ler', title: 'Ler', childHabits: steps }, { id: 'o', name: 'Só o antigo' }];
  const done = canonicalList(habits);
  assert.deepEqual(done, [
    { id: 'h', title: 'Ler', childHabits: [{ id: 's', title: 'Passo antigo', childHabits: [{ id: 'n', title: 'Neto' }] }] },
    { id: 'o', title: 'Só o antigo' },
  ]);
  assert.equal(habits[0].name, 'Ler', 'the input is not changed');
  const clean = [{ id: 'x', title: 'Novo', childItems: [{ id: 'y', title: 'Passo' }] }];
  assert.equal(canonicalList(clean), clean);
  // When both are set and differ, the kept field wins (none did on the account, measured 03/12/2026).
  assert.equal(canonicalList([{ id: 'd', name: 'antigo', title: 'atual' }])[0].title, 'atual');
  assert.deepEqual(FIELD_SYNONYMS.map(([old]) => old), ['name', 'areaPrimaryId', 'subareaPrimaryId']);
});

test('progress saved with the old field opens in single names, saves them back, and keeps every XP and score', () => {
  // Saved by the previous version: ciclos and their steps carried `name` beside `title`.
  const before = fixture(), s = () => before.core.getState();
  const habit = s().addHabit({ title: 'Ler', elementId: 'ar', plannedPoints: 4, plannedTimeMinutes: 10 });
  s().addHabitChild(habit.id, { title: 'Escolher livro', elementId: 'ar', plannedPoints: 2 });
  s().completeHabit(habit.id, 10);
  const saved = JSON.parse(before.memory.get(CORE));
  const addName = item => ({ ...item, name: item.title, ...(item.childHabits ? { childHabits: item.childHabits.map(addName) } : {}) });
  saved.state.habits = saved.state.habits.map(addName);
  const user = JSON.stringify(saved.state.user);

  const after = fixture([[CORE, JSON.stringify(saved)]]), t = () => after.core.getState();
  const walk = items => items.flatMap(item => [item, ...walk(item.childHabits ?? [])]);
  assert.deepEqual(walk(t().habits).map(item => [item.title, 'name' in item]), [['Ler', false], ['Escolher livro', false]]);
  assert.equal(JSON.stringify(t().user), user, 'XP and score are identical');
  assert.doesNotMatch(after.memory.get(CORE), /"name":"(Ler|Escolher livro)"/, 'saved back without the old field');
});

test('no code reads or writes the old field of a ciclo any more', () => {
  const types = readFileSync('src/types/index.ts', 'utf8');
  const habit = types.slice(types.indexOf('export interface Habit extends Action'), types.indexOf('// SEQUENCIA DE CICLOS'));
  assert.doesNotMatch(habit, /^\s*name:/m);
  for (const file of ['src/stores/app/habits.ts', 'src/stores/app/habit-children.ts', 'src/lib/progresso/eventos.ts', 'src/components/elemental/ActiveTimerBar.tsx']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /habitData\.name|habito\.name|acao\.name|activity\.name/, file);
  }
});
