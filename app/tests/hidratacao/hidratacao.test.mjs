import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';
const meta = loadComponent('src/lib/hidratacao/meta.ts');
const { dailyQuantity } = loadComponent('src/lib/cycles/daily-tracking.ts');

const hoje = () => new Date();
const ciclo = store => store.getState().habits.find(habit => habit.sourceModule === 'modulo_hidratacao');
const totalHoje = store => dailyQuantity(ciclo(store).dailyEntries, hoje(), 'ml').total;

test('meta: base por peso limitada, clima, gestação e lactação somam; sem peso usa 2 L; manual substitui', () => {
  assert.equal(meta.calcularMetaDiaria({ clima: 'ameno' }).metaMl, 2000);
  assert.equal(meta.calcularMetaDiaria({ clima: 'ameno', pesoKg: 70 }).metaMl, 2450);
  assert.equal(meta.calcularMetaDiaria({ clima: 'ameno', pesoKg: 30 }).metaMl, 1500);
  assert.equal(meta.calcularMetaDiaria({ clima: 'ameno', pesoKg: 200 }).metaMl, 4000);
  assert.equal(meta.calcularMetaDiaria({ clima: 'quente', pesoKg: 70 }).metaMl, 2450 + 250);
  assert.equal(meta.calcularMetaDiaria({ clima: 'muito_quente', pesoKg: 70, gestante: true }).metaMl, 2450 + 500 + 300);
  assert.equal(meta.calcularMetaDiaria({ clima: 'muito_quente', pesoKg: 200, lactante: true }).metaMl, 5000, 'teto calculado');
  const manual = meta.calcularMetaDiaria({ clima: 'quente', pesoKg: 70, metaManualMl: 1800 });
  assert.deepEqual([manual.metaMl, manual.manual], [1800, true]);
  const partes = meta.calcularMetaDiaria({ clima: 'quente', pesoKg: 70 }).partes;
  assert.equal(partes.reduce((s, p) => s + p.ml, 0), 2700);
});

test('validações de perfil e recipiente recusam valores fora da faixa', () => {
  assert.throws(() => meta.validarPerfil({ clima: 'ameno', pesoKg: 10 }));
  assert.throws(() => meta.validarPerfil({ clima: 'ameno', metaManualMl: 100 }));
  assert.throws(() => meta.validarPerfil({ clima: 'tropical' }));
  assert.deepEqual(meta.validarPerfil({ clima: 'ameno', pesoKg: 72.36, gestante: false }), { clima: 'ameno', pesoKg: 72.4 });
  assert.throws(() => meta.validarRecipiente('', 300, 'copo'));
  assert.throws(() => meta.validarRecipiente('Balde', 5000, 'garrafa'));
  assert.throws(() => meta.validarRecipiente('Copo', 250.5, 'copo'));
  assert.deepEqual(meta.validarRecipiente('  Térmica  ', 600, 'garrafa'), { nome: 'Térmica', volumeMl: 600, tipo: 'garrafa' });
});

test('leitura das configurações devolve os recipientes padrão que faltarem e ignora lixo', () => {
  const lido = meta.readHydrationSettings({ recipientes: [{ id: 'x', nome: 'Meu', volumeMl: 450, tipo: 'copo', padrao: false }, { lixo: true }], perfil: { clima: '??', pesoKg: 80 } });
  assert.equal(lido.recipientes[0].id, 'x');
  assert.equal(lido.recipientes.length, 1 + meta.RECIPIENTES_PADRAO.length);
  assert.deepEqual(lido.perfil, { clima: 'ameno', pesoKg: 80 });
  assert.equal(meta.readHydrationSettings(undefined).recipientes.length, meta.RECIPIENTES_PADRAO.length);
});

