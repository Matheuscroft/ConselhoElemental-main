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

test('a meta alcançada aponta o registro que a cruzou, na ordem em que foram feitos, e o quanto passou', () => {
  const r = (id, quantity, hora) => ({ id, quantity, recordedAt: `2026-12-04T${hora}:00.000Z` });
  const registros = [r('c', 500, '15:00'), r('a', 1500, '09:00'), r('b', 300, '12:00'), r('d', 200, '18:00')];
  const alcance = meta.metaAlcancada(registros, 2000);
  assert.equal(alcance.registro.id, 'c');
  assert.equal(alcance.excedenteMl, 500);
  assert.equal(meta.metaAlcancada(registros.slice(1, 3), 2000), null);
  assert.equal(meta.metaAlcancada([r('x', 2000, '10:00')], 2000).excedenteMl, 0);
  assert.equal(meta.metaAlcancada(registros, 0), null);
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

test('um valor livre soma como um recipiente, sem nomear nenhum, e respeita a mesma faixa', () => {
  const { store } = fixture();
  const prana = store.getState().user.pranaLevel;
  store.getState().saveHydrationProfile({ clima: 'ameno', metaManualMl: 1000 });
  store.getState().drinkWater('recipiente-garrafa');
  const livre = store.getState().drinkWaterAmount(500);
  const entrada = ciclo(store).dailyEntries.find(entry => entry.id === livre);
  assert.equal(entrada.quantity, 500);
  assert.equal('vesselId' in entrada, false);
  assert.equal(totalHoje(store), 1000);
  assert.equal(ciclo(store).completions.length, 1, 'o valor livre também alcança a meta');
  for (const invalido of [0, 10, 2001, 250.5, Number.NaN]) {
    assert.throws(() => store.getState().drinkWaterAmount(invalido), /volume inteiro entre 20 e 2000 ml/);
  }
  assert.equal(ciclo(store).dailyEntries.length, 2);
  store.getState().undoWater(livre);
  assert.equal(totalHoje(store), 500);
  assert.equal(ciclo(store).completions.length, 0);
  assert.equal(store.getState().user.pranaLevel, prana);
});

test('cada registro guarda a meta do dia: mudar a meta hoje muda a de hoje, nunca a dos dias passados', () => {
  const { store } = fixture();
  const ontem = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const chave = data => ciclo(store).dailyEntries.find(entry => entry.dateKey === data)?.dateKey;
  store.getState().saveHydrationProfile({ clima: 'ameno', metaManualMl: 2500 });
  store.getState().drinkWater('recipiente-garrafa-1l', ontem);
  store.getState().drinkWaterAmount(2000, ontem);
  store.getState().drinkWater('recipiente-garrafa');
  const [registroDeOntem] = ciclo(store).dailyEntries;
  const diaDeOntem = registroDeOntem.dateKey, diaDeHoje = ciclo(store).dailyEntries.at(-1).dateKey;
  assert.ok(chave(diaDeOntem) && diaDeOntem !== diaDeHoje);
  assert.deepEqual(ciclo(store).dailyEntries.map(entry => entry.target), [2500, 2500, 2500]);
  assert.equal(meta.metaDoDia(ciclo(store).dailyEntries, diaDeOntem), 2500);

  store.getState().saveHydrationProfile({ clima: 'ameno', metaManualMl: 3000 });
  assert.equal(meta.metaDoDia(ciclo(store).dailyEntries, diaDeOntem), 2500, 'ontem guarda a meta de ontem: 3 L contra 2,5 L');
  assert.equal(meta.metaDoDia(ciclo(store).dailyEntries, diaDeHoje), 3000, 'hoje passa a valer a nova meta');
  assert.equal(dailyQuantity(ciclo(store).dailyEntries, ontem, 'ml').total, 3000);
  assert.equal(ciclo(store).completions.length, 1, 'ontem concluído com a meta de ontem');
  store.getState().drinkWater('recipiente-copo', ontem);
  assert.equal(ciclo(store).dailyEntries.at(-1).target, 2500, 'lançar depois num dia passado usa a meta daquele dia');
  assert.equal(meta.metaDoDia([], diaDeHoje), null);
  assert.equal(meta.metaDoDia([{ dateKey: diaDeHoje, recordedAt: '2026-12-04T10:00:00.000Z', quantity: 200 }], diaDeHoje), null, 'registros antigos sem meta');
});

test('os botões do cartão são os recipientes mais usados, sem canecas nem escondidos, e na ordem da lista', () => {
  const lista = [
    { id: 'copo', tipo: 'copo' }, { id: 'caneca', tipo: 'caneca' }, { id: 'garrafa', tipo: 'garrafa' },
    { id: 'squeeze', tipo: 'squeeze' }, { id: 'velho', tipo: 'garrafa', arquivado: true },
  ];
  const uso = (vesselId, hora) => ({ vesselId, recordedAt: `2026-12-04T${hora}:00.000Z` });
  const registros = [uso('squeeze', '09:00'), uso('copo', '08:00'), uso('velho', '11:00'), uso('caneca', '12:00')];
  const ids = (quantos, extra = []) => meta.recipientesRapidos(lista, [...registros, ...extra], quantos).map(item => item.id);
  assert.deepEqual(ids(0), []);
  assert.deepEqual(ids(1), ['squeeze'], 'o último usado');
  assert.deepEqual(ids(2), ['copo', 'squeeze']);
  assert.deepEqual(ids(4), ['copo', 'garrafa', 'squeeze']);
  assert.deepEqual(ids(2, [uso('copo', '13:00')]), ['copo', 'squeeze'], 'tocar de novo não troca os botões de lugar');
});

test('bater a meta paga o mesmo total, 70% em Terra e 30% em Água › Fonte, e desfazer devolve os dois', () => {
  const { store } = fixture(), s = () => store.getState();
  s().ensureHydrationHabit();
  s().saveHydrationProfile({ clima: 'ameno', metaManualMl: 1000 });
  s().completeHydrationDay(hoje(), 0);
  const [conclusao] = ciclo(store).completions;
  assert.equal(conclusao.xpAwarded, 5);
  assert.deepEqual(conclusao.xpShares.map(({ areaId, subareaId, elementId, xp }) => [areaId, subareaId, elementId, xp]), [
    ['area-nutricao', 'sub-nutricao-hidratacao', 'terra', 3.5], ['area-fonte', 'sub-fonte-beber', 'agua', 1.5],
  ]);
  assert.deepEqual([s().user.xp_earth, s().user.xp_water], [3.5, 1.5]);
  s().uncheckHydrationDay(hoje());
  assert.deepEqual([s().user.xp_earth, s().user.xp_water], [0, 0]);
});

test('um ciclo de antes da divisão ganha a Fonte ao beber, sem mexer no que já pagou; áreas da pessoa ficam', () => {
  const antigo = areas => {
    const { store } = fixture(), s = () => store.getState();
    const { id } = s().ensureHydrationHabit();
    s().updateHabit(id, { dailyTracking: { target: 1000, step: 250, unit: 'ml' }, areaSecondaryId1: null, subareaSecondaryId1: null, ...areas });
    return { store, s, id };
  };
  const { store, s, id } = antigo({});
  const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  s().completeHabit(id, 0, ontem);
  assert.equal(ciclo(store).completions[0].xpShares, undefined);
  s().drinkWaterAmount(1000);
  assert.equal(ciclo(store).areaSecondaryId1, 'area-fonte');
  assert.equal(ciclo(store).completions.length, 2);
  assert.equal(ciclo(store).completions[0].xpShares, undefined, 'a conclusão antiga continua como foi paga');
  assert.equal(ciclo(store).completions[1].xpShares.length, 2);
  for (const areas of [{ areaSecondaryId1: 'area-lazer' }, { areaId: 'area-sono', subareaId: null }]) {
    const pessoal = antigo(areas);
    pessoal.s().drinkWaterAmount(200);
    assert.equal(ciclo(pessoal.store).areaSecondaryId1, areas.areaSecondaryId1 ?? null);
  }
});

test('o contador genérico dos Ciclos não reconfigura a Hidratação', () => {
  const { store } = fixture();
  const habit = store.getState().ensureHydrationHabit();
  assert.throws(() => store.getState().configureHabitDailyTracking(habit.id, { target: 3, step: 1, unit: 'L' }), /módulo de Hidratação/);
  assert.equal(store.getState().ensureHydrationHabit().id, habit.id);
});

test('marcar o ciclo lança o que faltava (em partes de até 2 L) e conclui; desmarcar apaga só o que a marcação lançou', () => {
  const { store } = fixture();
  store.getState().ensureHydrationHabit();
  store.getState().saveHydrationProfile({ clima: 'ameno', metaManualMl: 3000 });
  store.getState().drinkWaterAmount(500, hoje());
  const prana = store.getState().user.prana;
  store.getState().completeHydrationDay(hoje(), 0);
  assert.equal(totalHoje(store), 3000);
  assert.equal(ciclo(store).completions.length, 1);
  assert.deepEqual(ciclo(store).dailyEntries.filter(item => item.fromCheck).map(item => item.quantity), [2000, 500]);
  assert.equal(meta.passouDoLimiteNaHora(ciclo(store).dailyEntries, new Date()), false, 'o resumo do dia não dispara o aviso de excesso');
  store.getState().uncheckHydrationDay(hoje());
  assert.equal(totalHoje(store), 500);
  assert.equal(ciclo(store).completions.length, 0);
  assert.equal(store.getState().user.prana, prana);
});

test('desmarcar um dia enchido aos goles tira só os mais recentes, até ficar abaixo da meta', () => {
  const registro = (id, quantity, minuto, extra) => ({ id, quantity, recordedAt: `2026-12-07T10:${minuto}:00.000Z`, ...extra });
  const goles = [registro('a', 1000, '00'), registro('b', 800, '10'), registro('c', 300, '20')];
  assert.deepEqual(meta.registrosAoDesmarcar(goles, 2000), { ids: ['c'], mlBebidos: 300 });
  assert.deepEqual(meta.registrosAoDesmarcar([goles[0], registro('m', 1000, '30', { fromCheck: true })], 2000), { ids: ['m'], mlBebidos: 0 });
  assert.deepEqual(meta.registrosAoDesmarcar([goles[0]], 2000), { ids: [], mlBebidos: 0 });
});
