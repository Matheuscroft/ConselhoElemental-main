import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { perfilDoExercicio, musculosPrincipais, distribuicaoDosPesos } = loadComponent('src/lib/workout/exercise-muscles.ts');
const { contarCorpo, corpoDoPeriodo, nivelDoMusculo, fatiaDoMusculo, totalDaAba } = loadComponent('src/lib/workout/corpo-trabalhado.ts');
const { GLOBAL_CATALOG } = loadComponent('src/lib/workout/exercise-catalog.ts');
const { pesosDoCatalogo, idsDaTabela } = loadComponent('src/lib/workout/pesos-musculares.ts');

const plain = (valor) => JSON.parse(JSON.stringify(valor));
const pesos = (perfil) => Object.fromEntries(perfil.trabalha.map((m) => [m.musculo, m.peso]));
const doCatalogo = (legacyId) => GLOBAL_CATALOG.find((item) => item.legacyId === legacyId);

let proximo = 0;
const id = () => `00000000-0000-4000-8000-${String(++proximo).padStart(12, '0')}`;
const serie = (extra) => ({ id: id(), setNumber: 1, completed: true, loadFactor: 1, measureMode: 'reps', reps: 10, ...extra });
const exercicio = (definicao, series, extra = {}) => ({
  id: id(), exerciseId: definicao?.id ?? id(), exerciseNameSnapshot: definicao?.name ?? 'Meu exercício', modality: definicao?.modality ?? 'custom', order: 0, sets: series, ...extra,
});
const sessao = (quando, exercicios, extra = {}) => ({
  id: id(), nameSnapshot: 'Treino', status: 'completed', startedAt: quando, completedAt: quando, durationSeconds: 0, totalER: 0, effortLevel: 4, exerciseResults: exercicios, ...extra,
});

test('todo exercício do catálogo tem pesos, e nenhuma linha da tabela aponta para exercício que não existe', () => {
  const ids = new Set(GLOBAL_CATALOG.map((item) => item.legacyId));
  assert.deepEqual(idsDaTabela().filter((item) => !ids.has(item)), []);
  assert.deepEqual(GLOBAL_CATALOG.filter((item) => !pesosDoCatalogo(item.legacyId, item.family)).map((item) => item.legacyId), []);
  for (const item of GLOBAL_CATALOG) {
    if (item.legacyId === 'yoga-savasana') continue;
    const soma = item.muscleDistribution.reduce((total, fatia) => total + fatia.percentage, 0);
    assert.ok(Math.abs(soma - 100) < 0.01, `${item.legacyId}: a distribuição das barras soma 100%`);
  }
});

test('os ids antigos se repartem: peito em esternal e superior, ombro nos três deltoides', () => {
  assert.deepEqual(pesos(perfilDoExercicio({ primaryMuscles: ['chest'] })), { sternal_chest: 1, upper_chest: 0.5 });
  assert.deepEqual(pesos(perfilDoExercicio({ primaryMuscles: ['shoulders'] })), { front_delts: 1, side_delts: 0.5, rear_delts: 0.5 });
  assert.deepEqual(pesos(perfilDoExercicio({ primaryMuscles: ['triceps'], secondaryMuscles: ['chest'] })), { triceps: 1, sternal_chest: 0.5, upper_chest: 0.25 });
});

test('perfil: ajuste da pessoa, depois o catálogo atual (não a cópia), depois a cópia de um exercício criado, senão nada', () => {
  const supino = doCatalogo('strength-bench-press-barbell');
  const copiaVelha = [{ muscleId: 'biceps', percentage: 100 }];
  const doSupino = perfilDoExercicio(supino, { muscleDistribution: copiaVelha });
  assert.equal(doSupino.origem, 'catalogo');
  assert.deepEqual(pesos(doSupino), { sternal_chest: 1, upper_chest: 1, front_delts: 0.5, triceps: 0.5 }, 'a tabela do ADR-021, e não a cópia');

  const ajustado = perfilDoExercicio(supino, { muscleDistributionOverride: [{ muscleId: 'triceps', percentage: 60 }, { muscleId: 'chest', percentage: 30 }, { muscleId: 'core', percentage: 10 }] });
  assert.equal(ajustado.origem, 'ajuste');
  assert.deepEqual(pesos(ajustado), { triceps: 1, sternal_chest: 1, upper_chest: 0.5, core: 0.5 }, '25% ou mais vale inteiro; de 10% a 25%, meio');

  const meu = { id: id(), name: 'Meu', source: 'custom', primaryMuscles: ['glutes'], muscleDistribution: [] };
  assert.equal(perfilDoExercicio(meu, { muscleDistribution: [{ muscleId: 'calves', percentage: 100 }] }).origem, 'sessao');
  assert.deepEqual(pesos(perfilDoExercicio(meu, {})), { glutes: 1 }, 'sem cópia, o perfil atual do exercício');
  const nada = perfilDoExercicio({ source: 'custom', muscleDistribution: [] }, {});
  assert.equal(nada.origem, 'nenhum');
  assert.deepEqual(musculosPrincipais(nada), []);
});

