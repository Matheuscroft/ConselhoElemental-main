/**
 * Tarefas de período (ADR-009; Matheus, 09/12/2026): encargos com prazo de semana, mês ou ano, e
 * ciclos de 1× por semana, mês ou ano, em qualquer dia, com janela opcional.
 *
 * Everything here works on local calendar keys (`YYYY-MM-DD`). The week is fixed, Monday to
 * Sunday, so a deadline and its points are the same on every device (like the milestones).
 * Pure: no stores, storage or network.
 */
import type { PeriodScope, RecurrenceConfig, RecurrenceType } from '@/types';

const pad = (value: number) => String(value).padStart(2, '0');
export const keyOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const dateOf = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const KEY = /^\d{4}-\d{2}-\d{2}$/;
/** A key from a key, a Date or an ISO timestamp; null when it is not a date. */
export function toKey(value: unknown): string | null {
  if (typeof value === 'string' && KEY.test(value)) return value;
  const date = value instanceof Date ? value : typeof value === 'string' || typeof value === 'number' ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? keyOf(date) : null;
}
const lastDayOfMonth = (year: number, month: number) => new Date(year, month, 0).getDate();
const isScope = (value: unknown): value is PeriodScope => value === 'week' || value === 'month' || value === 'year';

export interface PeriodRange {
  scope: PeriodScope;
  /** First and last day, inclusive. */
  start: string;
  end: string;
}

/** The week (Monday to Sunday), month or year that holds a day. */
export function periodOf(scope: PeriodScope, day: string | Date): PeriodRange {
  const date = typeof day === 'string' ? dateOf(day) : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
  const y = date.getFullYear(), m = date.getMonth() + 1;
  if (scope === 'year') return { scope, start: `${y}-01-01`, end: `${y}-12-31` };
  if (scope === 'month') return { scope, start: `${y}-${pad(m)}-01`, end: `${y}-${pad(m)}-${pad(lastDayOfMonth(y, m))}` };
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { scope, start: keyOf(monday), end: keyOf(sunday) };
}

