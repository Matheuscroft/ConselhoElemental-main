import { dateFromInput } from '@/lib/temporal/recurrence';
import type { ElementId, PeriodScope } from '@/types';
import type { RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';

/**
 * What each invocation hands to the store, kept apart from the screen so the screen can be rebuilt without touching it.
 * This is the logic the page always had, moved as it was: the values, their order and the defaults are unchanged
 * (a ritual's `baseValue` is 1 and its effort is the five-level scale; a cycle's `plannedPoints` is effort x 5;
 * a journey and a great work carry 50 and 100 bonus XP). Nothing here writes, scores or persists.
 */

export type InvocationKind = 'ACTION' | 'HABIT' | 'QUEST' | 'PROJECT' | 'DRAFT';

/** The multiplier of each of the five effort levels, in order. */
export const EFFORT_MULTIPLIERS = [1, 1.2, 1.5, 2, 2.8] as const;

export interface InvocationFields {
  title: string;
  description: string;
  element: ElementId;
  /** The area id, or 'none' when the person chose "Sem área". */
  area: string;
  /** The subarea id of the chosen area, when there is one. */
  subarea?: string | null;
  effortLevel: number;
  plannedTime: number;
  schedule: RecurrenceEditorValue;
  dueDate: string;
  /** An encargo with a period deadline (ADR-009); `dueDate` is any day inside it. */
  dueScope?: PeriodScope | null;
  reward: string;
}

type AreaRef = { id: string; elementId: string };

export type InvocationPlan =
  | { kind: 'ACTION'; data: { title: string; dueDate: string | null; dueScope?: PeriodScope; description: string; baseValue: number; effortLevel: number; plannedTimeMinutes: number; areaId: string | null; subareaId?: string; elementId: ElementId } }
  | { kind: 'HABIT'; data: { title: string; description: string; areaId: string; subareaId?: string; elementId: ElementId; plannedTimeMinutes: number; plannedPoints: number; recurrenceType: RecurrenceEditorValue['type']; recurrenceConfig: RecurrenceEditorValue['config'] } }
  | { kind: 'QUEST' | 'PROJECT'; data: { title: string; description: string; areaId: string; elementId: ElementId; status: 'active'; dueDate: Date | null; reward: string | undefined; xpBonus: number } }
  | { kind: 'DRAFT'; title: string; description: string };

/** How each kind says "no category": a ciclo keeps the 'sem-categoria' mark and a journey the one its own composer uses. */
export const SEM_AREA = { ACTION: null, HABIT: 'sem-categoria', QUEST: 'area-sem-categoria', PROJECT: 'area-sem-categoria' } as const;

/** The command and the values for one invocation. Throws on an invalid calendar date, exactly as the page did. */
export function planoDaInvocacao(kind: InvocationKind, fields: InvocationFields, areas: readonly AreaRef[]): InvocationPlan {
  const { title, description, area, effortLevel, plannedTime, schedule, dueDate, reward } = fields;
  // The element is always the chosen area's; with no area (or an unknown one) the thing goes without a category, under Earth.
  const escolhida = area === 'none' ? undefined : areas.find(entry => entry.id === area);
  const element = (escolhida?.elementId as ElementId | undefined) ?? 'terra';
  const sub = escolhida && fields.subarea ? { subareaId: fields.subarea } : {};
  switch (kind) {
    case 'ACTION':
      return { kind, data: {
        title: title.trim(),
        dueDate: dueDate || null,
        ...(fields.dueScope && dueDate ? { dueScope: fields.dueScope } : {}),
        description: description.trim(),
        baseValue: 1,
        effortLevel,
        plannedTimeMinutes: plannedTime,
        areaId: escolhida?.id ?? SEM_AREA.ACTION,
        ...sub,
        elementId: element,
      } };
    case 'HABIT':
      return { kind, data: {
        title: title.trim(),
        description: description.trim(),
        areaId: escolhida?.id ?? SEM_AREA.HABIT,
        ...sub,
        elementId: element,
        plannedTimeMinutes: plannedTime,
        plannedPoints: effortLevel * 5,
        recurrenceType: schedule.type,
        recurrenceConfig: schedule.config,
      } };
    case 'QUEST':
    case 'PROJECT':
      return { kind, data: {
        title: title.trim(),
        description: description.trim(),
        areaId: escolhida?.id ?? SEM_AREA[kind],
        elementId: element,
        status: 'active',
        dueDate: dateFromInput(dueDate),
        reward: reward || undefined,
        xpBonus: kind === 'QUEST' ? 50 : 100,
      } };
    case 'DRAFT':
      return { kind, title: title.trim(), description: description.trim() };
  }
}

/** The line "Pontos" of the review: what a ritual earns once, what a cycle earns each day, or the bonus of a conquest. */
export function pontosDaInvocacao(kind: InvocationKind, effortLevel: number): string {
  if (kind === 'ACTION') return `+${(1 * EFFORT_MULTIPLIERS[effortLevel - 1]).toFixed(1)}`;
  if (kind === 'HABIT') return `+${effortLevel * 5} por dia`;
  return 'Agrega + bônus XP';
}

/** "5 min", "1 h", "1 h 30": the time of a ritual or a cycle, said short. */
export function rotuloDeTempo(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${horas} h ${resto}` : `${horas} h`;
}
