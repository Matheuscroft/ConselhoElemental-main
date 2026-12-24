import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Lutas e os elementos (ADR-031, fase 2; Matheus, 23 e 24/12/2026): o treino comum é 100% Terra; "praticar com o elemento" divide
// 70/30 (Fogo, Ar, Água; a de Terra segue 100% Terra); como prática espiritual, 60/25/15 (Fogo, Ar) ou 70/30 com a Água (Água, Terra).
// Só na parte de luta e só quando a pessoa marca. O total nunca muda.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/lutas'; export { MARTIAL_DISCIPLINES } from './src/constants/sport-activities'; export { collectLedger, xpOutsideAreas } from './src/lib/domain/ledger';
  export { detectarEventos } from './src/lib/progresso/eventos'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const perto = (a, b, porque) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < 2e-3, `${porque ?? ''} ${a} ≠ ${b}`);

const novo = () => { const f = fixture(); return { f, s: () => f.core.getState(), t: () => f.fitness.getState() }; };
const xp = s => { const { xp_earth: terra, xp_fire: fogo, xp_water: agua, xp_air: ar } = s().user; return { terra, fogo, agua, ar }; };
/** Um treino avulso com as atividades pedidas, 10 minutos cada, todas feitas. */
const treinar = ({ t }, nomes, pratica) => {
  t().startSession(null, 3);
  for (const nome of nomes) {
    const exercicio = t().nativeCatalog.find(item => item.name === nome);
    assert.ok(exercicio, nome);
    const { id, sets } = t().addExerciseToSession(exercicio);
    for (const serie of sets) assert.ok(t().logSet(id, serie.id, { durationSeconds: 600, completed: true, skipped: false }), nome);
  }
  if (pratica) t().praticarComElemento(pratica);
  return t().finishSession();
};
const recibo = (s, sessao) => s().executionLogs.find(log => log.id === sessao.coreExecutionLogId);
const BOXE = 'Boxe · prática técnica', TAICHI = 'Tai chi · formas / kata / sequência';

test('toda luta do Treinos tem um elemento sugerido ou está entre as que a pessoa escolhe', () => {
  for (const nome of lib.MARTIAL_DISCIPLINES) assert.ok(!!lib.elementoDaLuta(nome) !== lib.LUTAS_SEM_SUGESTAO.includes(nome), nome);
  assert.equal(lib.MARTIAL_DISCIPLINES.length, 30);
  assert.deepEqual([lib.elementoDaLuta(BOXE), lib.elementoDaLuta(TAICHI), lib.elementoDaLuta('Hung Gar'), lib.elementoDaLuta('Baguazhang'), lib.elementoDaLuta('Kendo')], ['fogo', 'agua', 'terra', 'ar', undefined]);
  const { t } = novo();
  for (const nome of ['Tai chi', 'Baguazhang', 'Xingyiquan', 'Hung Gar', 'Shaolin do Norte']) assert.ok(t().nativeCatalog.some(item => item.name.startsWith(`${nome} · `)), nome);
});

test('divisão: Terra na frente, soma exata; sem luta não há divisão', () => {
  const com = (elementId, espiritual) => ({ elementId, espiritual });
  const partes = (elemento, fracao) => plain(lib.dividirTreino(10, com(elemento, true), fracao)).map(parte => [parte.elementId, parte.xp]);
  const soElemento = (elemento, fracao) => lib.dividirTreino(10, com(elemento), fracao)?.map(parte => [parte.elementId, parte.xp]);
  assert.deepEqual(soElemento('fogo'), [['terra', 7], ['fogo', 3]]);
  assert.deepEqual(soElemento('ar'), [['terra', 7], ['ar', 3]]);
  assert.deepEqual(soElemento('agua'), [['terra', 7], ['agua', 3]]);
  assert.equal(soElemento('terra'), undefined, 'luta de Terra com o elemento é toda Terra');
  assert.deepEqual(soElemento('fogo', .5), [['terra', 8.5], ['fogo', 1.5]]);
  for (const elemento of ['fogo', 'ar', 'agua', 'terra']) for (const espiritual of [undefined, true]) assert.equal(lib.divisaoDaLuta(com(elemento, espiritual)).reduce((soma, [, parte]) => soma + parte, 0), 100);
  assert.deepEqual(partes('fogo'), [['terra', 6], ['fogo', 2.5], ['agua', 1.5]]);
  assert.deepEqual(partes('ar'), [['terra', 6], ['ar', 2.5], ['agua', 1.5]]);
  assert.deepEqual(partes('agua'), [['terra', 7], ['agua', 3]]);
  assert.deepEqual(partes('terra'), [['terra', 7], ['agua', 3]]);
  assert.deepEqual(partes('fogo', .5), [['terra', 8], ['fogo', 1.25], ['agua', .75]]);
  assert.equal(lib.dividirTreino(10, com('fogo', true), 0), undefined);
  assert.equal(lib.dividirTreino(0, com('fogo', true)), undefined);
  for (const total of [1.95, 6.754321, 37.333333]) perto(lib.dividirTreino(total, com('ar', true)).reduce((soma, parte) => soma + parte.xp, 0), total);
});