test('a yoga tem duas listas: trabalha e alonga', () => {
  const guerreiro = perfilDoExercicio(doCatalogo('yoga-virabhadrasana-ii'));
  assert.deepEqual(pesos(guerreiro), { quadriceps: 1, glutes: 1, adductors: 0.5, side_delts: 0.5, core: 0.5 });
  assert.deepEqual(plain(guerreiro.alonga), [{ musculo: 'adductors', peso: 1 }, { musculo: 'hip_flexors', peso: 0.5 }]);
  assert.deepEqual(plain(distribuicaoDosPesos(pesosDoCatalogo('yoga-balasana'))).map((f) => f.muscleId), ['lower_back', 'glutes', 'lats', 'quadriceps'], 'postura só de alongar mostra o que alonga nas barras');
});

test('força: só séries com esforço 7/10 ou mais, e sem esforço vale o padrão do treino', () => {
  const supino = doCatalogo('strength-bench-press-barbell');
  const feitas = [serie({ perceivedExertion: 8 }), serie({ perceivedExertion: 9 }), serie({ perceivedExertion: 7 }), serie({ perceivedExertion: 4 }), serie({ perceivedExertion: 9, skipped: true }), serie({ completed: false })];
  const corpo = contarCorpo([sessao('2026-12-16T10:00:00', [exercicio(supino, feitas)])], GLOBAL_CATALOG);
  assert.deepEqual(plain(corpo.forca.musculos), { sternal_chest: 3, upper_chest: 3, front_delts: 1.5, triceps: 1.5 }, 'o aquecimento (4/10), a pulada e a não feita ficam de fora');
  assert.equal(corpo.forca.feito, 3);
  assert.equal(totalDaAba(corpo.forca), 9);
  assert.equal(Math.round(fatiaDoMusculo(corpo.forca, 'sternal_chest')), 33);
  assert.deepEqual(plain(corpo.forca.exercicios.triceps), { [supino.name]: 1.5 });

  const semEsforco = [serie(), serie()];
  assert.deepEqual(plain(contarCorpo([sessao('2026-12-16T10:00:00', [exercicio(supino, semEsforco)], { effortLevel: 4 })], GLOBAL_CATALOG).forca.musculos.sternal_chest), 2, 'nível 4 do treino vale 7/10');
  assert.equal(contarCorpo([sessao('2026-12-16T10:00:00', [exercicio(supino, semEsforco)], { effortLevel: 2 })], GLOBAL_CATALOG).forca.feito, 0, 'nível 2 vale 3/10: não conta');
});

test('cardio em minutos, sem filtro de esforço; alongamento em minutos; relaxamento só em minutos; tipos não se somam', () => {
  const corrida = doCatalogo('sport-run-continuous');
  const guerreiro = doCatalogo('yoga-virabhadrasana-ii');
  const cadaver = doCatalogo('yoga-savasana');
  const tempo = (segundos) => serie({ measureMode: 'duration', reps: undefined, durationSeconds: segundos });
  const corpo = contarCorpo([sessao('2026-12-16T07:00:00', [
    exercicio(corrida, [tempo(1800)]),
    exercicio(guerreiro, [tempo(60), tempo(60)]),
    exercicio(cadaver, [tempo(600)]),
  ], { effortLevel: 1 })], GLOBAL_CATALOG);
  assert.equal(corpo.cardio.musculos.quadriceps, 30);
  assert.equal(corpo.cardio.musculos.hip_flexors, 15);
  assert.equal(corpo.forca.feito, 0, 'treino leve: a postura não soma série de força');
  assert.deepEqual(plain(corpo.alongamento.musculos), { adductors: 2, hip_flexors: 1 });
  assert.equal(corpo.relaxamentoMinutos, 10);
  assert.equal(corpo.alongamento.musculos.quadriceps, undefined, 'cardio não entra no alongamento');
});

