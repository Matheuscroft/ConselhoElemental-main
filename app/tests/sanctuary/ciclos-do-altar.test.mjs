import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// O altar do dia só conta e mostra os ciclos de hoje, pela mesma regra de Ciclos (`getHabitsForDate`).
const out = await build({ entryPoints: ['src/lib/sanctuary/ciclos-do-altar.ts'], bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const { ciclosDoAltar, proximoCicloDe } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);

// Quarta-feira, 23/12/2026, no meio do dia.
const HOJE = new Date(2026, 11, 23, 12), INICIO = new Date(2026, 10, 1, 12), QUARTA = 3, QUINTA = 4;
const TODOS = [0, 1, 2, 3, 4, 5, 6];
const conta = () => {
  const { core } = fixture();
  const s = () => core.getState();
  const criar = (title, extra = {}) => s().addHabit({ title, elementId: 'terra', startDate: INICIO, recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: TODOS }, ...extra });
  const altar = (dia = HOJE) => ciclosDoAltar(s().getHabitsForDate(dia), dia);
  return { core, s, criar, altar, nomes: dia => altar(dia).map(ciclo => ciclo.habit.title) };
};

test('ciclo encerrado não conta nem vira o próximo; no último dia ainda vale', () => {
  const { criar, altar, nomes } = conta();
  criar('Encerrado', { recurrenceConfig: { daysOfWeek: TODOS, until: '2026-12-22' } });
  assert.deepEqual(altar(), []);
  assert.equal(proximoCicloDe(altar(), 'terra'), undefined);
  assert.deepEqual(nomes(new Date(2026, 11, 22, 12)), ['Encerrado']);
  criar('Termina hoje', { recurrenceConfig: { daysOfWeek: TODOS, until: '2026-12-23' } });
  assert.deepEqual(nomes(), ['Termina hoje']);
});

test('ciclo fora do dia ou que ainda não começou não aparece hoje', () => {
  const { criar, nomes } = conta();
  criar('De quinta', { recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [QUINTA] } });
  criar('De quarta', { recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [QUARTA] } });
  criar('Começa amanhã', { startDate: new Date(2026, 11, 24, 12) });
  assert.deepEqual(nomes(), ['De quarta']);
});

test('ciclo de período e "da última vez" não viram pendência do dia (ADR-009)', () => {
  const { criar, nomes } = conta();
  criar('Uma vez no mês', { recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month' } });
  criar('Da última vez', { recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 30, anchor: '2026-12-01', fromLast: true } });
  assert.deepEqual(nomes(), []);
});

test('feito hoje conta como feito e cede a vez ao que falta; feito ontem não vale por hoje', () => {
  const { s, criar, altar } = conta();
  const a = criar('A'), b = criar('B');
  s().completeHabit(a.id, 0, HOJE);
  s().completeHabit(b.id, 0, new Date(2026, 11, 22, 12));
  assert.deepEqual(altar().map(ciclo => [ciclo.habit.title, ciclo.feito]), [['A', true], ['B', false]]);
  assert.equal(proximoCicloDe(altar(), 'terra').habit.title, 'B');
  s().completeHabit(b.id, 0, HOJE);
  assert.deepEqual([proximoCicloDe(altar(), 'terra').habit.title, proximoCicloDe(altar(), 'terra').feito], ['A', true], 'com todos feitos, mostra o primeiro como feito');
});

test('a contagem por elemento só soma o que é de hoje, e o treino fica no cartão dele', () => {
  const { criar, altar } = conta();
  criar('Terra de hoje');
  criar('Terra encerrado', { recurrenceConfig: { daysOfWeek: TODOS, until: '2026-12-01' } });
  criar('Fogo de quinta', { elementId: 'fogo', recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [QUINTA] } });
  criar('Treino', { sourceModule: 'modulo_treino' });
  const de = elemento => altar().filter(ciclo => ciclo.habit.elementId === elemento).length;
  assert.deepEqual([de('terra'), de('fogo')], [1, 0]);
});

test('na rotação só o ciclo da vez aparece', () => {
  const { core, criar, nomes } = conta();
  const a = criar('Vez 1'), b = criar('Vez 2');
  const seq = core.getState().createCycleSequence({ name: 'Rotação', recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: TODOS }, startDate: INICIO });
  assert.ok(seq, 'a rotação foi criada');
  core.getState().addHabitToSequence(seq.id, a.id); core.getState().addHabitToSequence(seq.id, b.id);
  assert.equal(nomes().length, 1);
});

test('os dois lugares do altar usam a regra do dia, e não a lista inteira de ciclos', () => {
  for (const caminho of ['src/components/elemental/SanctuaryRituals.tsx', 'src/components/sanctuary/FioDaConstancia.tsx']) {
    const fonte = readFileSync(caminho, 'utf8');
    assert.match(fonte, /ciclosDoAltar\(getHabitsForDate\(agora\), agora\)/, caminho);
    assert.ok(!/lastCompletedAt|habits\.filter/.test(fonte), caminho);
  }
});
