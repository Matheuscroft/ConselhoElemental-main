import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Espelho (ADR-024): o passo de rotina ligado à Botica não paga no Espelho; quem paga é a dose (Matheus, 23/12/2026).
test('passo ligado à Botica: não pontua, o outro segue pontuando, e solto volta a valer', () => {
  const f = fixture(), s = () => f.core.getState();
  s().salvarAjustesDoEspelho({ interruptores: { pele: true } });
  const rotina = s().addRotina({ titulo: 'Pele', subarea: 'sub-cuidado-pele', agenda: { tipo: 'diaria' }, passos: [{ titulo: 'Limpar', minutos: 2 }, { titulo: 'Remédio', minutos: 1 }] });
  const ciclo = () => s().habits.find(habit => habit.id === `espelho-rotina-${rotina.id}`);
  const passos = remedio => ciclo().childHabits.map((filho, i) => ({ id: filho.id, titulo: filho.title, minutos: filho.plannedTimeMinutes || undefined, remedio: i === 1 ? remedio : null }));
  s().ajustarPassosDaRotina(rotina.id, passos('item-1'));
  const [, remedio] = ciclo().childHabits;
  assert.deepEqual(s().espelhoItens.find(item => item.id === rotina.id).remedios, { [remedio.id]: 'item-1' });
  // Os pontos ficam no registro de cada passo (o XP é a soma deles).
  const marcar = i => { s().completeHabitChild(ciclo().childHabits[i].id, 1, new Date()); return ciclo().childHabits[i].completions.at(-1).scoreEarned; };
  assert.equal(marcar(1), 0, 'o passo ligado não paga');
  assert.ok(marcar(0) > 0, 'o passo comum paga');
  s().uncompleteHabitChild(remedio.id, new Date());
  s().ajustarPassosDaRotina(rotina.id, passos(null));
  assert.equal(s().espelhoItens.find(item => item.id === rotina.id).remedios, undefined);
  assert.ok(marcar(1) > 0, 'solto, volta a pagar');
});