/** The same kind of period, `steps` periods away. */
export function shiftPeriod(range: PeriodRange, steps: number): PeriodRange {
  const start = dateOf(range.start);
  if (range.scope === 'week') start.setDate(start.getDate() + 7 * steps);
  else if (range.scope === 'month') start.setMonth(start.getMonth() + steps, 1);
  else start.setFullYear(start.getFullYear() + steps, 0, 1);
  return periodOf(range.scope, start);
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const monthName = (month: number) => MONTHS[month - 1] ?? '';
const short = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;
/** "07/12 a 13/12", "dezembro de 2026", "2026". */
export function periodLabel(range: PeriodRange): string {
  if (range.scope === 'week') return `${short(range.start)} a ${short(range.end)}`;
  if (range.scope === 'month') return `${monthName(Number(range.start.slice(5, 7)))} de ${range.start.slice(0, 4)}`;
  return range.start.slice(0, 4);
}
/** "desta semana", "deste mês", "deste ano". */
export const SCOPE_LABEL: Record<PeriodScope, { deste: string; nome: string; por: string }> = {
  week: { deste: 'desta semana', nome: 'semana', por: '1× por semana' },
  month: { deste: 'deste mês', nome: 'mês', por: '1× por mês' },
  year: { deste: 'deste ano', nome: 'ano', por: '1× por ano' },
};

// ---------- encargos ----------

export interface PeriodTaskLike { dueDate?: string | Date | null; dueScope?: PeriodScope | null; isCompleted?: boolean }

/** The deadline saved on an encargo of a period: the last day of the period that holds `day`. */
export const periodDueDate = (scope: PeriodScope, day: string | Date) => periodOf(scope, day).end;

/** Where an encargo of a period stands today: its own period, an earlier one (carried over) or a later one. */
export function periodTaskStatus(task: PeriodTaskLike, today: string): { period: PeriodRange; when: 'atual' | 'anterior' | 'futuro' } | null {
  if (!isScope(task.dueScope)) return null;
  const due = toKey(task.dueDate);
  if (!due) return null;
  const period = periodOf(task.dueScope, due), now = periodOf(task.dueScope, today);
  return { period, when: period.end < now.start ? 'anterior' : period.start > now.end ? 'futuro' : 'atual' };
}

/**
 * The encargos of a period, as a period list shows them: those whose deadline is that period, and,
 * when the period is the current one, the unfinished ones of earlier periods of the same kind
 * (they keep showing until done, with no cost).
 */
export function tasksOfPeriod<T extends PeriodTaskLike>(tasks: readonly T[], range: PeriodRange, today: string): T[] {
  const current = periodOf(range.scope, today).start === range.start;
  return tasks.filter(task => {
    if (task.dueScope !== range.scope) return false;
    const due = toKey(task.dueDate);
    if (!due) return false;
    if (due >= range.start && due <= range.end) return true;
    return current && !task.isCompleted && due < range.start;
  });
}

/** Planned ahead (ADR-009): a period, or a day after the day it was planned on. Only encargos. */
export function plannedAhead(task: PeriodTaskLike, today: string): boolean {
  if (isScope(task.dueScope)) return true;
  const due = toKey(task.dueDate);
  return !!due && due > today;
}

// ---------- ciclos ----------

export interface PeriodHabitLike {
  recurrenceType?: RecurrenceType | string;
  recurrenceConfig?: RecurrenceConfig;
  createdAt?: unknown;
  startDate?: unknown;
  completions?: readonly { dateKey?: string; completionDate?: unknown; contaPeriodo?: string }[];
}

export const isPeriodHabit = (habit: PeriodHabitLike) => habit.recurrenceType === 'PERIOD' && isScope(habit.recurrenceConfig?.per);

export interface PeriodWindow { period: PeriodRange; start: string; end: string }

/** The window of a ciclo of a period inside the period that holds `day` (the whole period without a window). */
export function windowOf(config: RecurrenceConfig | undefined, day: string | Date): PeriodWindow | null {
  const per = config?.per;
  if (!isScope(per)) return null;
  const period = periodOf(per, day);
  const from = config?.windowFrom, to = config?.windowTo;
  if (per === 'week' || !Number.isInteger(from) || !Number.isInteger(to)) return { period, start: period.start, end: period.end };
  const y = Number(period.start.slice(0, 4));
  if (per === 'month') {
    const m = Number(period.start.slice(5, 7)), last = lastDayOfMonth(y, m);
    const a = Math.min(Math.max(1, from!), last), b = Math.min(Math.max(a, to!), last);
    return { period, start: `${y}-${pad(m)}-${pad(a)}`, end: `${y}-${pad(m)}-${pad(b)}` };
  }
  const a = Math.min(Math.max(1, from!), 12), b = Math.min(Math.max(a, to!), 12);
  return { period, start: `${y}-${pad(a)}-01`, end: `${y}-${pad(b)}-${pad(lastDayOfMonth(y, b))}` };
}

const completionKey = (completion: { dateKey?: string; completionDate?: unknown }) =>
  typeof completion.dateKey === 'string' && KEY.test(completion.dateKey) ? completion.dateKey : toKey(completion.completionDate);

/**
 * The occurrence of a ciclo of a period in the period that holds `day`: none before the ciclo began
 * (its window ended before the start) or after its end date (`until`).
 */
export function occurrenceOf(habit: PeriodHabitLike, day: string | Date): PeriodWindow | null {
  if (!isPeriodHabit(habit)) return null;
  const window = windowOf(habit.recurrenceConfig, day);
  if (!window) return null;
  const began = toKey(habit.startDate ?? habit.createdAt);
  if (began && window.end < began) return null;
  const until = habit.recurrenceConfig?.until;
  if (typeof until === 'string' && KEY.test(until) && window.start > until) return null;
  return window;
}

/** How many times a ciclo of a period asks for in each occurrence (3× por semana); 1 by default. */
export const timesOf = (config: RecurrenceConfig | undefined) => Number.isInteger(config?.times) && config!.times! > 1 ? config!.times! : 1;

/**
 * Whether a stamped completion (Cofre, ADR-016: the due date it paid) belongs to a period: a day inside the week, or the
 * month or year the period starts with.
 */
export const stampInPeriod = (stamp: string, period: PeriodRange) => stamp.length === 10 ? stamp >= period.start && stamp <= period.end : period.start.startsWith(stamp);

/**
 * The different days with a completion from the start of the window to the end of the period, in order. A stamped one
 * counts for its stamp's period, on whatever day it was done; all the others count by their day, as always.
 */
export function daysInOccurrence(habit: PeriodHabitLike, window: PeriodWindow): string[] {
  const days = (habit.completions ?? []).map(completion => {
    const key = completionKey(completion);
    if (!key) return null;
    const counts = completion.contaPeriodo ? stampInPeriod(completion.contaPeriodo, window.period) : key >= window.start && key <= window.period.end;
    return counts ? key : null;
  });
  return [...new Set(days.filter((key): key is string => !!key))].sort();
}

/** The day a ciclo of a period was done in this occurrence: the day of its N-th different completion (N = `times`). */
export function doneInOccurrence(habit: PeriodHabitLike, window: PeriodWindow): string | null {
  return daysInOccurrence(habit, window)[timesOf(habit.recurrenceConfig) - 1] ?? null;
}

export type PeriodHabitState = 'antes' | 'aberto' | 'vence-hoje' | 'atrasado';
export interface PeriodHabitStatus {
  window: PeriodWindow; state: PeriodHabitState; doneOn: string | null;
  /** Different days done in this occurrence and how many it asks for (3× por semana: 0 to 3 of 3). */
  days: string[]; times: number;
}

/**
 * A ciclo of a period in the period that holds `at` (today by default), seen from `today`: before its
 * window, open, due today (last day of the window) or late (window over, period not). Late costs nothing.
 */
export function periodHabitStatus(habit: PeriodHabitLike, today: string, at: string = today): PeriodHabitStatus | null {
  const window = occurrenceOf(habit, at);
  if (!window) return null;
  const state: PeriodHabitState = today < window.start ? 'antes' : today === window.end ? 'vence-hoje' : today > window.end ? 'atrasado' : 'aberto';
  const days = daysInOccurrence(habit, window), times = timesOf(habit.recurrenceConfig);
  return { window, state, doneOn: days[times - 1] ?? null, days, times };
}

// ── "A cada N dias, contando da última vez" (ADR-009): the creatina that lasts 30 days ──

export const isAfterHabit = (habit: PeriodHabitLike) =>
  habit.recurrenceType === 'INTERVAL' && habit.recurrenceConfig?.fromLast === true && Number.isInteger(habit.recurrenceConfig.everyDays);

const plusDays = (key: string, days: number) => { const date = dateOf(key); date.setDate(date.getDate() + days); return keyOf(date); };

export interface AfterHabitStatus {
  /** The day it is due: the last time + N days (the reference day when it was never done). */
  due: string;
  state: PeriodHabitState;
  /** The last time it was done (up to `today`), if any. */
  last: string | null;
  every: number;
}

/**
 * When a ciclo counted from the last time is due, seen from `today`: before, due today or late (since the
 * due day; late costs nothing). Done today moves the next due day N days ahead.
 */
export function afterHabitStatus(habit: PeriodHabitLike, today: string): AfterHabitStatus | null {
  if (!isAfterHabit(habit)) return null;
  const every = habit.recurrenceConfig!.everyDays!;
  const until = habit.recurrenceConfig?.until;
  const done = (habit.completions ?? []).map(completionKey).filter((key): key is string => !!key && key <= today).sort();
  const last = done.at(-1) ?? null;
  const reference = toKey(habit.recurrenceConfig?.anchor) ?? toKey(habit.startDate ?? habit.createdAt) ?? today;
  let due = last ? plusDays(last, every) : reference;
  // Um prazo antecipado (o cuidado da Morada que venceu pelo uso) vale só depois da última vez e só traz o dia para perto.
  const forced = toKey(habit.recurrenceConfig?.dueBy);
  if (forced && (!last || forced > last) && forced < due) due = forced;
  if (typeof until === 'string' && KEY.test(until) && due > until) return null;
  return { due, last, every, state: today < due ? 'antes' : today === due ? 'vence-hoje' : 'atrasado' };
}

/** "qualquer dia", "do dia 1 ao 10", "de novembro a dezembro". */
export function windowLabel(config: RecurrenceConfig | undefined): string {
  const from = config?.windowFrom, to = config?.windowTo;
  if (config?.per === 'week' || !Number.isInteger(from) || !Number.isInteger(to)) return 'qualquer dia';
  if (config?.per === 'month') return from === to ? `no dia ${from}` : `do dia ${from} ao ${to}`;
  return from === to ? `em ${monthName(from!)}` : `de ${monthName(from!)} a ${monthName(to!)}`;
}

const ESTE: Record<PeriodScope, string> = { week: 'esta semana', month: 'este mês', year: 'este ano' };
const ANTERIOR: Record<PeriodScope, string> = { week: 'de semana anterior', month: 'de mês anterior', year: 'de ano anterior' };
/** How a deadline reads on a card: "13/12", "esta semana", "de semana anterior", "dezembro de 2026". */
export function prazoLegivel(task: PeriodTaskLike, today: string): string | null {
  const status = periodTaskStatus(task, today);
  if (status) return status.when === 'atual' ? ESTE[status.period.scope] : status.when === 'anterior' ? ANTERIOR[status.period.scope] : periodLabel(status.period);
  const due = toKey(task.dueDate);
  return due ? short(due) : null;
}
