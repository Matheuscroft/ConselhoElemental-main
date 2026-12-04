import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const ler = (caminho) => readFileSync(new URL(`../../${caminho}`, import.meta.url), 'utf8');
function carregar(caminho) {
  const js = ts.transpileModule(ler(caminho), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modulo = { exports: {} };
  new Function('module', 'exports', 'require', js)(modulo, modulo.exports, () => ({}));
  return modulo.exports;
}
const { cyclePeriod, cycleTimeKey, cycleTimeLabel, cycleTimeMinutes, groupByDayPeriod, isValidCycleTime, periodOfMinutes } = carregar('src/components/cycles/cycle-time.ts');

test('só "HH:MM" de 24 horas vale como horário', () => {
  for (const ok of ['00:00', '07:30', '23:59']) assert.equal(isValidCycleTime(ok), true);
  for (const bad of ['24:00', '7:30', '07:60', '', 'manhã', null, 730]) assert.equal(isValidCycleTime(bad), false);
  assert.equal(cycleTimeMinutes('07:30'), 450);
  assert.equal(cycleTimeMinutes('lixo'), null);
});

test('a hora marcada decide a parte do dia nas fronteiras', () => {
  assert.equal(periodOfMinutes(0), 'madrugada'); assert.equal(periodOfMinutes(359), 'madrugada');
  assert.equal(periodOfMinutes(360), 'manha'); assert.equal(periodOfMinutes(719), 'manha');
  assert.equal(periodOfMinutes(720), 'tarde'); assert.equal(periodOfMinutes(1079), 'tarde');
  assert.equal(periodOfMinutes(1080), 'noite'); assert.equal(periodOfMinutes(1439), 'noite');
  assert.equal(cyclePeriod({ time: '13:00', period: 'noite' }), 'tarde'); // a hora vale mais que a parte escolhida
  assert.equal(cyclePeriod({ period: 'noite' }), 'noite');
  assert.equal(cyclePeriod({ time: 'inválido', period: 'manha' }), 'manha');
  assert.equal(cyclePeriod({}), null); assert.equal(cyclePeriod(undefined), null);
});

test('chave e rótulo: hora marcada, senão começo da parte do dia, senão nada', () => {
  assert.equal(cycleTimeKey({ time: '08:15' }), 495);
  assert.equal(cycleTimeKey({ period: 'tarde' }), 720);
  assert.equal(cycleTimeKey({}), null);
  assert.equal(cycleTimeLabel({ time: '08:15' }), '08:15');
  assert.equal(cycleTimeLabel({ period: 'manha' }), 'Manhã');
  assert.equal(cycleTimeLabel({}), null);
});

test('agrupar por parte do dia ordena pela hora, mantém a ordem original nos empates e põe "Sem horário" no fim', () => {
  const itens = [
    { id: 'a', c: {} }, { id: 'b', c: { time: '19:00' } }, { id: 'c', c: { time: '07:30' } },
    { id: 'd', c: { period: 'manha' } }, { id: 'e', c: {} }, { id: 'f', c: { time: '06:10' } }, { id: 'g', c: { period: 'tarde' } },
  ];
  const copia = structuredClone(itens);
  const secoes = groupByDayPeriod(itens, (item) => item.c);
  assert.deepEqual(secoes.map((s) => [s.label, s.items.map((i) => i.id)]), [
    ['Manhã', ['d', 'f', 'c']], // a manhã sem hora conta desde as 06:00, antes de 06:10 e 07:30
    ['Tarde', ['g']], ['Noite', ['b']], ['Sem horário', ['a', 'e']],
  ]);
  assert.deepEqual(itens, copia, 'a entrada não é alterada');
  assert.deepEqual(groupByDayPeriod([], () => ({})), []);
  assert.deepEqual(groupByDayPeriod([{ c: {} }], (i) => i.c).map((s) => s.label), ['Sem horário']);
});
