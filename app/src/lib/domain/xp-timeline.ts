/**
 * XP per element over time, read from the ledger of what was executed (item 12).
 * Pure: takes the events and a clock, never a store. The Evolução tab of the
 * Grimório draws it; every bar is a sum of events that each have their origin.
 */
import type { Element, LedgerEvent, LedgerSource } from './ledger';

export type Granularity = 'week' | 'month';
/** Where XP came from, as the person reads it (workouts are "Treinos"). */
export type XpOrigin = 'cycle' | 'task' | 'step' | 'workout' | 'bonus' | 'spark' | 'clarity' | 'planning' | 'resonance' | 'harmony' | 'milestone' | 'book';
export const XP_ORIGINS: readonly XpOrigin[] = ['cycle', 'task', 'step', 'workout', 'bonus', 'spark', 'clarity', 'planning', 'resonance', 'harmony', 'milestone', 'book'];
const ORIGIN_OF: Record<LedgerSource, XpOrigin> = { cycle: 'cycle', task: 'task', step: 'step', native: 'workout', bonus: 'bonus', spark: 'spark', clarity: 'clarity', planning: 'planning', resonance: 'resonance', harmony: 'harmony', milestone: 'milestone', book: 'book' };
const TIMELINE_ELEMENTS: readonly Element[] = ['terra', 'agua', 'fogo', 'ar'];

export interface XpPeriod {
  /** Local midnight that opens the period, as a timestamp. */
  start: number;
  /** Exclusive end. */
  end: number;
  byElement: Record<Element, number>;
  total: number;
}

export interface XpTimeline {
  periods: XpPeriod[];
  /** XP in the visible window per origin and element. */
  byOrigin: Record<XpOrigin, Record<Element, number>>;
  total: number;
  /** Events with XP but no readable date: counted in the balances, not drawable on a calendar. */
  undatedXp: number;
}

const zero = (): Record<Element, number> => ({ terra: 0, agua: 0, fogo: 0, ar: 0 });
const round = (value: number) => Math.round(value * 1000) / 1000;

/** The local day an event counts for: its calendar day when it has one, else the moment it happened. */
export function eventDate(event: Pick<LedgerEvent, 'day' | 'occurredAt'>): Date | null {
  const day = event.day && /^(\d{4})-(\d{2})-(\d{2})$/.exec(event.day);
  if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  if (!event.occurredAt) return null;
  const moment = new Date(event.occurredAt);
  return Number.isFinite(moment.getTime()) ? new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()) : null;
}

function periodStart(date: Date, granularity: Granularity, weekStartsOn: 0 | 1): Date {
  if (granularity === 'month') return new Date(date.getFullYear(), date.getMonth(), 1);
  const back = (date.getDay() - weekStartsOn + 7) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - back);
}
function shift(start: Date, granularity: Granularity, by: number): Date {
  return granularity === 'month' ? new Date(start.getFullYear(), start.getMonth() + by, 1) : new Date(start.getFullYear(), start.getMonth(), start.getDate() + by * 7);
}

export interface PeriodOptions { granularity: Granularity; count: number; now: Date; weekStartsOn?: 0 | 1 }
/** The last `count` weeks or months up to `now`, oldest first: local midnight that opens each, and the next one. */
export function periodWindows({ granularity, count, now, weekStartsOn = 0 }: PeriodOptions): { start: number; end: number }[] {
  const current = periodStart(now, granularity, weekStartsOn);
  return Array.from({ length: count }, (_, index) => {
    const start = shift(current, granularity, index - count + 1);
    return { start: start.getTime(), end: shift(start, granularity, 1).getTime() };
  });
}

/** The last `count` weeks or months up to `now`, oldest first, each with its XP per element. */
export function xpTimeline(events: readonly LedgerEvent[], options: PeriodOptions): XpTimeline {
  const periods: XpPeriod[] = periodWindows(options).map(window => ({ ...window, byElement: zero(), total: 0 }));
  const byOrigin = Object.fromEntries(XP_ORIGINS.map(origin => [origin, zero()])) as Record<XpOrigin, Record<Element, number>>;
  const first = periods[0]?.start ?? 0, last = periods.at(-1)?.end ?? 0;
  let undatedXp = 0;
  for (const event of events) {
    if (!event.element || event.xp <= 0) continue;
    const date = eventDate(event);
    if (!date) { undatedXp += event.xp; continue; }
    const time = date.getTime();
    if (time < first || time >= last) continue;
    const period = periods.find(item => time >= item.start && time < item.end);
    if (!period) continue;
    period.byElement[event.element] += event.xp;
    byOrigin[ORIGIN_OF[event.source]][event.element] += event.xp;
  }
  for (const period of periods) {
    for (const el of TIMELINE_ELEMENTS) period.byElement[el] = round(period.byElement[el]);
    period.total = round(TIMELINE_ELEMENTS.reduce((sum, el) => sum + period.byElement[el], 0));
  }
  for (const origin of XP_ORIGINS) for (const el of TIMELINE_ELEMENTS) byOrigin[origin][el] = round(byOrigin[origin][el]);
  return { periods, byOrigin, total: round(periods.reduce((sum, period) => sum + period.total, 0)), undatedXp: round(undatedXp) };
}
