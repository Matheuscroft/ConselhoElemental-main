/** Values and helpers shared by the slices of the main store. */
import { completionDay } from '@/lib/cycles/completion-day';
import { createInitialUser, createInitialOnboarding } from '@/lib/initial-character';
import { recurrenceMatchesDate } from '@/lib/temporal/recurrence';
import { calculateHabitStreak, findHabitScheduleRoot } from '@/lib/temporal/habit-streak';
import { userProgress } from '@/lib/domain/derived-progress';
import { collectLedger, xpByElement } from '@/lib/domain/ledger';
import type { Habit, CycleSequence, SequenceMembership, User, TimerState, ElementId, HabitCompletion } from '@/types';
import { AREAS, calculateTaskScore } from '@/constants';

export const initialUser = createInitialUser();


export const initialOnboarding = createInitialOnboarding();

export const initialTimer: TimerState = {
  entityId: null,
  entityType: null,
  isRunning: false,
  elapsedSeconds: 0,
  startedAt: null,
};

export const getDefaultAreaIdForElement = (elementId: ElementId): string => {
  const areaForElement = AREAS.find((area) => area.elementId === elementId);
  return areaForElement?.id || AREAS[0].id;
};

export const toValidDate = (value: Date | string | number | null | undefined): Date | null => {
  if (value == null) return null;

  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const toDayStamp = (date: Date | string | number | null | undefined): number | null => {
  const parsed = toValidDate(date);
  if (!parsed) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
};

export const isSameDay = (
  left: Date | string | number | null | undefined,
  right: Date | string | number | null | undefined
): boolean => {
  const leftStamp = toDayStamp(left);
  const rightStamp = toDayStamp(right);
  if (leftStamp == null || rightStamp == null) return false;
  return leftStamp === rightStamp;
};

export const isHabitCompletedOnDate = (
  habit: Habit,
  date: Date | string | number | null | undefined
): boolean => {
  const targetDay = toDayStamp(date);
  if (targetDay == null) return false;

  return habit.completions.some((completion) => toDayStamp(completionDay(completion)) === targetDay);
};

export const sanitizeNonNegativeNumber = (value: unknown): number | null => {
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return null;
    return Math.max(0, value);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const parsed = Number(trimmed);
    if (Number.isNaN(parsed)) return null;

    return Math.max(0, parsed);
  }

  return null;
};

export const getHabitPlannedPoints = (habit: Habit): number => {
  const livePlannedPoints = sanitizeNonNegativeNumber(habit.plannedPoints);
  if (livePlannedPoints != null) return livePlannedPoints;

  const backupPlannedPoints = sanitizeNonNegativeNumber(habit.semanticValueBackup?.plannedPoints);
  if (backupPlannedPoints != null) return backupPlannedPoints;

  return 0;
};

export const getHabitPlannedMinutes = (habit: Habit): number => {
  const livePlannedMinutes = sanitizeNonNegativeNumber(habit.plannedTimeMinutes);
  if (livePlannedMinutes != null) return livePlannedMinutes;

  const backupPlannedMinutes = sanitizeNonNegativeNumber(habit.semanticValueBackup?.plannedTimeMinutes);
  if (backupPlannedMinutes != null) return backupPlannedMinutes;

  return 0;
};

export const syncHabitSemanticBackups = (habit: Habit): Habit => {
  const semanticType = habit.semanticType ?? 'VALUABLE';
  if (semanticType !== 'valuable' && semanticType !== 'VALUABLE') return habit;

  const plannedPoints = getHabitPlannedPoints(habit);
  const plannedTimeMinutes = getHabitPlannedMinutes(habit);

  return {
    ...habit,
    plannedPoints,
    plannedTimeMinutes,
    semanticValueBackup: {
      plannedPoints,
      plannedTimeMinutes,
    },
  };
};

export const getHabitBasePoints = (habit: Habit): number => {
  const semanticType = habit.semanticType ?? 'VALUABLE';
  if (semanticType !== 'valuable' && semanticType !== 'VALUABLE') return 0;

  if (habit.childHabits.length > 0) {
    // Aggregators never contribute direct base points.
    return 0;
  }

  const points = getHabitPlannedPoints(habit);
  return points;
};

export const calculateHabitPlannedScore = (habit: Habit): number => {
  const basePoints = getHabitBasePoints(habit);
  if (basePoints <= 0) return 0;

  const plannedMinutes = getHabitPlannedMinutes(habit);
  return Math.max(0, Math.round(calculateTaskScore(basePoints, 1, plannedMinutes, true)));
};

