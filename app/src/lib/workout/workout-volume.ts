/**
 * Workout volume over time (item 16b; Matheus, 01/12/2026: shown in Treinos, next to the weekly
 * summary). Per week or month: minutes trained and sessions completed. Only completed sessions
 * count; the active time is used when the session has it.
 *
 * Pure: no stores, storage or network.
 */
import { periodWindows, type PeriodOptions } from '../domain/xp-timeline';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];

export interface VolumePeriod { start: number; end: number; minutes: number; sessions: number }

/** `sessions` is the workout history (`nativeHistory` of the workout store). */
export function workoutVolume(sessions: unknown, options: PeriodOptions): { periods: VolumePeriod[]; minutes: number; sessions: number } {
  const periods: VolumePeriod[] = periodWindows(options).map(window => ({ ...window, minutes: 0, sessions: 0 }));
  const add = (session: Data) => {
    if (session.status !== 'completed' || typeof session.completedAt !== 'string') return;
    const moment = new Date(session.completedAt);
    if (!Number.isFinite(moment.getTime())) return;
    const day = new Date(moment.getFullYear(), moment.getMonth(), moment.getDate()).getTime();
    const period = periods.find(item => day >= item.start && day < item.end);
    if (!period) return;
    const seconds = typeof session.activeDurationSeconds === 'number' && session.activeDurationSeconds > 0 ? session.activeDurationSeconds
      : typeof session.durationSeconds === 'number' && session.durationSeconds > 0 ? session.durationSeconds : 0;
    period.minutes += seconds / 60;
    period.sessions += 1;
  };
  for (const session of list(sessions)) add(session);
  for (const period of periods) period.minutes = Math.round(period.minutes);
  return { periods, minutes: periods.reduce((sum, p) => sum + p.minutes, 0), sessions: periods.reduce((sum, p) => sum + p.sessions, 0) };
}
