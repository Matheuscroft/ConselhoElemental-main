import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Espelho (ADR-024, "Serviço único"): vira um encargo comum.
test('visita única: cria um encargo com quem atende, sem cuidado, sem ciclo e sem pagar ao marcar', () => {
  const f = fixture(), s = () => f.core.getState(), dia = new Date().toLocaleDateString('sv-SE');
  s().salvarAjustesDoEspelho({ interruptores: { cabelo: true } });
  const leo = s().addProfissional({ nome: 'Léo', funcao: 'barbeiro' });
  const antes = [s().tasks.length, s().habits.length, s().espelhoItens.length, s().user.totalScore];
  s().marcarVisitaUnica({ titulo: 'Corte para o casamento', dia, subarea: 'sub-cuidado-cabelo', profissionalId: leo.id });
  const tarefa = s().tasks.find(item => item.title === 'Corte para o casamento · Léo');
  assert.deepEqual([tarefa.areaId, tarefa.subareaId, tarefa.elementId], ['area-cuidado-pessoal', 'sub-cuidado-cabelo', 'terra']);
  assert.deepEqual([s().tasks.length, s().habits.length, s().espelhoItens.length, s().user.totalScore], [antes[0] + 1, antes[1], antes[2], antes[3]]);
  assert.throws(() => s().marcarVisitaUnica({ titulo: ' ', dia, subarea: 'sub-cuidado-cabelo' }), /o que é/);
  assert.throws(() => s().marcarVisitaUnica({ titulo: 'Corte', dia: '2020-01-01', subarea: 'sub-cuidado-cabelo' }), /ainda vem/);
});