export const calculateHabitExecutedScore = (habit: Habit, timeSpentMinutes: number): number => {
  const basePoints = getHabitBasePoints(habit);
  if (basePoints <= 0) return 0;

  const minutes = sanitizeNonNegativeNumber(timeSpentMinutes) ?? 0;
  return Math.max(0, Math.round(calculateTaskScore(basePoints, 1, minutes, true)));
};

export const getScheduledStreak = (
  state: { habits: Habit[]; sequenceMemberships: SequenceMembership[] },
  habit: Habit,
  completions: HabitCompletion[],
) => {
  const root = findHabitScheduleRoot(state.habits, habit.id) ?? habit;
  const rotates = state.sequenceMemberships.some((member) => member.habitId === root.id);
  return calculateHabitStreak(completions, root, rotates);
};

export const habitHasStartedByDate = (habit: Habit, date: Date | string | number): boolean => {
  const targetDay = toDayStamp(date);
  const startDay = toDayStamp(habit.startDate ?? habit.createdAt);
  if (targetDay == null || startDay == null) return false;
  return targetDay >= startDay;
};

export const sequenceMatchesDate = (sequence: CycleSequence, date: Date | string | number): boolean =>
  recurrenceMatchesDate(sequence, date);

export const findHabitByIdDeep = (habits: Habit[], habitId: string): Habit | null => {
  for (const habit of habits) {
    if (habit.id === habitId) return habit;
    if (habit.childHabits.length > 0) {
      const found = findHabitByIdDeep(habit.childHabits, habitId);
      if (found) return found;
    }
  }
  return null;
};

export const updateHabitByIdDeep = (habits: Habit[], habitId: string, updater: (habit: Habit) => Habit): Habit[] => {
  return habits.map((habit) => {
    if (habit.id === habitId) {
      return updater(habit);
    }
    if (habit.childHabits.length > 0) {
      return {
        ...habit,
        childHabits: updateHabitByIdDeep(habit.childHabits, habitId, updater),
      };
    }
    return habit;
  });
};

export const collectHabitIdsDeep = (habit: Habit): string[] => {
  return [habit.id, ...habit.childHabits.flatMap((child) => collectHabitIdsDeep(child))];
};

export const syncWorkoutSequenceOrder = (sequences: CycleSequence[], memberships: SequenceMembership[], habits: Habit[]): CycleSequence[] =>
  sequences.map((sequence) => sequence.memberRestriction === 'WORKOUT'
    ? { ...sequence, templateIds: memberships.filter((member) => member.sequenceId === sequence.id)
      .sort((a, b) => a.position - b.position).map((member) => findHabitByIdDeep(habits, member.habitId)?.sourceRefId)
      .filter((id): id is string => Boolean(id)) } : sequence);

export const normalizeSequenceState = (
  sequences: CycleSequence[],
  memberships: SequenceMembership[]
): { sequences: CycleSequence[]; memberships: SequenceMembership[] } => {
  const clonedMemberships = memberships.map((membership) => ({ ...membership }));

  sequences.forEach((sequence) => {
    const items = clonedMemberships
      .filter((membership) => membership.sequenceId === sequence.id)
      .sort((a, b) => a.position - b.position);

    items.forEach((membership, index) => {
      membership.position = index;
    });
  });

  const nextSequences = sequences.map((sequence) => {
    const count = clonedMemberships.filter((membership) => membership.sequenceId === sequence.id).length;
    if (count === 0) {
      return sequence.currentPosition === 0
        ? sequence
        : { ...sequence, currentPosition: 0, updatedAt: new Date() };
    }

    const maxPosition = count - 1;
    const clampedPosition = Math.min(sequence.currentPosition, maxPosition);
    return clampedPosition === sequence.currentPosition
      ? sequence
      : { ...sequence, currentPosition: clampedPosition, updatedAt: new Date() };
  });

  return {
    sequences: nextSequences,
    memberships: clonedMemberships,
  };
};


export const XP_FIELDS = ['xp_fire', 'xp_water', 'xp_air', 'xp_earth'] as const;
/** XP per element is the sum of the executed events (item 12, Matheus 01/12/2026): every XP has its origin. */
export function xpFromLedger(core: Record<string, unknown>, user: User): User {
  const totals = xpByElement(collectLedger({ core }));
  const next = { xp_fire: totals.fogo, xp_water: totals.agua, xp_air: totals.ar, xp_earth: totals.terra };
  return XP_FIELDS.every(key => Math.abs((user[key] ?? 0) - next[key]) < 1e-9) ? user : { ...user, ...next };
}

/** The character's streak and points from the records (item 13); the same object when nothing changed. */
export function progressOf(user: User, state: Parameters<typeof userProgress>[0]): User {
  const derived = userProgress(state);
  return user.totalScore === derived.totalScore && user.streak === derived.streak && user.longestStreak === derived.longestStreak ? user : { ...user, ...derived };
}
