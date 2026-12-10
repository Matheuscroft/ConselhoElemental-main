/**
 * Panels of the Evolução tab beyond XP (item 16b; Matheus, 01/12/2026): minutes per area and
 * adherence to the ciclos. Both read only what was recorded: the ledger's executions (with their
 * minutes and area) and the closed days (what was due, and whether it was done).
 *
 * Pure: no stores, storage or network.
 */
import { dateOfKey, readClosedDays } from './day-close';
import { EXECUTION_SOURCES, type LedgerEvent } from './ledger';
import { eventDate, periodWindows, type PeriodOptions } from './xp-timeline';

const round = (value: number) => Math.round(value * 10) / 10;

export interface AreaMinutes { areaId: string; minutes: number }
/** Minutes recorded in each area across the whole window, most first. */
export function minutesByArea(events: readonly LedgerEvent[], options: PeriodOptions): { areas: AreaMinutes[]; total: number } {
  const windows = periodWindows(options);
  const first = windows[0]?.start ?? 0, last = windows.at(-1)?.end ?? 0;
  const byArea = new Map<string, number>();
  for (const event of events) {
    if (!EXECUTION_SOURCES.includes(event.source) || !event.areaId || !event.minutes || event.minutes <= 0) continue;
    const date = eventDate(event);
    if (!date || date.getTime() < first || date.getTime() >= last) continue;
    byArea.set(event.areaId, (byArea.get(event.areaId) ?? 0) + event.minutes);
  }
  const areas = [...byArea].map(([areaId, minutes]) => ({ areaId, minutes: round(minutes) })).sort((a, b) => b.minutes - a.minutes || a.areaId.localeCompare(b.areaId));
  return { areas, total: round(areas.reduce((sum, area) => sum + area.minutes, 0)) };
}

export interface AdherencePeriod { start: number; end: number; due: number; done: number }
export interface CycleAdherence { habitId: string; due: number; done: number }
/**
 * Of the ciclos due on the closed days, how many were done: per week or month, and per ciclo over the
 * window. Encargos with a date and sequences count in the periods; the per-ciclo table lists ciclos.
 */
export function cycleAdherence(core: Record<string, unknown>, options: PeriodOptions): { periods: AdherencePeriod[]; cycles: CycleAdherence[]; due: number; done: number } {
  const { closes, done } = readClosedDays(core);
  const periods: AdherencePeriod[] = periodWindows(options).map(window => ({ ...window, due: 0, done: 0 }));
  const first = periods[0]?.start ?? 0, last = periods.at(-1)?.end ?? 0;
  const cycles = new Map<string, CycleAdherence>();
  for (const close of closes) {
    const time = dateOfKey(close.id).getTime();
    if (time < first || time >= last) continue;
    const period = periods.find(item => time >= item.start && time < item.end);
    if (!period) continue;
    for (const item of close.due) {
      const ok = done(item.ref, close.id, item.since, item.times);
      period.due += 1;
      if (ok) period.done += 1;
      if (!item.ref.startsWith('habit:')) continue;
      const habitId = item.ref.slice('habit:'.length);
      const entry = cycles.get(habitId) ?? { habitId, due: 0, done: 0 };
      entry.due += 1;
      if (ok) entry.done += 1;
      cycles.set(habitId, entry);
    }
  }
  const list = [...cycles.values()].sort((a, b) => b.due - a.due || b.done / b.due - a.done / a.due || a.habitId.localeCompare(b.habitId));
  return { periods, cycles: list, due: periods.reduce((sum, p) => sum + p.due, 0), done: periods.reduce((sum, p) => sum + p.done, 0) };
}