test('exercício sem perfil vai para a linha à parte', () => {
  const meu = { id: id(), name: 'Meu', source: 'custom', modality: 'strength', muscleDistribution: [] };
  const corpo = contarCorpo([sessao('2026-12-16T10:00:00', [exercicio(meu, [serie({ perceivedExertion: 8 }), serie({ perceivedExertion: 8 })], { modality: 'strength' })])], [meu]);
  assert.equal(corpo.forca.semPerfil, 2);
  assert.deepEqual(plain(corpo.forca.musculos), {});
});

test('período: semana em andamento comparada com o mesmo trecho da anterior; última vez até 90 dias', () => {
  const remada = doCatalogo('strength-seated-cable-row');
  const treino = (quando) => sessao(quando, [exercicio(remada, [serie({ perceivedExertion: 8 })])]);
  const sessoes = [
    treino('2026-12-15T10:00:00'), // terça desta semana
    treino('2026-12-08T10:00:00'), // terça da anterior: dentro do mesmo trecho
    treino('2026-12-12T10:00:00'), // sábado da anterior: fora do trecho
    treino('2026-09-01T10:00:00'), // mais de 90 dias
    { ...treino('2026-12-16T09:00:00'), status: 'in_progress' },
  ];
  const quarta = new Date(2026, 11, 16, 15, 0, 0);
  const periodo = corpoDoPeriodo(sessoes, GLOBAL_CATALOG, { granularity: 'week', now: quarta, weekStartsOn: 1 });
  assert.equal(periodo.emAndamento, true);
  assert.equal(new Date(periodo.inicio).getDate(), 14, 'semana começa na segunda');
  assert.equal(new Date(periodo.fimAnterior).getDate(), 10, 'até quarta da anterior (fim excluso na quinta)');
  assert.equal(periodo.atual.forca.musculos.lats, 1);
  assert.equal(periodo.anterior.forca.musculos.lats, 1, 'o sábado da semana passada fica de fora da comparação');
  assert.equal(new Date(periodo.ultimaVez.forca.lats).getDate(), 15);

  const longe = corpoDoPeriodo([treino('2026-09-01T10:00:00')], GLOBAL_CATALOG, { granularity: 'week', now: quarta, weekStartsOn: 1 });
  assert.equal(longe.ultimaVez.forca.lats, undefined, 'mais de 90 dias: não aparece');

  const mes = corpoDoPeriodo(sessoes, GLOBAL_CATALOG, { granularity: 'month', now: quarta, weekStartsOn: 1 });
  assert.equal(mes.atual.forca.musculos.lats, 3, 'dezembro inteiro até hoje');
  assert.equal(new Date(mes.fimAnterior).getDate(), 17, 'novembro até o dia 16');
});

test('níveis relativos ao músculo mais trabalhado do período', () => {
  assert.equal(nivelDoMusculo(0, 9), 'nada');
  assert.equal(nivelDoMusculo(3, 9), 'pouco');
  assert.equal(nivelDoMusculo(4, 9), 'medio');
  assert.equal(nivelDoMusculo(6, 9), 'medio');
  assert.equal(nivelDoMusculo(7, 9), 'muito');
  assert.equal(nivelDoMusculo(2, 0), 'nada');
});

test('a prévia do treino mostra os músculos do catálogo atual, em série inteira e meia série, sem percentual', () => {
  const { PerfilDoExercicio } = loadComponent('src/components/fitness-kit/perfil-do-exercicio.tsx');
  const html = (props) => renderToStaticMarkup(React.createElement(PerfilDoExercicio, props)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const supino = doCatalogo('strength-bench-press-barbell');
  const texto = html({ definicao: supino, instancia: { muscleDistribution: [] }, modalidade: 'strength' });
  assert.match(texto, /Série inteira: Peito médio e inferior, Peito superior/, 'a cópia vazia de um treino antigo não apaga o perfil');
  assert.match(texto, /Meia série: Deltoide anterior, Tríceps/);
  assert.doesNotMatch(texto, /%/);
  assert.match(html({ definicao: doCatalogo('sport-run-continuous'), modalidade: 'running' }), /Minuto inteiro: .*Meio minuto: .*Também participa:/);
  assert.match(html({ definicao: doCatalogo('yoga-balasana'), modalidade: 'yoga' }), /Alonga: Lombar, Glúteos Alonga também:/);
  assert.match(html({ definicao: { source: 'custom', muscleDistribution: [] } }), /Perfil muscular não informado/);
  assert.match(html({ definicao: supino, instancia: { muscleDistributionOverride: [{ muscleId: 'triceps', percentage: 100 }] } }), /Série inteira: Tríceps .*ajuste que você fez/);
});
