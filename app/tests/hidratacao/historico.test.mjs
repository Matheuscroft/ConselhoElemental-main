import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';
const h = loadComponent('src/lib/hidratacao/historico.ts');
const { dailyDateKey } = loadComponent('src/lib/cycles/daily-tracking.ts');

const ciclo = store => store.getState().habits.find(habit => habit.sourceModule === 'modulo_hidratacao');
const r = (id, dateKey, quantity, target, recordedAt = `${dateKey}T15:00:00.000Z`) => ({ id, dateKey, quantity, unit: 'ml', recordedAt, ...(target ? { target } : {}) });

test('histórico: um dia por barra até hoje, cada um com a meta que valeu nele', () => {
  const registros = [r('a', '2026-12-22', 1500, 2000), r('b', '2026-12-22', 600, 2000), r('c', '2026-12-24', 2100, 2500), r('d', '2026-11-30', 900)];
  const dias = h.diasDoHistorico(registros, '2026-12-24', 7, 2500);
  assert.deepEqual(dias.map(item => item.dia), ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']);
  assert.deepEqual([dias[4].total, dias[4].meta, dias[4].bateu], [2100, 2000, true]);
  assert.deepEqual([dias[6].total, dias[6].meta, dias[6].bateu], [2100, 2500, false], 'o mesmo volume, com outra meta');
  assert.deepEqual([dias[5].total, dias[5].meta, dias[5].bateu], [0, 2500, false]);
  const trinta = h.diasDoHistorico(registros, '2026-12-24', 30, 2500);
  assert.deepEqual([trinta.length, trinta[0].dia, trinta[4].dia, trinta[4].total], [30, '2026-11-25', '2026-11-29', 0]);
  assert.equal(trinta[5].total, 900, 'atravessa a virada do mês');
});

test('resumo: a média é só dos dias anotados, porque dia em branco não quer dizer sem água', () => {
  const dias = h.diasDoHistorico([r('a', '2026-12-22', 2000, 2000), r('b', '2026-12-24', 1000, 2000)], '2026-12-24', 7, 2000);
  assert.deepEqual(h.resumoDoHistorico(dias), { comRegistro: 2, batidos: 1, media: 1500 });
  assert.deepEqual(h.resumoDoHistorico(h.diasDoHistorico([], '2026-12-24', 7, 2000)), { comRegistro: 0, batidos: 0, media: 0 });
});

test('lançar: hoje e até 7 dias atrás, nunca no futuro nem antes de o ciclo existir', () => {
  const hoje = '2026-12-24', inicio = new Date(2026, 10, 1, 12);
  assert.deepEqual(['2026-12-24', '2026-12-23', '2026-12-17'].map(dia => h.podeLancar(dia, hoje, inicio)), [true, true, true]);
  assert.deepEqual(['2026-12-16', '2026-12-25'].map(dia => h.podeLancar(dia, hoje, inicio)), [false, false]);
  const recente = new Date(2026, 11, 22, 18);
  assert.deepEqual(['2026-12-22', '2026-12-21'].map(dia => h.podeLancar(dia, hoje, recente)), [true, false]);
  assert.deepEqual([h.podeLancar(hoje, hoje), h.podeLancar('2026-12-23', hoje)], [true, false]);
});

test('lançar num dia passado conclui aquele dia pela regra de sempre, sem tocar em hoje; desfazer devolve', () => {
  const { store } = fixture(), s = () => store.getState();
  s().ensureHydrationHabit();
  s().saveHydrationProfile({ clima: 'ameno', metaManualMl: 1000 });
  const hoje = dailyDateKey(new Date()), anteontem = h.diasAntes(hoje, 2);
  const id = s().drinkWaterAmount(1000, h.dataDoDia(anteontem));
  const dias = h.diasDoHistorico(ciclo(store).dailyEntries, hoje, 7, 1000);
  assert.deepEqual([dias[4].dia, dias[4].total, dias[4].bateu, dias[6].total], [anteontem, 1000, true, 0]);
  assert.equal(h.lancadoDepois(dias[4].registros[0]), true);
  assert.equal(ciclo(store).completions.length, 1);
  assert.equal(dailyDateKey(new Date(ciclo(store).completions[0].completionDate)), anteontem);
  assert.deepEqual([s().user.xp_earth, s().user.xp_water], [3.5, 1.5], 'os mesmos 5 pontos de um dia de meta batida');
  s().drinkWaterAmount(300, h.dataDoDia(anteontem));
  assert.equal(ciclo(store).completions.length, 1, 'passar da meta não paga de novo');
  s().undoWater(id);
  assert.equal(ciclo(store).completions.length, 0);
  assert.deepEqual([s().user.xp_earth, s().user.xp_water], [0, 0]);
  s().drinkWaterAmount(200);
  assert.equal(h.lancadoDepois(ciclo(store).dailyEntries.at(-1)), false);
});
