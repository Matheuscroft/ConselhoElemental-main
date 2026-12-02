/**
 * Presentation-only aggregations over existing workout sessions.
 * No domain rules (XP, Terra, stamina) live here.
 */
import { sessionActivity } from './activity-history';
import type { NativeWorkoutSession } from '@/types/workout';

export interface DayBucket {
  /** yyyy-mm-dd in local time */
  key: string;
  date: Date;
  /** Single-letter weekday label */
  initial: string;
  /** Full weekday name */
  weekday: string;
  minutes: number;
  workouts: number;
}

const WEEKDAY_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export const toLocalDayKey = (value: Date | string): string => {
  const date = typeof value === 'string' ? new Date(value) : value;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const isCompletedSession = (session: NativeWorkoutSession): boolean => session.status === 'completed';

/** Last `days` calendar days ending today, oldest first. */
export const buildDayBuckets = (sessions: NativeWorkoutSession[], days = 7, today = new Date()): DayBucket[] => {
  const buckets: DayBucket[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    buckets.push({
      key: toLocalDayKey(date),
      date,
      initial: WEEKDAY_INITIALS[date.getDay()],
      weekday: date.toLocaleDateString('pt-BR', { weekday: 'long' }),
      minutes: 0,
      workouts: 0,
    });
  }

  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  sessions.filter(isCompletedSession).forEach((session) => {
    const bucket = byKey.get(toLocalDayKey(session.completedAt ?? session.startedAt));
    if (!bucket) return;
    bucket.minutes += sessionActivity(session).seconds / 60;
    bucket.workouts += 1;
  });

  return buckets.map((bucket) => ({
    ...bucket,
    minutes: Math.round(bucket.minutes),
  }));
};

