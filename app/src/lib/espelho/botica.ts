/** A ponte do passo de rotina com a Botica (ADR-024): o Espelho só marca a dose que a Botica já agendou. */
import { UNIDADE_DOSE, pausadoAgora, type BoticaSettings, type ItemBotica } from '@/lib/botica/itens';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';

/** Os itens que um passo pode apontar: com agenda e ativos. */
export const itensLigaveis = (botica: BoticaSettings): ItemBotica[] => botica.itens.filter(item => !item.necessario && !item.arquivado);

/** A próxima dose de hoje que não foi tomada nem pulada, na ordem dos horários; nada se não houver. */
export function doseDaVez(botica: BoticaSettings, habits: readonly Habit[], itemId: string, agora = new Date()): string | undefined {
  const item = itensLigaveis(botica).find(entry => entry.id === itemId);
  if (!item || pausadoAgora(item)) return undefined;
  const ciclo = habits.find(habit => habit.sourceModule === 'modulo_botica' && habit.sourceRefId === itemId && !habit.parentId), dia = dailyDateKey(agora);
  if (!ciclo) return undefined;
  return [...item.horarios].sort((a, b) => a.hora.localeCompare(b.hora)).find(horario =>
    !ciclo.dailyEntries?.some(entry => entry.dateKey === dia && entry.unit === UNIDADE_DOSE && entry.doseId === horario.id)
    && !botica.pulos.some(pulo => pulo.itemId === itemId && pulo.doseId === horario.id && pulo.dateKey === dia))?.id;
}
