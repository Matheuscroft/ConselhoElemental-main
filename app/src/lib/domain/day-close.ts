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
import { chaveDoDia, previstoDoDia, type Excecao, type Oficio } from '../oficio/jornada';
import { aulasDoDia } from '../liceu/grade';
import type { ItemDoLiceu } from '../liceu/tipos';
import { isPeriodHabit, occurrenceOf, stampInPeriod, timesOf } from '../temporal/periodo';
import { semArea } from '../areas/sem-area';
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
  /**
   * Ciclo of a period (ADR-009): its occurrence is closed on the last day of the period and counts as
   * done with a completion from this day (start of its window) on. It never enters the Harmonia.
   */
  since?: string;
  /** With `since`: how many different days it asks for (3× por semana); 1 when absent. */
  times?: number;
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
export function dueOnDate(state: { habits?: unknown; cycleSequences?: unknown; tasks?: unknown; workJobs?: unknown; workExceptions?: unknown; liceuItens?: unknown }, dayKey: string): DueItem[] {
  const day = dateOfKey(dayKey);
  const due: DueItem[] = [];
  for (const habit of list(state.habits)) {
    if (typeof habit.id !== 'string' || habit.controlledBySequenceId || !habit.recurrenceType) continue;
    // Ofício: due only on days with a planned shift (journey + exceptions); holidays, leave and days off are not due.
    if (habit.sourceModule === 'modulo_oficio') {
      const oficio = (list(state.workJobs) as unknown as Oficio[]).find(item => item.id === habit.sourceRefId);
      if (!oficio || previstoDoDia(oficio, list(state.workExceptions) as unknown as Excecao[], chaveDoDia(day)).minutos <= 0) continue;
      due.push({ ref: `habit:${habit.id}`, element: 'fogo' });
      continue;
    }
    // Liceu (ADR-018): the classes ciclo is due only on days with a class (breaks and holidays take them out).
    if (habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === 'aulas') {
      if (aulasDoDia(list(state.liceuItens) as unknown as ItemDoLiceu[], dayKey).length) due.push({ ref: `habit:${habit.id}`, element: 'ar' });
      continue;
    }
    // Sem área, no element (Matheus, 10/12/2026): its milestones wait until it gets an area.
    const element = !semArea(habit.areaId) && ELEMENTS.includes(habit.elementId as ElementId) ? habit.elementId as ElementId : null;
    // Ciclo of a period: one occurrence per week, month or year, closed on the period's last day.
    if (isPeriodHabit(habit as never)) {
      const window = occurrenceOf(habit as never, dayKey);
      const times = timesOf((habit as { recurrenceConfig?: RecurrenceConfig }).recurrenceConfig);
      if (window && window.period.end === dayKey) due.push({ ref: `habit:${habit.id}`, element, since: window.start, ...(times > 1 ? { times } : {}) });
      continue;
    }
    try { if (!recurrenceMatchesDate(schedule(habit), day)) continue; } catch { continue; }
    due.push({ ref: `habit:${habit.id}`, element });
  }
  for (const sequence of list(state.cycleSequences)) {
    if (typeof sequence.id !== 'string' || sequence.status !== 'ACTIVE' || !sequence.recurrenceType) continue;
    try { if (!recurrenceMatchesDate(schedule(sequence), day)) continue; } catch { continue; }
    due.push({ ref: `sequence:${sequence.id}`, element: null });
  }
  for (const task of list(state.tasks)) {
    // An encargo of a period has no day (ADR-009): it never enters a day's list.
    if (typeof task.id !== 'string' || task.dueScope === 'week' || task.dueScope === 'month' || task.dueScope === 'year') continue;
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

/**
 * The closed days of a profile, and whether a due item was done on its day: the ciclo (or a member
 * of its sequence) has a completion that day (a ciclo of a period: from `since` to that day), or the encargo is completed. The Harmonia, the
 * milestones and the adherence panel all read this, so they agree.
 */
export function readClosedDays(core: Record<string, unknown>) {
  const user = record(core.user) ? core.user : {};
  const closes = list(user.dayCloses)
    .filter(close => typeof close.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(close.id as string))
    .map(close => ({ id: close.id as string, due: list(close.due).filter(item => typeof item.ref === 'string') as unknown as DueItem[] }));
  const habitDayList = new Map<string, string[]>();
  const habitDays = new Map<string, Set<string>>();
  /** Stamped completions (Cofre, ADR-016): in a period they count by the due date paid, not by their day. */
  const habitStamps = new Map<string, { key: string; stamp: string }[]>();
  for (const habit of list(core.habits)) {
    if (typeof habit.id !== 'string') continue;
    const days = new Set<string>();
    for (const completion of list(habit.completions)) {
      const key = typeof completion.dateKey === 'string' ? completion.dateKey : (() => {
        const moment = new Date(completion.completionDate as string);
        return Number.isFinite(moment.getTime()) ? localDateKey(moment) : null;
      })();
      if (!key) continue;
      days.add(key);
      if (typeof completion.contaPeriodo === 'string') habitStamps.set(habit.id, [...(habitStamps.get(habit.id) ?? []), { key, stamp: completion.contaPeriodo }]);
      else habitDayList.set(habit.id, [...(habitDayList.get(habit.id) ?? []), key]);
    }
    habitDays.set(habit.id, days);
  }
  const members = new Map<string, string[]>();
  for (const membership of list(core.sequenceMemberships)) {
    if (typeof membership.sequenceId !== 'string' || typeof membership.habitId !== 'string') continue;
    members.set(membership.sequenceId, [...(members.get(membership.sequenceId) ?? []), membership.habitId]);
  }
  const completedTasks = new Set(list(core.tasks).filter(task => task.isCompleted === true).map(task => task.id as string));
  const done = (ref: string, day: string, since?: string, times = 1) => {
    const kind = ref.slice(0, ref.indexOf(':')), id = ref.slice(ref.indexOf(':') + 1);
    if (kind === 'habit' && since) {
      const paid = (habitStamps.get(id) ?? []).filter(item => stampInPeriod(item.stamp, { scope: 'week', start: since, end: day })).map(item => item.key);
      return new Set([...(habitDayList.get(id) ?? []).filter(key => key >= since && key <= day), ...paid]).size >= Math.max(1, times);
    }
    if (kind === 'habit') return habitDays.get(id)?.has(day) ?? false;
    if (kind === 'sequence') return (members.get(id) ?? []).some(habitId => habitDays.get(habitId)?.has(day));
    if (kind === 'task') return completedTasks.has(id);
    return false;
  };
  return { closes, done };
}
