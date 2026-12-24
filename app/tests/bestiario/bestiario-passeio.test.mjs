import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';
import { build } from 'esbuild';

// Bestiário (ADR-030): o passeio contado no Treinos vale 10 pontos de Terra (Matheus, 23/12/2026) e nunca paga nos dois lugares.
const out = await build({ stdin: { contents: `export { useAppStore as core } from './src/stores/appStore'; export { useWorkoutStore as fitness } from './src/stores/workoutStore';
  export * from './src/lib/bestiario/passeio'; export { CICLO_DA_ROTINA } from './src/lib/bestiario/tipos'; export { CAMINHADA_ID } from './src/lib/workout/caminhada'; export { recordesDaModalidade } from './src/lib/workout/progressao';
  export { auditWorkouts } from './src/lib/backup/fitness-audit'; export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const plain = value => JSON.parse(JSON.stringify(value));
const novo = () => {
  const memoria = new Map(), storage = { getItem: key => memoria.get(key) ?? null, setItem: (key, value) => memoria.set(key, value), removeItem: key => memoria.delete(key) };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'window', 'localStorage', 'crypto', out.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports, { localStorage: storage }, storage, webcrypto);
  const f = mod.exports, s = () => f.core.getState(), w = () => f.fitness.getState();
  const criar = (apelido, rotina) => { const id = s().addBicho({ apelido, especie: 'cachorro' }, rotina); return tipo => s().bestiarioItens.find(item => item.kind === 'rotina' && item.paiId === id && item.tipo === tipo).id; };
  return { f, s, w, criar, xp: () => [s().user.xp_earth, s().user.xp_water], feitos: () => s().bestiarioRegistros.filter(item => item.kind === 'feito') };
};
const passeio = { tipo: 'passeio', vezes: 1 }, comida = { tipo: 'comida', vezes: 1 };

test('o passeio vale 10 de Terra, de 5 minutos a horas, e entra no histórico como caminhada', () => {
  for (const minutos of [5, 30, 60, 180]) {
    const { f, s, w, criar, xp } = novo(), rex = criar('Rex', [passeio, comida]), [terra, agua] = xp();
    assert.equal(f.contarPasseioNoTreino([rex('passeio')], minutos), 10, `${minutos} min`);
    assert.deepEqual(xp(), [terra + 10, agua]);
    const [sessao] = w().nativeHistory;
    assert.deepEqual([sessao.nameSnapshot, sessao.status, sessao.durationSeconds, sessao.exerciseResults[0].exerciseId], ['Passeio com Rex', 'completed', minutos * 60, f.CAMINHADA_ID]);
    assert.equal(s().bestiarioRegistros[0].sessaoId, sessao.id);
  }
});

test('nunca paga nos dois: só o passeio não rende a rotina; com outro item feito aqui, a rotina paga os 5 dela', () => {
  const { f, s, criar, xp } = novo(), rex = criar('Rex', [passeio, comida]), [terra, agua] = xp();
  f.contarPasseioNoTreino([rex('passeio')], 30);
  assert.throws(() => f.contarPasseioNoTreino([rex('passeio')], 30), /já está resolvido/);
  assert.throws(() => s().marcarRotina(rex('passeio')), /já está resolvido/);
  s().marcarRotina(rex('comida'), 'outra');
  assert.deepEqual(xp(), [terra + 10, agua], 'dia resolvido sem nada feito aqui');
  f.desfazerDaRotina(s().bestiarioRegistros.find(item => item.paiId === rex('comida')));
  assert.equal(s().marcarRotina(rex('comida')), 5);
  assert.deepEqual(xp(), [terra + 10, agua + 5]);
});

test('dois bichos no mesmo passeio são uma sessão; desfazer tira os pontos só quando sai o último', () => {
  const { f, w, criar, xp, feitos, s } = novo(), rex = criar('Rex', [passeio]), tom = criar('Tom', [passeio]), antes = xp();
  assert.equal(f.contarPasseioNoTreino([rex('passeio'), tom('passeio')], 40), 10);
  assert.equal(w().nativeHistory[0].nameSnapshot, 'Passeio com Rex e Tom');
  assert.equal(w().nativeHistory.length, 1);
  f.desfazerDaRotina(feitos()[0]);
  assert.deepEqual([w().nativeHistory.length, xp()[0]], [1, antes[0] + 10]);
  f.desfazerDaRotina(feitos()[0]);
  assert.deepEqual([w().nativeHistory.length, xp(), feitos().length], [0, antes, 0]);
  assert.equal(s().tasks.some(tarefa => tarefa.sourceModule === 'modulo_treino'), false);
  assert.equal(f.contarPasseioNoTreino([rex('passeio')], 40), 10, 'marcar de novo paga uma vez');
  assert.equal(xp()[0], antes[0] + 10);
});

test('o que é recusado não deixa sessão nem pontos, e o treino em andamento fica como está', () => {
  const { f, w, criar, xp } = novo(), rex = criar('Rex', [passeio, comida]), antes = xp();
  const ativa = w().startSession(null, 3);
  for (const minutos of [0, 4, 601, 12.5, Number.NaN]) assert.throws(() => f.contarPasseioNoTreino([rex('passeio')], minutos), /minutos/);
  assert.throws(() => f.contarPasseioNoTreino([], 30), /Escolha/);
  assert.throws(() => f.contarPasseioNoTreino([rex('comida')], 30));
  assert.deepEqual([w().nativeHistory.length, xp()], [0, antes]);
  f.contarPasseioNoTreino([rex('passeio')], 30);
  assert.equal(w().activeNativeSession.id, ativa.id);
});

test('apagar o bicho não tira os pontos do passeio', () => {
  const { s, f, criar, xp } = novo(), rex = criar('Rex', [passeio]);
  f.contarPasseioNoTreino([rex('passeio')], 30);
  const antes = xp();
  s().removerBicho(s().bestiarioItens.find(item => item.kind === 'bicho').id);
  assert.deepEqual(xp(), antes);
});

test('o passeio longo não vira recorde de corrida; a sessão passa pela conferência e sincroniza com o vínculo', () => {
  const { f, s, w, criar } = novo(), rex = criar('Rex', [passeio]);
  f.contarPasseioNoTreino([rex('passeio')], 120);
  assert.deepEqual([f.recordesDaModalidade(w().nativeHistory, 'running').treinos, f.recordesDaModalidade(w().nativeHistory, 'running').maiorTempoAtivoS], [0, null]);
  const core = f.encodeCore(plain(f.core.persist.getOptions().partialize(s()))), fitness = plain(f.fitness.persist.getOptions().partialize(w()));
  const problemas = [];
  f.auditWorkouts(fitness, 'treinos', (...problema) => problemas.push(problema));
  assert.deepEqual(problemas, []);
  const linhas = f.recordsFaithfully({ core, fitness });
  assert.equal(linhas.filter(linha => linha.table === 'workout_sessions').length, 1);
  assert.equal(linhas.find(linha => linha.table === 'pet_records').kind, 'feito');
});
