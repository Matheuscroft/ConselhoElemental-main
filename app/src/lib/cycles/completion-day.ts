import { dailyDateKey } from './daily-tracking';

/**
 * The day a completion counts for is a calendar day of the person, not an
 * instant. A completion saved at local midnight of 30/11 on a phone in UTC+1 is
 * `2026-11-29T23:00Z`; read back on a notebook in Brasília that instant is 29/11
 * at 20:00, and the cycle showed as done the day before (Matheus, 30/11/2026).
 *
 * New completions carry `dateKey` (YYYY-MM-DD, the day chosen on the device that
 * completed it). `completionDay` turns that day into local midnight on the device
 * reading it, so every existing "same day" comparison keeps working unchanged.
 * Completions saved before `dateKey` existed are read exactly as before.
 */
export interface CompletionDayLike {
  readonly completionDate: Date | string | number;
  readonly dateKey?: string | null;
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function completionDay(completion: CompletionDayLike): Date {
  const match = typeof completion.dateKey === 'string' ? DAY.exec(completion.dateKey) : null;
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(completion.completionDate);
}

/** The `dateKey` to store with a completion made for `date` on this device. */
export function completionDateKey(date: Date | string | number): string {
  return dailyDateKey(new Date(date));
}
