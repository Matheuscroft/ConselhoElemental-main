import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { calculateHabitStreak, findHabitScheduleRoot } from '@/lib/temporal/habit-streak';
import type { Habit, HabitCompletion, User } from '@/types';

type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const completion = (value: unknown): value is HabitCompletion =>
  record(value) && typeof value.id === 'string' && typeof value.habitId === 'string' && 'completionDate' in value;

/** Every completion id anywhere in a core state (all profiles, habits and the parallel `actions` list). */
export function completionIds(state: unknown, into = new Set<string>()): Set<string> {
  if (Array.isArray(state)) for (const item of state) completionIds(item, into);
  else if (record(state)) {
    if (completion(state)) into.add(state.id);
    else for (const value of Object.values(state)) completionIds(value, into);
  }
  return into;
}

/** Completion ids per habit, to tell which habits the merge changed. */
export function completionsByHabit(state: unknown, into = new Map<string, string>()): Map<string, string> {
  const walk = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (!record(value)) return;
    if (typeof value.id === 'string' && Array.isArray(value.completions)) {
      into.set(value.id, value.completions.filter(completion).map(item => item.id).sort().join(','));
    }
    for (const nested of Object.values(value)) if (typeof nested === 'object') walk(nested);
  };
  walk(state);
  return into;
}

export interface CompletionSides { local: Set<string>; remote: Set<string>; base: Set<string> }

function dayOf(item: HabitCompletion): string {
  return typeof item.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dateKey) ? item.dateKey : dailyDateKey(completionDay(item));
}
const instant = (item: HabitCompletion) => { const time = new Date(item.completionDate).getTime(); return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY; };

/**
 * One habit, one day, one completion (Matheus, 30/11/2026). The app itself never
 * completes a habit twice on the same day, but two devices can, each offline.
 * Only such cross-device pairs are settled (a pair already on one device stays as
 * it is): the one already saved in the account is kept, else the earliest; the rest go.
 */
function duplicates(completions: readonly HabitCompletion[], sides: CompletionSides): Set<string> {
  const byDay = new Map<string, HabitCompletion[]>();
  // A bill's cycle (Cofre, ADR-016) is one per due date, not per day: two bills' months may be paid on the same day.
  for (const item of completions) { const day = item.contaPeriodo ? `conta:${item.contaPeriodo}` : dayOf(item); byDay.set(day, [...(byDay.get(day) ?? []), item]); }
  const drop = new Set<string>();
  for (const group of byDay.values()) {
    if (group.length < 2) continue;
    const crossDevice = group.some(item => !sides.local.has(item.id)) && group.some(item => !sides.remote.has(item.id));
    if (!crossDevice) continue;
    const saved = (item: HabitCompletion) => Number(sides.base.has(item.id)) * 2 + Number(sides.remote.has(item.id));
    const keep = [...group].sort((a, b) => saved(b) - saved(a) || instant(a) - instant(b) || a.id.localeCompare(b.id))[0];
    for (const item of group) if (item !== keep) drop.add(item.id);
  }
  return drop;
}

/**
 * After a merge, for one profile: drops cross-device duplicate completions, takes
 * their XP back by the amount recorded on them (the same ledger as an undo), and
 * recomputes streak, longest streak and last completion of every habit whose
 * completions the merge changed. Level and the profile totals are derived from
 * these when the stores load (`recomputeUserProgress`).
 */
export function settleMergedProfile(profile: Data, sides: CompletionSides, before: Map<string, string>): { profile: Data; removed: number } {
  if (!Array.isArray(profile.habits)) return { profile, removed: 0 };
  const habits = profile.habits as Habit[];
  const drop = new Set<string>();
  const collect = (items: readonly Habit[]) => items.forEach(habit => {
    if (Array.isArray(habit.completions)) for (const id of duplicates(habit.completions.filter(completion), sides)) drop.add(id);
    if (Array.isArray(habit.childHabits)) collect(habit.childHabits);
  });
  collect(habits);
  const memberships = Array.isArray(profile.sequenceMemberships) ? profile.sequenceMemberships as { habitId?: unknown }[] : [];
  const changed = (habit: Habit, completions: readonly HabitCompletion[]) => before.get(habit.id) !== completions.map(item => item.id).sort().join(',');
  const settle = (habit: Habit): Habit => {
    const completions = Array.isArray(habit.completions) ? habit.completions.filter(item => !drop.has(item.id)) : habit.completions;
    const childHabits = Array.isArray(habit.childHabits) ? habit.childHabits.map(settle) : habit.childHabits;
    let next: Habit = completions === habit.completions && childHabits === habit.childHabits ? habit : { ...habit, completions, childHabits };
    if (Array.isArray(completions) && changed(habit, completions)) {
      const root = findHabitScheduleRoot(habits, habit.id) ?? habit;
      const rotates = memberships.some(member => member.habitId === root.id);
      const run = calculateHabitStreak(completions, root, rotates);
      const longest = Math.max(typeof habit.longestStreak === 'number' ? habit.longestStreak : 0, run.longestStreak);
      // Stored as text, like every date in the archive.
      const last = run.lastCompletedAt ? new Date(run.lastCompletedAt).toISOString() : null;
      const stored = habit.lastCompletedAt ? new Date(habit.lastCompletedAt as unknown as string).toISOString() : null;
      if (habit.streak !== run.streak || habit.longestStreak !== longest || stored !== last) {
        next = { ...next, streak: run.streak, longestStreak: longest, lastCompletedAt: last as unknown as Date };
      }
    }
    return next;
  };
  const settled = habits.map(settle);
  if (settled.every((habit, index) => habit === habits[index])) return { profile, removed: 0 };
  let out: Data = { ...profile, habits: settled };
  if (drop.size && record(profile.user)) out = { ...out, user: applyCycleXpDelta(profile.user as unknown as User, habits, settled) };
  // The parallel `actions` list repeats each habit's completions and streak (double write, item 11).
  if (Array.isArray(profile.actions)) {
    const byId = new Map<string, Habit>();
    const index = (items: readonly Habit[]) => items.forEach(habit => { byId.set(habit.id, habit); if (Array.isArray(habit.childHabits)) index(habit.childHabits); });
    index(settled);
    out = { ...out, actions: (profile.actions as Data[]).map(action => {
      const habit = typeof action.id === 'string' ? byId.get(action.id) : undefined;
      let next = action;
      if (Array.isArray(action.completions) && action.completions.some(item => completion(item) && drop.has(item.id))) {
        next = { ...next, completions: action.completions.filter(item => !(completion(item) && drop.has(item.id))) };
      }
      if (habit && 'streak' in action && (action.streak !== habit.streak || action.longestStreak !== habit.longestStreak || action.lastCompletedAt !== habit.lastCompletedAt)) {
        next = { ...next, streak: habit.streak, longestStreak: habit.longestStreak, lastCompletedAt: habit.lastCompletedAt };
      }
      return next;
    }) };
  }
  return { profile: out, removed: drop.size };
}