test('treino comum de luta continua 100% Terra: o app nunca marca sozinho', () => {
  const c = novo(), sessao = treinar(c, [BOXE]), log = recibo(c.s, sessao);
  assert.equal(log.elementShares, undefined);
  const { terra, agua, ar } = xp(c.s);
  perto(terra, log.executedValue); assert.deepEqual([agua, ar], [0, 0]);
});

test('com o elemento: o total é o mesmo do treino comum, dividido; a Faísca não muda; desfazer leva todas as partes', () => {
  const comum = novo(), dele = novo(), a = treinar(comum, [BOXE]), b = treinar(dele, [BOXE], { elementId: 'fogo', espiritual: true, intencao: 'Coragem' });
  const total = recibo(comum.s, a).executedValue, log = recibo(dele.s, b), ganho = xp(dele.s);
  perto(log.executedValue, total, 'total');
  perto(log.fireSpark, recibo(comum.s, a).fireSpark, 'faísca');
  perto(dele.s().user.totalScore, comum.s().user.totalScore, 'pontuação');
  perto(ganho.terra, total * .6, 'terra'); perto(ganho.agua, total * .15, 'água'); perto(ganho.fogo - log.fireSpark, total * .25, 'fogo');
  assert.deepEqual(plain(b.pratica), { elementId: 'fogo', espiritual: true, intencao: 'Coragem' });
  dele.s().uncompleteTask(log.subjectId);
  assert.deepEqual(xp(dele.s), { terra: 0, fogo: 0, agua: 0, ar: 0 });
});

test('só com o elemento: 70/30 sem Água, e a luta de Terra segue toda Terra; a marca espiritual some quando desmarcada', () => {
  const comum = novo(), total = recibo(comum.s, treinar(comum, [BOXE])).executedValue;
  const fogo = novo(), log = recibo(fogo.s, treinar(fogo, [BOXE], { elementId: 'fogo' })), ganho = xp(fogo.s);
  perto(log.executedValue, total, 'total'); perto(ganho.terra, total * .7, 'terra'); perto(ganho.fogo - log.fireSpark, total * .3, 'fogo'); assert.equal(ganho.agua, 0);
  const terra = novo(), daTerra = treinar(terra, [BOXE], { elementId: 'terra' });
  assert.equal(recibo(terra.s, daTerra).elementShares, undefined); assert.equal(xp(terra.s).agua, 0); assert.equal(daTerra.pratica.elementId, 'terra');
  terra.t().startSession(null, 3);
  terra.t().praticarComElemento({ elementId: 'ar', espiritual: true }); terra.t().praticarComElemento({ elementId: 'ar', espiritual: undefined });
  assert.deepEqual(plain(terra.t().activeNativeSession.pratica), { elementId: 'ar' });
});

test('sessão mista: só a parte de luta se divide; sem luta, a marca não faz nada', () => {
  const c = novo(), sessao = treinar(c, [BOXE, 'Corrida contínua'], { elementId: 'agua' });
  const log = recibo(c.s, sessao), fracao = lib.fracaoDeLuta(sessao.exerciseResults, sessao.exerciseResults.map(item => item.sets.reduce((soma, serie) => soma + serie.durationSeconds / 2 * (serie.loadFactor ?? 1), 0)));
  assert.ok(fracao > 0 && fracao < 1, String(fracao));
  perto(xp(c.s).agua, log.executedValue * fracao * .3);
  const outro = novo();
  assert.equal(recibo(outro.s, treinar(outro, ['Corrida contínua'], { elementId: 'agua' })).elementShares, undefined);
});

