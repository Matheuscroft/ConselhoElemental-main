import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Luz da manhã (ADR-020; Matheus, 24/12/2026): sempre 5 pontos, uma vez por dia, em Terra; o tempo não conta.
const ID = 'enfermaria-luz-da-manha', novo = () => { const f = fixture(); return () => f.core.getState(); };
const luz = s => s().habits.find(h => h.id === ID), ontem = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d; };

test('ligar cria um ciclo só; tempo, cronômetro e edição do ciclo não mudam os 5 pontos', () => {
  const s = novo(), antes = s().user.totalScore;
  s().ligarLuzDaManha(); s().ligarLuzDaManha();
  assert.equal(s().habits.length, 1);
  assert.deepEqual([luz(s).title, luz(s).areaId, luz(s).elementId, luz(s).recurrenceType, luz(s).plannedTimeMinutes], ['Luz da manhã', 'area-saude-fisica', 'terra', 'DAILY', 0]);
  s().updateHabit(ID, { plannedTimeMinutes: 120, effortLevel: 5 });
  assert.equal(s().completeHabit(ID, 180, new Date(), { timedSeconds: 10800 }), 5);
  const [feita] = luz(s).completions;
  assert.deepEqual([feita.xpAwarded, feita.xpElementId, feita.xpShares, feita.timeSpentMinutes, feita.timedSeconds], [5, 'terra', undefined, 0, undefined]);
  s().completeHabit(ID, 0, new Date());
  assert.equal(s().user.totalScore - antes, 5, 'uma vez por dia');
});

test('nem a cópia do ciclo nem apagar e ligar de novo pagam outra vez no mesmo dia', () => {
  const s = novo(), antes = s().user.totalScore;
  s().ligarLuzDaManha(); s().completeHabit(ID, 0, new Date());
  s().duplicateHabit(ID);
  s().completeHabit(s().habits.find(h => h.id !== ID).id, 0, new Date());
  assert.equal(s().user.totalScore - antes, 5);
  s().deleteHabit(ID); s().ligarLuzDaManha(); s().completeHabit(ID, 0, new Date());
  assert.equal(s().user.totalScore - antes, 5, 'apagar não tira os pontos, e o dia não paga de novo');
});

test('desmarcar tira os pontos; sair da rotina guarda o que foi feito, e voltar reabre o mesmo ciclo', () => {
  const s = novo(), antes = s().user.totalScore;
  s().ligarLuzDaManha();
  s().completeHabit(ID, 0, new Date()); s().uncompleteHabit(ID, new Date());
  assert.equal(s().user.totalScore, antes);
  s().completeHabit(ID, 0, ontem());
  s().desligarLuzDaManha();
  assert.ok(luz(s).recurrenceConfig.until);
  assert.equal(s().user.totalScore - antes, 5);
  s().ligarLuzDaManha();
  assert.deepEqual([luz(s).recurrenceConfig.until, luz(s).completions.length], [undefined, 1]);
  const limpo = novo();
  limpo().ligarLuzDaManha(); limpo().desligarLuzDaManha();
  assert.equal(limpo().habits.length, 0, 'sem histórico, o ciclo sai');
});
