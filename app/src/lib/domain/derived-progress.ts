/**
 * Values computed from the records, never saved (item 13; decided with Matheus, 01/12/2026).
 *
 * - **Each ciclo**: `streak`, `longestStreak` and `lastCompletedAt` come from its completions and
 *   its schedule (`calculateHabitStreak`), the same rule the screens already used.
 * - **The character**: `streak`/`longestStreak` (days in a row with something completed) and
 *   `totalScore` (the points that set the base of Prana), with exactly the formulas the app used
 *   when it saved them. `streak` depends on today, so it is computed, not kept.
 *
 * The store refreshes them on every change and on load; format 2 does not save them and rebuilds
 * them with these same functions. Pure: no stores, storage or network.
 */
import { completionDay } from '../cycles/completion-day';
import { calculateHabitStreak, findHabitScheduleRoot } from '../temporal/habit-streak';
import { EFFORT_MULTIPLIERS } from '../../constants/effort';
import type { Habit, HabitCompletion, Project, Quest, SequenceMembership, Task } from '@/types';

const toDayStamp = (value: Date | string | number | null | undefined): number | null => {
  if (value == null) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
};
const nonNegative = (value: unknown): number | null => {
  if (typeof value === 'number') return Number.isNaN(value) ? null : Math.max(0, value);
  if (typeof value === 'string' && value.trim()) { const parsed = Number(value.trim()); return Number.isNaN(parsed) ? null : Math.max(0, parsed); }
  return null;
};
const plannedPoints = (habit: Habit) => nonNegative(habit.plannedPoints) ?? nonNegative(habit.semanticValueBackup?.plannedPoints) ?? 0;
const basePoints = (habit: Habit) => {
  const semantic = habit.semanticType ?? 'VALUABLE';
  if (semantic !== 'valuable' && semantic !== 'VALUABLE') return 0;
  return habit.childHabits.length > 0 ? 0 : plannedPoints(habit);
};
const completedOn = (habit: Habit, day: Date | string | number) => {
  const target = toDayStamp(day);
  return target != null && habit.completions.some(completion => toDayStamp(completionDay(completion)) === target);
};
const descendantsScore = (habits: readonly Habit[], day: Date | string | number): number =>
  habits.reduce((sum, habit) => sum + (completedOn(habit, day) ? basePoints(habit) : 0) + descendantsScore(habit.childHabits, day), 0);

/** Days in a row up to today, and the longest run, from a set of local days. */
function runOfDays(days: ReadonlySet<number>, now: Date) {
  if (!days.size) return { streak: 0, longestStreak: 0 };
  const ordered = [...days].sort((a, b) => a - b);
  const oneDay = 24 * 60 * 60 * 1000;
  let longestStreak = 1, run = 1;
  for (let i = 1; i < ordered.length; i++) {
    run = ordered[i] - ordered[i - 1] === oneDay ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let streak = 0;
  if (days.has(today)) {
    streak = 1;
    for (let cursor = today - oneDay; days.has(cursor); cursor -= oneDay) streak += 1;
  }
  return { streak, longestStreak };
}

/** The character's derived values, with the formulas the app used when it saved them. */
type ProgressState = { tasks: readonly Task[]; habits: readonly Habit[]; projects: readonly Project[]; quests: readonly Quest[]; user?: unknown };
/** O que foi guardado de itens apagados (preservados.ts). */
const kept = (state: ProgressState): { total?: number; dias?: number[] }[] => {
  const list = (state.user as { pontosPreservados?: unknown } | undefined)?.pontosPreservados;
  return Array.isArray(list) ? list : [];
};

/** The days on which something was done, deleted items included. */
export function progressDays(state: ProgressState): Set<number> {
  const days = new Set<number>();
  const walk = (habit: Habit) => {
    for (const completion of habit.completions ?? []) {
      const day = toDayStamp(completionDay(completion));
      if (day != null) days.add(day);
    }
    for (const child of habit.childHabits ?? []) walk(child);
  };
  (state.habits ?? []).forEach(walk);
  (state.tasks ?? []).forEach(task => { if (task.isCompleted) { const day = toDayStamp(task.updatedAt); if (day != null) days.add(day); } });
  kept(state).forEach(item => item.dias?.forEach(day => days.add(day)));
  return days;
}

export function userProgress(state: ProgressState, now = new Date()) {
  const taskScore = (state.tasks ?? []).reduce((sum, task) => {
    if (!task.isCompleted) return sum;
    if (task.sourceModule === 'modulo_treino') return sum + (task.completedScore ?? 0);
    return sum + Math.round((task.baseValue || 1) * EFFORT_MULTIPLIERS[task.effortLevel || 1]);
  }, 0);
  let habitScore = 0;
  const walk = (habit: Habit, root: boolean) => {
    for (const completion of habit.completions ?? []) {
      if (root) {
        const recorded = nonNegative(completion.executedScore) ?? nonNegative(completion.scoreEarned);
        habitScore += recorded ?? ((completedOn(habit, completionDay(completion)) ? basePoints(habit) : 0) + descendantsScore(habit.childHabits, completionDay(completion)));
      }
    }
    for (const child of habit.childHabits ?? []) walk(child, false);
  };
  (state.habits ?? []).forEach(habit => walk(habit, true));
  const keptScore = kept(state).reduce((sum, item) => sum + (nonNegative(item.total) ?? 0), 0);
  const goalScore = [...(state.projects ?? []), ...(state.quests ?? [])].reduce((sum, goal) => sum + (goal.isCompleted ? goal.completionBonus?.amount ?? goal.xpBonus ?? 0 : 0), 0);
  return { totalScore: taskScore + habitScore + goalScore + keptScore, ...runOfDays(progressDays(state), now) };
}

/** A ciclo's derived fields, by the schedule of its root (children follow the root's agenda). */
export function habitStreak(roots: readonly Habit[], memberships: readonly SequenceMembership[], habit: Habit, completions: readonly HabitCompletion[] = habit.completions) {
  const root = findHabitScheduleRoot(roots, habit.id) ?? habit;
  const rotates = memberships.some(member => member.habitId === root.id);
  const { streak, longestStreak, lastCompletedAt } = calculateHabitStreak(completions, root, rotates);
  return { streak, longestStreak, lastCompletedAt };
}

const sameMoment = (a: unknown, b: Date | null) => {
  if (a == null || b == null) return a == null && b == null;
  const time = a instanceof Date ? a.getTime() : new Date(a as string).getTime();
  return time === b.getTime();
};

/** Every ciclo (and sub-ciclo) with its derived fields up to date; the same array when nothing changed. */
export function withHabitStreaks(roots: readonly Habit[], memberships: readonly SequenceMembership[]): Habit[] {
  let changed = false;
  const walk = (habits: readonly Habit[]): Habit[] => habits.map(habit => {
    const children = habit.childHabits?.length ? walk(habit.childHabits) : habit.childHabits;
    const derived = habitStreak(roots, memberships, habit);
    const same = habit.streak === derived.streak && habit.longestStreak === derived.longestStreak && sameMoment(habit.lastCompletedAt, derived.lastCompletedAt);
    if (same && children === habit.childHabits) return habit;
    changed = true;
    return { ...habit, ...(same ? {} : derived), childHabits: children };
  });
  const next = walk(roots);
  return changed ? next : roots as Habit[];
}