test('trocar e tirar a marca antes de terminar; a nota de depois não muda pontos', () => {
  const c = novo();
  c.t().startSession(null, 3);
  c.t().praticarComElemento({ elementId: 'ar', intencao: 'x'.repeat(500) });
  assert.equal(c.t().activeNativeSession.pratica.intencao.length, lib.LIMITE_DA_INTENCAO);
  c.t().praticarComElemento(undefined);
  assert.ok(!('pratica' in c.t().activeNativeSession));
  c.t().discardNativeSession(c.t().activeNativeSession.id);
  const sessao = treinar(c, [TAICHI], { elementId: 'agua' }), antes = xp(c.s);
  c.t().anotarPratica(sessao.id, ' Leve. ');
  assert.equal(c.t().nativeHistory.find(item => item.id === sessao.id).pratica.nota, 'Leve.');
  assert.deepEqual(xp(c.s), antes);
});

test('extrato e avisos: um treino só, com as partes; recibo que não fecha volta a ser todo Terra; as cópias guardam a divisão', () => {
  const c = novo(), antes = c.s(), sessao = treinar(c, [BOXE], { elementId: 'fogo', espiritual: true }), core = plain(c.s()), eventos = lib.collectLedger({ core }).filter(item => item.source === 'native');
  assert.deepEqual(plain(eventos.map(item => [item.element, !!item.extraShare, item.minutes !== null])), [['terra', false, true], ['fogo', true, false], ['agua', true, false]]);
  assert.equal(new Set(eventos.map(item => item.id)).size, 3);
  const estado = s => ({ habits: s.habits, actions: s.actions, executionLogs: s.executionLogs, user: s.user });
  const [aviso] = lib.detectarEventos(estado(antes), estado(c.s())).filter(item => item.tipo === 'conclusao');
  assert.deepEqual(plain(aviso.parcelas.map(item => item.elemento)), ['terra', 'fogo', 'agua']);
  const volta = lib.decodeCore(lib.encodeCore(core)), partes = log => log.elementShares.map(item => item.elementId);
  assert.deepEqual(partes(volta.executionLogs.find(log => log.id === sessao.coreExecutionLogId)), ['terra', 'fogo', 'agua']);
  for (const estraga of [log => { log.elementShares[1].xp += 3; }, log => { log.elementShares.reverse(); }, log => { log.elementShares = 'x'; }]) {
    const errado = plain(core); estraga(errado.executionLogs[0]);
    assert.deepEqual(lib.collectLedger({ core: errado }).filter(item => item.source === 'native').map(item => item.element), ['terra']);
  }
});

test('pelo ciclo: a marca vale no registro do dia e passa para a sessão com cronômetro', () => {
  const c = novo(), { t, s } = c, exercicio = t().nativeCatalog.find(item => item.name === BOXE);
  const modelo = t().saveTemplate({ name: 'Boxe', modality: 'martial_arts', effortLevel: 3, estimatedDurationMinutes: 10, exercises: [{ id: crypto.randomUUID(), exerciseId: exercicio.id, order: 0, exerciseNameSnapshot: exercicio.name, modality: 'martial_arts',
    sets: [{ id: crypto.randomUUID(), setNumber: 1, measureMode: 'duration', targetDurationSeconds: 600, loadFactor: 1 }] }] });
  assert.ok(modelo, 'modelo salvo');
  const habitId = t().scheduleWorkoutAsHabit(modelo.id, [0, 1, 2, 3, 4, 5, 6]);
  t().praticarComElemento({ elementId: 'fogo', espiritual: true }, habitId);
  const sessao = t().finishHabitCheckin(habitId), log = recibo(s, sessao);
  assert.deepEqual(plain(log.elementShares.map(item => item.elementId)), ['terra', 'fogo', 'agua']);
  perto(xp(s).terra, log.executedValue * .6);
  t().undoHabitWorkout(habitId, new Date());
  assert.deepEqual(xp(s), { terra: 0, fogo: 0, agua: 0, ar: 0 });
  const { elementId, espiritual } = t().beginHabitWorkout(habitId).pratica;
  assert.deepEqual([elementId, espiritual], ['fogo', true]);
});
