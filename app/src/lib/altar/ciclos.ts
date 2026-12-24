/**
 * Passo do ritual ligado a um ciclo que já existe (ADR-031, fase 2). No fim do ritual a pessoa confirma quais marcar, e cada ciclo paga
 * o que pagaria nos Ciclos: não há regra nova de pontos.
 *
 * Só entram os ciclos criados pela própria pessoa e que se marcam num toque. Os dos módulos (Sono, Leitura, Jardim, o próprio Altar)
 * concluem pelos registros deles, e os de quantidade ou com subitens pedem a tela dos Ciclos. Puro.
 */
import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import type { Habit } from '@/types';
import { naRotina } from './pontos';
import type { Passo } from './tipos';

export const podeLigar = (habit: Habit, hoje: string) => !habit.sourceModule && !habit.parentId && !habit.childHabits.length && !habit.dailyTracking && naRotina(habit.recurrenceConfig, hoje);

export interface CicloLigado { id: string; nome: string; feito: boolean }
/** Os ciclos dos passos que valem naquele dia, na ordem do ritual e sem repetir. O que saiu da rotina ou foi apagado some em silêncio. */
export function ciclosDoRitual(passos: readonly Pick<Passo, 'cicloId'>[], habits: readonly Habit[], dia: string): CicloLigado[] {
  const data = new Date(`${dia}T12:00:00`);
  return [...new Set(passos.flatMap(passo => passo.cicloId ?? []))].flatMap(id => {
    const habit = habits.find(item => item.id === id);
    if (!habit || !podeLigar(habit, dia) || !(habit.recurrenceConfig.fromLast || habitMatchesDate(habit, data))) return [];
    return [{ id, nome: habit.title, feito: habit.completions.some(feita => dailyDateKey(completionDay(feita)) === dia) }];
  });
}
