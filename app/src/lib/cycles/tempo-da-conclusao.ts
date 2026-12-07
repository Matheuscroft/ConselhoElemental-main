import { dailyDateKey } from './daily-tracking';

/**
 * Quanto tempo vale ao marcar um ciclo (decisão de Matheus, 07/12/2026):
 * - com cronômetro aberto neste ciclo, nesta data: o tempo cronometrado;
 * - sem cronômetro: o previsto (marcar significa que foi cumprido); sem previsto, nenhum.
 */
export function cronometroDoCiclo(
  timer: { entityId: string | null; entityType: string | null; activityDate?: string | null },
  habitId: string,
  date: Date,
): boolean {
  return timer.entityType === 'HABIT' && timer.entityId === habitId && (!timer.activityDate || timer.activityDate === dailyDateKey(date));
}

/**
 * O tempo médio das execuções cronometradas, em minutos; `null` com menos de duas. O previsto que o checkbox
 * credita não entra: só quem tem `timedSeconds` foi medido.
 */
export function tempoMedioMin(completions: readonly { timedSeconds?: number }[]): number | null {
  const medidos = completions.map((c) => c.timedSeconds).filter((s): s is number => typeof s === 'number' && s > 0);
  if (medidos.length < 2) return null;
  return Math.max(1, Math.round(medidos.reduce((soma, s) => soma + s, 0) / medidos.length / 60));
}

/** `segundos` é o tempo cronometrado, ou `null` quando não havia cronômetro. Arredonda como o "parar e concluir". */
export function minutosDaConclusao(segundos: number | null, previstoMin: number): number {
  return segundos === null ? previstoMin : Math.max(1, Math.ceil(segundos / 60));
}
