/**
 * O ciclo semanal que um registro conclui (ADR-009): "Cultivar um laço" (ADR-019) e "Tirar um tempo pra mim" (ADR-025).
 * O primeiro registro da semana conclui, os outros não somam, e apagar o único desfaz. Base 5, sem tempo previsto, sem regra
 * de pontos própria: quem paga é o motor dos Ciclos.
 */
import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { semanaDe } from '@/lib/lacos/regras';
import type { Habit } from '@/types';
import type { StoreGet } from './types';

export const BASE_DO_CICLO_SEMANAL = 5;
type Modulo = NonNullable<Habit['sourceModule']>;

export const cicloDoModulo = (habits: readonly Habit[], modulo: Modulo) => habits.find(habit => habit.sourceModule === modulo && !habit.parentId);
/** O ciclo existe e não foi encerrado. */
export const cicloAtivo = (habits: readonly Habit[], modulo: Modulo, hoje = new Date()) => {
  const habit = cicloDoModulo(habits, modulo);
  return habit && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje)) ? habit : undefined;
};
export const conclusoesDaSemana = (habit: Habit, dia: string) => {
  const { de, ate } = semanaDe(dia);
  return habit.completions.map(completionDay).filter(data => dailyDateKey(data) >= de && dailyDateKey(data) <= ate);
};

export function cicloSemanal(get: StoreGet, { modulo, novo, naSemana }: {
  modulo: Modulo;
  novo: { title: string; description: string; areaId: string; subareaId?: string; elementId: 'agua' };
  /** Os registros da semana do dia, do mais antigo ao mais novo. */
  naSemana: (dia: string) => readonly { dia: string }[];
}) {
  /** A conclusão acompanha os registros da semana: o primeiro conclui; sem nenhum, desfaz. Sem o ciclo, nada acontece. */
  const acertarSemana = (dia: string) => {
    const habit = cicloDoModulo(get().habits, modulo);
    if (!habit) return;
    const feitas = conclusoesDaSemana(habit, dia), registros = naSemana(dia);
    if (!registros.length) return feitas.forEach(data => get().uncompleteHabit(habit.id, data));
    if (feitas.length || !cicloAtivo(get().habits, modulo)) return;
    // Semanas anteriores à entrada do ciclo não contam; na semana de entrada, vale o dia em que ele entrou.
    const inicio = dailyDateKey(new Date(habit.startDate ?? habit.createdAt));
    if (semanaDe(dia).ate < inicio) return;
    const quando = registros[0].dia > inicio ? registros[0].dia : inicio;
    const [a, m, d] = quando.split('-').map(Number);
    get().completeHabit(habit.id, 0, new Date(a, m - 1, d, 12));
  };
  return {
    acertarSemanas: (dias: readonly string[]) => [...new Set(dias.map(dia => semanaDe(dia).de))].forEach(acertarSemana),
    colocar: () => {
      const habit = cicloDoModulo(get().habits, modulo);
      if (!habit) get().addHabit({
        ...novo, recurrenceType: 'PERIOD', recurrenceConfig: { per: 'week' }, sourceModule: modulo, effortLevel: 1,
        baseValue: BASE_DO_CICLO_SEMANAL, plannedPoints: BASE_DO_CICLO_SEMANAL, plannedTimeMinutes: 0, startDate: new Date(),
      });
      else if (habit.recurrenceConfig.until) {
        const config = { ...habit.recurrenceConfig };
        delete config.until;
        get().updateHabit(habit.id, { recurrenceConfig: config });
      }
      acertarSemana(dailyDateKey(new Date()));
    },
    /** A agenda termina ontem; o histórico e os pontos já ganhos ficam. */
    tirar: () => {
      const habit = cicloAtivo(get().habits, modulo);
      if (!habit) return;
      const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(ontem) } });
    },
  };
}
