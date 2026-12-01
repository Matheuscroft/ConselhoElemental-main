/**
 * Closing the day (02-Motor §9.2–9.4; decisions of Matheus, 01/12/2026).
 *
 * The first time the app opens after a local midnight, each past day gets a record with the
 * list of what was due that day, frozen: ciclos scheduled for it, active sequences (one
 * occurrence each) and encargos with that date. The Harmonia do dia and the weekly and
 * monthly milestones are read from these records and the completions (`ledger.ts`): nothing
 * else is saved, so completing later what was due pays, and undoing takes it back.
 *
 * Pure: no stores, storage or network.
 */
import { operationalDateKey, recurrenceMatchesDate } from '../temporal/recurrence';
import type { ElementId, RecurrenceConfig, RecurrenceType } from '@/types';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];

/** The first day the rules apply to (they apply from the day they entered, not before). */
export const DAY_CLOSE_START = '2026-12-01';
/** A device that stayed closed a long time closes at most this many past days at once. */
const MAX_DAYS_AT_ONCE = 62;

export interface DueItem {
  /** `habit:<id>`, `sequence:<id>` or `task:<id>`. */
  ref: string;
  /** The ciclo's element when the day closed (milestones pay it); null for sequences and encargos. */
  element: ElementId | null;
}
export interface DayClose {
  /** The local day, `YYYY-MM-DD`. */
  id: string;
  due: DueItem[];
  closedAt: string;
}

const pad = (value: number) => String(value).padStart(2, '0');
export const localDateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const dateOfKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const ELEMENTS: readonly ElementId[] = ['terra', 'fogo', 'agua', 'ar'];

const schedule = (item: Data) => ({ recurrenceType: item.recurrenceType as RecurrenceType, recurrenceConfig: (record(item.recurrenceConfig) ? item.recurrenceConfig : {}) as RecurrenceConfig,
  createdAt: item.createdAt as string, startDate: item.startDate as string | undefined });

/** What was due on a day, by the same rules as the agenda (temporal selectors). */
export function dueOnDate(state: { habits?: unknown; cycleSequences?: unknown; tasks?: unknown }, dayKey: string): DueItem[] {
  const day = dateOfKey(dayKey);
  const due: DueItem[] = [];
  for (const habit of list(state.habits)) {
    if (typeof habit.id !== 'string' || habit.controlledBySequenceId || !habit.recurrenceType) continue;
    try { if (!recurrenceMatchesDate(schedule(habit), day)) continue; } catch { continue; }
    due.push({ ref: `habit:${habit.id}`, element: ELEMENTS.includes(habit.elementId as ElementId) ? habit.elementId as ElementId : null });
  }
  for (const sequence of list(state.cycleSequences)) {
    if (typeof sequence.id !== 'string' || sequence.isActive !== true || !sequence.recurrenceType) continue;
    try { if (!recurrenceMatchesDate(schedule(sequence), day)) continue; } catch { continue; }
    due.push({ ref: `sequence:${sequence.id}`, element: null });
  }
  for (const task of list(state.tasks)) {
    if (typeof task.id !== 'string') continue;
    let key: string | null = null;
    try { key = operationalDateKey(task.dueDate as string | null); } catch { key = null; }
    if (key === dayKey) due.push({ ref: `task:${task.id}`, element: null });
  }
  return due;
}

/** The past days still without a record, oldest first (from the start of the rules, never today). */
export function daysToClose(closes: readonly { id: string }[], now: Date, start = DAY_CLOSE_START): string[] {
  const closed = new Set(closes.map(close => close.id));
  const today = localDateKey(now);
  const days: string[] = [];
  for (let day = dateOfKey(today), n = 0; n < MAX_DAYS_AT_ONCE; n++) {
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 12);
    const key = localDateKey(day);
    if (key < start) break;
    if (!closed.has(key)) days.push(key);
  }
  return days.reverse();
}