test('aviso de excesso olha só a última hora', () => {
  const agora = new Date('2026-12-04T15:00:00Z');
  const reg = (ml, min) => ({ quantity: ml, recordedAt: new Date(agora.getTime() - min * 60000).toISOString() });
  assert.equal(meta.passouDoLimiteNaHora([reg(500, 10), reg(500, 30)], agora), false);
  assert.equal(meta.passouDoLimiteNaHora([reg(500, 10), reg(600, 30)], agora), true);
  assert.equal(meta.passouDoLimiteNaHora([reg(500, 10), reg(600, 70)], agora), false);
});

test('beber cria um único ciclo de Hidratação em Terra › Nutrição e registra o volume do recipiente', () => {
  const { store } = fixture();
  store.getState().drinkWater('recipiente-garrafa');
  store.getState().drinkWater('recipiente-copo');
  const habits = store.getState().habits.filter(habit => habit.sourceModule === 'modulo_hidratacao');
  assert.equal(habits.length, 1);
  const [habit] = habits;
  assert.deepEqual([habit.areaId, habit.subareaId, habit.elementId, habit.recurrenceType], ['area-nutricao', 'sub-nutricao-hidratacao', 'terra', 'DAILY']);
  assert.deepEqual(habit.dailyTracking, { target: 2000, step: 250, unit: 'ml' });
  assert.deepEqual(habit.dailyEntries.map(entry => [entry.quantity, entry.vesselId]), [[500, 'recipiente-garrafa'], [200, 'recipiente-copo']]);
  assert.equal(totalHoje(store), 700);
});

test('alcançar a meta conclui o ciclo uma vez, desfazer abaixo dela tira a conclusão, e o Prana não muda', () => {
  const { store } = fixture();
  const prana = store.getState().user.pranaLevel;
  store.getState().saveHydrationProfile({ clima: 'ameno', metaManualMl: 1000 });
  const ids = [store.getState().drinkWater('recipiente-garrafa')];
  assert.equal(ciclo(store).completions.length, 0);
  ids.push(store.getState().drinkWater('recipiente-garrafa'));
  assert.equal(ciclo(store).completions.length, 1);
  store.getState().drinkWater('recipiente-copo');
  assert.equal(ciclo(store).completions.length, 1, 'passar da meta não conclui de novo');
  assert.equal(store.getState().user.pranaLevel, prana);
  const xp = store.getState().user.xp_earth;
  assert.ok(xp > 0, 'conclusão comum de ciclo pontua Terra');
  store.getState().undoWater(ids[1]);
  assert.equal(totalHoje(store), 700);
  assert.equal(ciclo(store).completions.length, 0);
  assert.equal(store.getState().user.xp_earth, 0);
  assert.equal(store.getState().user.pranaLevel, prana);
});

test('mudar a meta para baixo conclui com o que já foi bebido; recipientes próprios e arquivados', () => {
  const { store } = fixture();
  store.getState().drinkWater('recipiente-squeeze');
  store.getState().drinkWater('recipiente-squeeze');
  assert.equal(ciclo(store).completions.length, 0);
  store.getState().saveHydrationProfile({ clima: 'ameno', metaManualMl: 1500 });
  assert.equal(ciclo(store).dailyTracking.target, 1500);
  assert.equal(ciclo(store).completions.length, 1);

  const meu = store.getState().addHydrationVessel('Térmica', 600, 'garrafa');
  store.getState().drinkWater(meu.id);
  assert.equal(totalHoje(store), 2100);
  store.getState().setHydrationVesselArchived(meu.id, true);
  assert.throws(() => store.getState().drinkWater(meu.id), /recipiente disponível/);
  assert.equal(store.getState().user.hydration.recipientes.find(item => item.id === meu.id).arquivado, true);
});

test('o contador genérico dos Ciclos não reconfigura a Hidratação', () => {
  const { store } = fixture();
  const habit = store.getState().ensureHydrationHabit();
  assert.throws(() => store.getState().configureHabitDailyTracking(habit.id, { target: 3, step: 1, unit: 'L' }), /módulo de Hidratação/);
  assert.equal(store.getState().ensureHydrationHabit().id, habit.id);
});
