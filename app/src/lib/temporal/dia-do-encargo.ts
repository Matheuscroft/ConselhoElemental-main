import type { Task } from '@/types';
import { operationalDateKey } from './recurrence';

/**
 * O dia de um encargo (`AAAA-MM-DD`), ou `null` quando ele não tem dia. Um encargo da semana, do mês ou do ano não tem
 * dia (ADR-009): ele fica nas listas do período. Usado pela lista do dia dos Ciclos e pelos Recados. Puro.
 */
export function diaDoEncargo(task: Pick<Task, 'dueDate' | 'dueScope'>): string | null {
  if (task.dueScope === 'week' || task.dueScope === 'month' || task.dueScope === 'year') return null;
  try { return operationalDateKey(task.dueDate as Date | string | null | undefined); } catch { return null; }
}
