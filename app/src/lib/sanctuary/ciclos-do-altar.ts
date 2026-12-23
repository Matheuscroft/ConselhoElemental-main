/**
 * Os ciclos que o altar do dia mostra e conta. Puro e só de leitura: quem decide o que é do dia é `getHabitsForDate`, a mesma
 * regra de Ciclos (agenda, data final, rotações, folga do Ofício, aulas do Liceu). Ciclos de período e "da última vez" não são
 * de um dia (ADR-009) e por isso já não vêm. O treino fica de fora: tem cartão próprio no Santuário.
 */
import { completionDay } from '@/lib/cycles/completion-day';
import type { ElementId, Habit } from '@/types';

export interface CicloDoAltar { habit: Habit; feito: boolean }

export function ciclosDoAltar(doDia: readonly Habit[], hoje: Date): CicloDoAltar[] {
  const dia = hoje.toDateString();
  return doDia.filter(habit => !habit.parentId && habit.sourceModule !== 'modulo_treino')
    .map(habit => ({ habit, feito: habit.completions.some(item => completionDay(item).toDateString() === dia) }));
}

/** O próximo ciclo do elemento: o primeiro que falta hoje; com todos feitos, o primeiro deles. */
export function proximoCicloDe(ciclos: readonly CicloDoAltar[], elemento: ElementId): CicloDoAltar | undefined {
  const doElemento = ciclos.filter(ciclo => ciclo.habit.elementId === elemento);
  return doElemento.find(ciclo => !ciclo.feito) ?? doElemento[0];
}
