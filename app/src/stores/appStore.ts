import { completionDateKey, completionDay } from '@/lib/cycles/completion-day';
import { elapsedTimerSeconds } from '@/lib/timer/clock';
import { createInitialUser, createInitialOnboarding } from '@/lib/initial-character';
import { mutateProfileReminders, type ProfileReminders, type ReminderMutation } from '@/lib/reminders/profile-reminders';
import { recurrenceMatchesDate, defaultRecurrenceConfig, operationalDateKey } from '@/lib/temporal/recurrence';
import { achievementPlan, achievementXpKeys, type AchievementKind } from '@/lib/achievement-completion';
import { withTaskXpUpdate } from '@/lib/task-rewards';
import { planCycleXpRecovery, recoverCycleReceipts, type CycleXpRecoveryPlan } from '@/lib/cycles/xp-recovery';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { dailyDateKey, validateDailyTracking } from '@/lib/cycles/daily-tracking';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import { calculateHabitStreak, findHabitScheduleRoot } from '@/lib/temporal/habit-streak';
import { carryStepCompletions, deriveActions } from '@/lib/domain/derive-actions';
import { refreshGoalCopies } from '@/lib/domain/goal-copies';
import { daysToClose, dueOnDate } from '@/lib/domain/day-close';
import { collectLedger, xpByElement, fireSparkOf, goalResonanceBasis, roundXp, RESONANCE, EXECUTION_SOURCES } from '@/lib/domain/ledger';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
// ============================================
// CONSELHO ELEMENTAL - STORE ZUSTAND
// ============================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildNativeCompletion, type NativeActionCompletion } from '@/lib/core/native-action-completion';
import type {
  Area,
  Task,
  Habit,
  CycleSequence,
  Commitment,
  SequenceMembership,
  Project,
  Quest,
  Draft,
  User,
  ElementScore,
  AreaScore,
  TimerState,
  ElementId,
  OnboardingState,
  HabitCompletion,
  HabitDailyTracking,
  Action,
  ExecutionLog,
  TaskItem,
  SemanticType,
  Mission,
} from '@/types';
import { AREAS, AVATARS, DEFAULT_SCORES, EFFORT_MULTIPLIERS, ELEMENTS, calculateTaskScore, getAreaById } from '@/constants';
import { moveNodeUp, moveNodeDown, calculateNextSortOrder } from '@/lib/tree-helpers';
import { LevelingCalculatorService } from '@/services/leveling-calculator';

// ============================================
// ESTADO INICIAL
// ============================================

const initialUser = createInitialUser();


const initialOnboarding = createInitialOnboarding();

const initialTimer: TimerState = {
  entityId: null,
  entityType: null,
  isRunning: false,
  elapsedSeconds: 0,
  startedAt: null,
};

const getDefaultAreaIdForElement = (elementId: ElementId): string => {
  const areaForElement = AREAS.find((area) => area.elementId === elementId);
  return areaForElement?.id || AREAS[0].id;
};

const toValidDate = (value: Date | string | number | null | undefined): Date | null => {
  if (value == null) return null;

  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toDayStamp = (date: Date | string | number | null | undefined): number | null => {
  const parsed = toValidDate(date);
  if (!parsed) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
};

const isSameDay = (
  left: Date | string | number | null | undefined,
  right: Date | string | number | null | undefined
): boolean => {
  const leftStamp = toDayStamp(left);
  const rightStamp = toDayStamp(right);
  if (leftStamp == null || rightStamp == null) return false;
  return leftStamp === rightStamp;
};

const isHabitCompletedOnDate = (
  habit: Habit,
  date: Date | string | number | null | undefined
): boolean => {
  const targetDay = toDayStamp(date);
  if (targetDay == null) return false;

  return habit.completions.some((completion) => toDayStamp(completionDay(completion)) === targetDay);
};

const sanitizeNonNegativeNumber = (value: unknown): number | null => {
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

const getHabitPlannedPoints = (habit: Habit): number => {
  const livePlannedPoints = sanitizeNonNegativeNumber(habit.plannedPoints);
  if (livePlannedPoints != null) return livePlannedPoints;

  const backupPlannedPoints = sanitizeNonNegativeNumber(habit.semanticValueBackup?.plannedPoints);
  if (backupPlannedPoints != null) return backupPlannedPoints;

  return 0;
};

const getHabitPlannedMinutes = (habit: Habit): number => {
  const livePlannedMinutes = sanitizeNonNegativeNumber(habit.plannedTimeMinutes);
  if (livePlannedMinutes != null) return livePlannedMinutes;

  const backupPlannedMinutes = sanitizeNonNegativeNumber(habit.semanticValueBackup?.plannedTimeMinutes);
  if (backupPlannedMinutes != null) return backupPlannedMinutes;

  return 0;
};

const syncHabitSemanticBackups = (habit: Habit): Habit => {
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

const getHabitBasePoints = (habit: Habit): number => {
  const semanticType = habit.semanticType ?? 'VALUABLE';
  if (semanticType !== 'valuable' && semanticType !== 'VALUABLE') return 0;

  if (habit.childHabits.length > 0) {
    // Aggregators never contribute direct base points.
    return 0;
  }

  const points = getHabitPlannedPoints(habit);
  return points;
};

const calculateHabitPlannedScore = (habit: Habit): number => {
  const basePoints = getHabitBasePoints(habit);
  if (basePoints <= 0) return 0;

  const plannedMinutes = getHabitPlannedMinutes(habit);
  return Math.max(0, Math.round(calculateTaskScore(basePoints, 1, plannedMinutes, true)));
};

const calculateHabitExecutedScore = (habit: Habit, timeSpentMinutes: number): number => {
  const basePoints = getHabitBasePoints(habit);
  if (basePoints <= 0) return 0;

  const minutes = sanitizeNonNegativeNumber(timeSpentMinutes) ?? 0;
  return Math.max(0, Math.round(calculateTaskScore(basePoints, 1, minutes, true)));
};

const calculateCompletedDescendantsScoreForDate = (
  habits: Habit[],
  completionDate: Date | string | number
): number => {
  return habits.reduce((sum, habit) => {
    const ownScore = isHabitCompletedOnDate(habit, completionDate) ? getHabitBasePoints(habit) : 0;
    const descendantsScore = calculateCompletedDescendantsScoreForDate(habit.childHabits, completionDate);
    return sum + ownScore + descendantsScore;
  }, 0);
};

const calculateRootHabitScoreForDate = (
  habit: Habit,
  completionDate: Date | string | number
): number => {
  const ownBaseScore = isHabitCompletedOnDate(habit, completionDate) 
    ? getHabitBasePoints(habit) 
    : 0;
  const descendantsScore = calculateCompletedDescendantsScoreForDate(habit.childHabits, completionDate);
  const total = ownBaseScore + descendantsScore;
  return total;
};

const collectHabitScoresAndCompletionDays = (habits: Habit[]) => {
  let totalHabitScore = 0;
  const completionDays = new Set<number>();

  const walk = (habit: Habit, isRoot: boolean) => {
    habit.completions.forEach((completion) => {
      if (isRoot) {
        const completionScore = sanitizeNonNegativeNumber(completion.executedScore)
          ?? sanitizeNonNegativeNumber(completion.scoreEarned);

        totalHabitScore += completionScore != null
          ? completionScore
          : calculateRootHabitScoreForDate(habit, completionDay(completion));
      }

      const completionStamp = toDayStamp(completionDay(completion));
      if (completionStamp != null) {
        completionDays.add(completionStamp);
      }
    });

    if (habit.childHabits.length > 0) {
      habit.childHabits.forEach((child) => walk(child, false));
    }
  };

  habits.forEach((habit) => walk(habit, true));

  return { totalHabitScore, completionDays };
};

const calculateStreakFromCompletionDays = (completionDays: Set<number>) => {
  if (completionDays.size === 0) {
    return { streak: 0, longestStreak: 0 };
  }

  const orderedDays = Array.from(completionDays).sort((a, b) => a - b);
  const oneDayMs = 24 * 60 * 60 * 1000;

  let longestStreak = 1;
  let currentRun = 1;
  for (let index = 1; index < orderedDays.length; index += 1) {
    if (orderedDays[index] - orderedDays[index - 1] === oneDayMs) {
      currentRun += 1;
    } else {
      currentRun = 1;
    }
    longestStreak = Math.max(longestStreak, currentRun);
  }

  const today = new Date();
  const todayStamp = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  let streak = 0;

  if (completionDays.has(todayStamp)) {
    streak = 1;
    let cursor = todayStamp - oneDayMs;
    while (completionDays.has(cursor)) {
      streak += 1;
      cursor -= oneDayMs;
    }
  }

  return { streak, longestStreak };
};

const calculateUserProgressFromState = (state: Pick<AppState, 'tasks' | 'habits' | 'projects' | 'quests'>) => {
  const taskScore = state.tasks.reduce((sum, task) => { if (!task.isCompleted) return sum; if (task.sourceModule === 'modulo_treino') return sum + (task.completedScore ?? 0); return sum + Math.round((task.baseValue || 1) * EFFORT_MULTIPLIERS[task.effortLevel || 1]); }, 0);
  const { totalHabitScore, completionDays } = collectHabitScoresAndCompletionDays(state.habits);
  state.tasks.forEach((task) => { if (task.isCompleted) { const day = toDayStamp(task.updatedAt); if (day != null) completionDays.add(day); } });
  const projectScore = state.projects.reduce((sum, project) => sum + (project.isCompleted ? project.completionBonus?.amount ?? project.xpBonus ?? 0 : 0), 0);
  const questScore = state.quests.reduce((sum, quest) => sum + (quest.isCompleted ? quest.completionBonus?.amount ?? quest.xpBonus ?? 0 : 0), 0);
  const { streak, longestStreak } = calculateStreakFromCompletionDays(completionDays);
  return { totalScore: taskScore + totalHabitScore + projectScore + questScore, streak, longestStreak };
};

const getScheduledStreak = (
  state: { habits: Habit[]; sequenceMemberships: SequenceMembership[] },
  habit: Habit,
  completions: HabitCompletion[],
) => {
  const root = findHabitScheduleRoot(state.habits, habit.id) ?? habit;
  const rotates = state.sequenceMemberships.some((member) => member.habitId === root.id);
  return calculateHabitStreak(completions, root, rotates);
};

const habitHasStartedByDate = (habit: Habit, date: Date | string | number): boolean => {
  const targetDay = toDayStamp(date);
  const startDay = toDayStamp(habit.startDate ?? habit.createdAt);
  if (targetDay == null || startDay == null) return false;
  return targetDay >= startDay;
};

const sequenceMatchesDate = (sequence: CycleSequence, date: Date | string | number): boolean =>
  recurrenceMatchesDate(sequence, date);

const findHabitByIdDeep = (habits: Habit[], habitId: string): Habit | null => {
  for (const habit of habits) {
    if (habit.id === habitId) return habit;
    if (habit.childHabits.length > 0) {
      const found = findHabitByIdDeep(habit.childHabits, habitId);
      if (found) return found;
    }
  }
  return null;
};

const updateHabitByIdDeep = (habits: Habit[], habitId: string, updater: (habit: Habit) => Habit): Habit[] => {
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

const collectHabitIdsDeep = (habit: Habit): string[] => {
  return [habit.id, ...habit.childHabits.flatMap((child) => collectHabitIdsDeep(child))];
};

const syncWorkoutSequenceOrder = (sequences: CycleSequence[], memberships: SequenceMembership[], habits: Habit[]): CycleSequence[] =>
  sequences.map((sequence) => sequence.memberRestriction === 'WORKOUT'
    ? { ...sequence, templateIds: memberships.filter((member) => member.sequenceId === sequence.id)
      .sort((a, b) => a.position - b.position).map((member) => findHabitByIdDeep(habits, member.habitId)?.sourceRefId)
      .filter((id): id is string => Boolean(id)) } : sequence);

const normalizeSequenceState = (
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

// ============================================
// INTERFACE DA STORE
// ============================================

interface AppState {
  executionLogs: ExecutionLog[];
  completeNativeAction: (input: NativeActionCompletion) => ExecutionLog;
  // ========== CONTAS ==========
  accounts: AccountProfile[];
  currentAccountId: string | null;
  accountDataById: Record<string, AccountScopedData>;
  createAccount: (name: string, importCurrentData?: boolean) => AccountProfile;
  switchAccount: (accountId: string) => void;

  // ========== USUÁRIO ==========
  user: User;
  updateUser: (updates: Partial<User>) => void;
  mutateOccurrenceReminder: (accountId: string | null, userId: string, revision: number, mutation: ReminderMutation) => ProfileReminders;
  recoverCycleXp: (accountId: string | null, signature: string) => { plan: CycleXpRecoveryPlan; backupKey: string | null };
  getLevelProgress: () => ReturnType<typeof LevelingCalculatorService.calculateAvatar>;
  getElementLevelProgress: (elementId: ElementId) => ReturnType<typeof LevelingCalculatorService.calculate>;
  getMasteryProgress: () => { avatar: ReturnType<typeof LevelingCalculatorService.calculateAvatar>; terra: ReturnType<typeof LevelingCalculatorService.calculate>; fogo: ReturnType<typeof LevelingCalculatorService.calculate>; agua: ReturnType<typeof LevelingCalculatorService.calculate>; ar: ReturnType<typeof LevelingCalculatorService.calculate> };
  addScore: (amount: number) => void;
  recomputeUserProgress: () => void;
  /** Rebuilds what is derived: `actions`, the copies inside goals (item 11d) and XP from the ledger (item 12). */
  refreshDerived: () => void;
  /** Closes the past days not yet closed, freezing what was due on each (Harmonia and milestones). */
  closePastDays: (now?: Date) => number;
  
  // ========== ONBOARDING ==========
  onboarding: OnboardingState;
  setOnboardingStep: (step: number) => void;
  selectArea: (areaId: string) => void;
  deselectArea: (areaId: string) => void;
  setAvatar: (avatar: string) => void;
  completeOnboarding: () => void;

  // ========== AREAS CUSTOMIZADAS ==========
  customAreas: Area[];
  addCustomArea: (name: string, elementId: ElementId) => Area;
  customSubareas: Record<string, Area[]>;
  linkedSubareasByAreaId: Record<string, string[]>;
  addCustomSubarea: (parentAreaId: string, name: string, elementId: ElementId, color: string) => Area;
  linkSubarea: (parentAreaId: string, subareaId: string) => void;
  unlinkSubarea: (parentAreaId: string, subareaId: string) => void;
  removeCustomSubarea: (parentAreaId: string, subareaId: string) => void;
  
  // ========== TAREFAS (RITUAIS) ==========
  actions: Action[];
  tasks: Task[];
  addTask: (task: Partial<Task>) => Task;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  completeTask: (taskId: string, actualTimeMinutes?: number) => number;
  uncompleteTask: (taskId: string) => void;
  toggleTaskExpansion: (taskId: string) => void;
  moveTaskUp: (taskId: string) => void;
  moveTaskDown: (taskId: string) => void;
  reorderTasks: (orderedTaskIds: string[]) => void;
  duplicateTask: (taskId: string) => Task;
  createHabitFromTask: (taskId: string, effectiveStartDate?: Date) => Habit;
  
  // ========== ITENS DE TAREFA (FILHOS) ==========
  /** @deprecated View legado; novas subtarefas devem usar addAction com parentId e semanticType. */
  /** @deprecated Adapter para componentes antigos; use addAction passando parentId e semanticType. */
  addTaskItem: (taskId: string, item: Partial<TaskItem>, parentItemId?: string | null) => void;
  updateTaskItem: (taskId: string, itemId: string, updates: Partial<TaskItem>) => void;
  deleteTaskItem: (taskId: string, itemId: string) => void;
  completeTaskItem: (taskId: string, itemId: string) => void;
  uncompleteTaskItem: (taskId: string, itemId: string) => void;
  toggleTaskItemExpansion: (taskId: string, itemId: string) => void;
  moveTaskItemUp: (taskId: string, itemId: string) => void;
  moveTaskItemDown: (taskId: string, itemId: string) => void;
  calculateTaskAggregation: (taskId: string) => void;
  
  // ========== HÁBITOS (CICLOS) ==========
  habits: Habit[];
  addHabit: (habit: Partial<Habit>) => Habit;
  updateHabit: (habitId: string, updates: Partial<Habit>) => void;
  configureHabitDailyTracking: (habitId: string, config: HabitDailyTracking) => void;
  recordHabitQuantity: (habitId: string, date: Date) => string;
  removeHabitQuantity: (habitId: string, entryId: string) => void;
  deleteHabit: (habitId: string) => void;
  completeHabit: (
    habitId: string,
    timeSpentMinutes: number,
    completionDate?: Date,
    metadata?: { startedAtCycleSeconds?: number; endedAtCycleSeconds?: number }
  ) => number;
  uncompleteHabit: (habitId: string, completionDate: Date) => void;
  undoNativeHabitCompletion: (habitId: string, logId: string, receipt?: ExecutionLog) => void;
  removeEmptyNativeExecution: (receipt: ExecutionLog) => void;
  duplicateHabit: (habitId: string) => Habit;
  moveHabitUp: (habitId: string) => void;
  moveHabitDown: (habitId: string) => void;
  reorderHabits: (orderedHabitIds: string[]) => void;
  addHabitChild: (parentHabitId: string, habit: Partial<Habit>) => void;
  updateHabitChild: (habitId: string, updates: Partial<Habit>) => void;
  deleteHabitChild: (habitId: string) => void;
  completeHabitChild: (
    habitId: string,
    timeSpentMinutes: number,
    completionDate?: Date,
    metadata?: { startedAtCycleSeconds?: number; endedAtCycleSeconds?: number }
  ) => number;
  uncompleteHabitChild: (habitId: string, completionDate: Date) => void;
  toggleHabitChildExpansion: (habitId: string) => void;
  moveHabitChildUp: (habitId: string) => void;
  moveHabitChildDown: (habitId: string) => void;
  reorderHabitChildren: (parentHabitId: string, orderedChildHabitIds: string[]) => void;
  promoteHabitChildLevel: (habitId: string) => void;
  calculateHabitAggregation: (habitId: string) => void;
  getHabitsForDate: (date: Date) => Habit[];

  // ========== SEQUENCIAS DE CICLOS ==========
  cycleSequences: CycleSequence[];
  sequenceMemberships: SequenceMembership[];
  commitments: Commitment[];
  addCommitment: (input: { title: string; date: Date; recurrence?: Commitment['recurrence']; untilDate?: string; description?: string }) => Commitment;
  updateCommitment: (commitmentId: string, updates: Partial<Omit<Commitment, 'id' | 'createdAt'>>) => void;
  deleteCommitment: (commitmentId: string) => void;
  createCycleSequence: (input: {
    name: string;
    memberRestriction?: 'ANY' | 'WORKOUT';
    startDate?: Date;
    recurrenceType?: CycleSequence['recurrenceType'];
    recurrenceConfig?: CycleSequence['recurrenceConfig'];
  }) => CycleSequence;
  createRotationWithMembers: (input: { name: string; description?: string; sourceRefId: string; daysOfWeek: number[]; replaceMembers?: boolean }, members: Partial<Habit>[]) => CycleSequence;
  updateCycleSequence: (sequenceId: string, updates: Partial<Omit<CycleSequence, 'id' | 'createdAt'>>) => void;
  deleteCycleSequence: (sequenceId: string) => void;
  reorderCycleSequences: (orderedSequenceIds: string[]) => void;
  toggleCycleSequenceActive: (sequenceId: string) => void;
  moveHabitInSequence: (sequenceId: string, habitId: string, direction: 'up' | 'down') => void;
  reorderHabitsInSequence: (sequenceId: string, orderedHabitIds: string[]) => void;
  resetCycleSequenceToStart: (sequenceId: string) => void;
  skipCycleSequence: (sequenceId: string, date: Date) => void;
  addHabitToSequence: (sequenceId: string, habitId: string) => void;
  removeHabitFromSequence: (sequenceId: string, habitId: string) => void;
  
  // ========== PROJETOS (GRANDES OBRAS) ==========
  projects: Project[];
  addProject: (project: Partial<Project>) => Project;
  setAchievementCompleted: (kind: AchievementKind, id: string, completed: boolean, accountId: string | null, signature: string) => { changed: boolean; amount: number };
  updateProject: (projectId: string, updates: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  addMissionToProject: (projectId: string, mission: Partial<Mission>) => void;
  updateProjectProgress: (projectId: string) => void;
  
  // ========== MISSÕES ==========
  addTaskToMission: (projectId: string, missionId: string, task: Partial<Task>) => void;
  addHabitToMission: (projectId: string, missionId: string, habit: Partial<Habit>) => void;
  
  // ========== QUESTS (JORNADAS) ==========
  quests: Quest[];
  addQuest: (quest: Partial<Quest>) => Quest;
  updateQuest: (questId: string, updates: Partial<Quest>) => void;
  deleteQuest: (questId: string) => void;
  addTaskToQuest: (questId: string, task: Partial<Task>) => void;
  addHabitToQuest: (questId: string, habit: Partial<Habit>) => void;
  updateQuestProgress: (questId: string) => void;
  
  // ========== RAScUNHOS (FORJA) ==========
  drafts: Draft[];
  addDraft: (title: string, notes?: string) => Draft;
  updateDraft: (draftId: string, updates: Partial<Draft>) => void;
  deleteDraft: (draftId: string) => void;
  convertDraft: (draftId: string, type: 'ACTION' | 'HABIT' | 'QUEST' | 'PROJECT') => string | null;
  
  // ========== TIMER ==========
  timer: TimerState;
  startTimer: (entityId: string, entityType: 'TASK' | 'HABIT', activityDate?: Date) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => number; // retorna segundos decorridos
  tickTimer: () => void;
  
  // ========== PONTUAÇÕES ==========
  getElementScores: () => ElementScore[];
  getAreaScores: () => AreaScore[];
  getTotalScore: () => number;
  
  // ========== ESTATÍSTICAS ==========
  getCompletedTasksToday: () => number;
  getCompletedTasksThisWeek: () => number;
  getCompletedHabitsToday: () => number;
  getStreak: () => number;
  updateStreak: () => void;
  
  // ========== CRIAÇÃO RÁPIDA ==========
  quickCreate: (title: string, type: 'ACTION' | 'HABIT' | 'DRAFT') => string;
}

interface AccountProfile {
  id: string;
  name: string;
  avatar: string;
  createdAt: Date;
  lastLoginAt: Date;
}

interface AccountScopedData {
  executionLogs: ExecutionLog[];
  user: User;
  onboarding: OnboardingState;
  customAreas: Area[];
  customSubareas: Record<string, Area[]>;
  linkedSubareasByAreaId: Record<string, string[]>;
  actions: Action[];
  tasks: Task[];
  habits: Habit[];
  cycleSequences: CycleSequence[];
  sequenceMemberships: SequenceMembership[];
  commitments: Commitment[];
  projects: Project[];
  quests: Quest[];
  drafts: Draft[];
}

const createEmptyAccountData = (profile: AccountProfile): AccountScopedData => ({
  executionLogs: [],
  user: {
    ...initialUser,
    id: crypto.randomUUID(),
    name: profile.name,
    avatar: profile.avatar,
    joinedAt: profile.createdAt,
  },
  onboarding: {
    ...initialOnboarding,
    avatar: profile.avatar,
  },
  customAreas: [],
  customSubareas: {},
  linkedSubareasByAreaId: {},
  actions: [],
  tasks: [],
  habits: [],
  cycleSequences: [],
  sequenceMemberships: [],
  commitments: [],
  projects: [],
  quests: [],
  drafts: [],
});

/** True when the device holds progress that belongs to no profile yet (the top-level lists). */
const hasProgressWithoutProfile = (state: AppState): boolean =>
  [state.actions, state.tasks, state.habits, state.projects, state.quests, state.drafts, state.executionLogs, state.cycleSequences, state.commitments]
    .some((list) => Array.isArray(list) && list.length > 0)
  || state.customAreas.length > 0
  || (state.user.totalScore ?? 0) > 0;

const captureAccountData = (state: AppState, profile: AccountProfile): AccountScopedData => ({
  executionLogs: state.executionLogs,
  user: {
    ...state.user,
    // Saving the active account must retain its character identity. Only an
    // explicit import into a new profile creates a new character ID.
    id: profile.id === state.currentAccountId ? state.user.id : crypto.randomUUID(),
    name: profile.name,
    avatar: profile.avatar,
  },
  onboarding: {
    ...state.onboarding,
    avatar: profile.avatar,
  },
  customAreas: state.customAreas,
  customSubareas: state.customSubareas,
  linkedSubareasByAreaId: state.linkedSubareasByAreaId,
  actions: state.actions,
  tasks: state.tasks,
  habits: state.habits,
  cycleSequences: state.cycleSequences,
  sequenceMemberships: state.sequenceMemberships,
  commitments: state.commitments,
  projects: state.projects,
  quests: state.quests,
  drafts: state.drafts,
});

// ============================================
// STORE
// ============================================

/** The active profile's legacy workout data (its `gamificationLedger`), provided by the workout store. */
let workoutLedger: () => Record<string, unknown> | null = () => null;
export function provideWorkoutLedger(read: () => Record<string, unknown> | null): void { workoutLedger = read; }
const XP_FIELDS = ['xp_fire', 'xp_water', 'xp_air', 'xp_earth'] as const;
/** XP per element is the sum of the executed events (item 12, Matheus 01/12/2026): every XP has its origin. */
function xpFromLedger(core: Record<string, unknown>, user: User): User {
  const totals = xpByElement(collectLedger({ core, workout: workoutLedger() }));
  const next = { xp_fire: totals.fogo, xp_water: totals.agua, xp_air: totals.ar, xp_earth: totals.terra };
  return XP_FIELDS.every(key => Math.abs((user[key] ?? 0) - next[key]) < 1e-9) ? user : { ...user, ...next };
}

export const useAppStore = create<AppState>()(
  persist(
    (rawSet, get) => {
      /**
       * `actions` is derived from `tasks`/`habits` (item 11d, src/lib/domain/derive-actions.ts):
       * every update that touches any of the three rebuilds it, so it can no longer go stale.
       */
      const set = ((partial: unknown, replace?: boolean) => rawSet((state: AppState) => {
        const next = (typeof partial === 'function' ? (partial as (current: AppState) => Partial<AppState>)(state) : partial) as Partial<AppState>;
        if (!next || !('tasks' in next || 'habits' in next || 'actions' in next || 'quests' in next || 'projects' in next || 'executionLogs' in next || 'user' in next)) return next;
        // Dates stamped only on the old copy (steps completed before 11d) move into the steps first.
        const listed = next.tasks ?? state.tasks, tasks = carryStepCompletions(listed, next.actions ?? state.actions);
        const habits = next.habits ?? state.habits, quests = next.quests ?? state.quests, projects = next.projects ?? state.projects;
        // Copies inside journeys, grandes obras and missions follow their originals (item 11d-2).
        const goals = refreshGoalCopies(tasks, habits, quests, projects);
        // XP per element follows the ledger of what was executed (item 12).
        const user = next.user ?? state.user;
        const derivedUser = xpFromLedger({ ...state, ...next, tasks, habits, quests: goals.quests, projects: goals.projects } as unknown as Record<string, unknown>, user);
        return { ...next, ...(tasks !== listed ? { tasks } : {}), actions: deriveActions(tasks, habits),
          ...(goals.quests !== quests ? { quests: goals.quests } : {}), ...(goals.projects !== projects ? { projects: goals.projects } : {}),
          ...(derivedUser !== user || 'user' in next ? { user: derivedUser } : {}) };
      }, replace as false)) as typeof rawSet;
      return ({
      // ========== CONTAS ==========
      accounts: [],
      currentAccountId: null,
      accountDataById: {},

      createAccount: (name, importCurrentData = true) => {
        const trimmedName = name.trim();
        if (!trimmedName) {
          throw new Error('Nome da conta e obrigatorio');
        }

        const profile: AccountProfile = {
          id: crypto.randomUUID(),
          name: trimmedName,
          avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)] || AVATARS[0],
          createdAt: new Date(),
          lastLoginAt: new Date(),
        };

        set((state) => {
          const accountDataById = { ...state.accountDataById };
          let accounts = state.accounts;
          const currentProfile = state.accounts.find((account) => account.id === state.currentAccountId);
          if (currentProfile) {
            accountDataById[currentProfile.id] = captureAccountData(state, currentProfile);
          } else if (!importCurrentData && hasProgressWithoutProfile(state)) {
            // A device that has progress but no profile keeps it only in the top-level lists. An empty new
            // profile overwrites those lists, so the earlier progress would be dropped and the next sync
            // would send an empty journey to the account (incident of 23/11/2026). Keep it as a profile of
            // its own instead, reachable from the profile menu.
            const kept: AccountProfile = {
              id: crypto.randomUUID(),
              name: state.user.name?.trim() || 'Perfil anterior',
              avatar: AVATARS[0],
              createdAt: new Date(),
              lastLoginAt: new Date(),
            };
            accountDataById[kept.id] = captureAccountData(state, kept);
            accounts = [...accounts, kept];
          }
          const accountData = importCurrentData
            ? captureAccountData(state, profile)
            : createEmptyAccountData(profile);

          return {
            accounts: [...accounts, profile],
            currentAccountId: profile.id,
            accountDataById: {
              ...accountDataById,
              [profile.id]: accountData,
            },
            ...accountData,
            timer: initialTimer,
          };
        });

        return profile;
      },

      switchAccount: (accountId) => {
        set((state) => {
          const targetProfile = state.accounts.find((account) => account.id === accountId);
          if (!targetProfile) {
            return state;
          }

          const accountDataById = { ...state.accountDataById };
          if (state.currentAccountId) {
            const currentProfile = state.accounts.find((account) => account.id === state.currentAccountId);
            if (currentProfile) {
              accountDataById[state.currentAccountId] = captureAccountData(state, currentProfile);
            }
          }

          const nextAccountData = accountDataById[accountId] || createEmptyAccountData(targetProfile);

          return {
            accounts: state.accounts.map((account) =>
              account.id === accountId
                ? { ...account, lastLoginAt: new Date() }
                : account
            ),
            currentAccountId: accountId,
            accountDataById: {
              ...accountDataById,
              [accountId]: nextAccountData,
            },
            ...nextAccountData,
            executionLogs: nextAccountData.executionLogs ?? [],
            timer: initialTimer,
          };
        });
      },

      // ========== USUÁRIO ==========
      executionLogs: [],
      completeNativeAction: (input) => {
        const state = get();
        const previous = state.executionLogs.find((log) => log.sourceModule === 'modulo_treino' && log.sourceRefId === input.sessionId);
        if (previous) {
          if (input.habitId && previous.subjectId !== input.habitId) throw new Error('Esta sessão já foi registrada em outra ocorrência.');
          return previous;
        }
        if (input.habitId) {
          const habit = state.habits.find((item) => item.id === input.habitId && item.sourceModule === 'modulo_treino');
          const timestamp = new Date(input.completedAt);
          if (!habit || isHabitCompletedOnDate(habit, timestamp)) throw new Error('Ciclo inexistente ou já concluído neste dia.');
          const result = buildNativeCompletion({ ...input, coreEntityId: undefined }, state.user.pranaLevel ?? 100);
          const log: ExecutionLog = { ...result.log, subjectId: habit.id, subjectType: 'HABIT', fireSpark: fireSparkOf(result.log.executedValue) };
          const completion: HabitCompletion = { id: log.id, habitId: habit.id, completionDate: timestamp, dateKey: completionDateKey(timestamp),
            timeSpentMinutes: input.durationSeconds / 60, scoreEarned: log.executedValue, executedScore: log.executedValue,
            actualEffortLevel: input.effortLevel ?? 1, formulaVersion: log.ruleVersion };
          const completions = [...habit.completions, completion];
          const streakData = getScheduledStreak(state, habit, completions);
          const { streak } = streakData;
          const updated = { ...habit, completions, lastCompletedAt: streakData.lastCompletedAt,
            streak, longestStreak: Math.max(habit.longestStreak, streakData.longestStreak), updatedAt: timestamp, isInProgress: false, elapsedSeconds: 0 };
          const membership = state.sequenceMemberships.find((item) => item.habitId === habit.id);
          const sequence = membership ? state.cycleSequences.find((item) => item.id === membership.sequenceId && item.isActive) : undefined;
          const members = sequence ? state.sequenceMemberships.filter((item) => item.sequenceId === sequence.id).sort((a, b) => a.position - b.position) : [];
          const position = sequence && members.length ? getSequencePositionForDate(sequence, members.length, timestamp) : -1;
          if (sequence) log.rotationBefore = { id: sequence.id, currentPosition: sequence.currentPosition, lastCompletedDate: sequence.lastCompletedDate, cursorDate: sequence.cursorDate };
          // Um único ledger e uma única recompensa; nenhuma Action avulsa ou subtarefa extra.
          set((current) => ({ habits: current.habits.map((item) => item.id === habit.id ? updated : item),
            actions: current.actions.map((item) => item.id === habit.id ? { ...item, completions: updated.completions, lastCompletedAt: updated.lastCompletedAt, streak, longestStreak: updated.longestStreak, updatedAt: timestamp } : item),
            executionLogs: [...current.executionLogs, log],
            cycleSequences: current.cycleSequences.map((item) => sequence && item.id === sequence.id && membership?.position === position && (!item.lastCompletedDate || !isSameDay(item.lastCompletedDate, timestamp)) ? { ...item, currentPosition: position, lastCompletedDate: timestamp, updatedAt: timestamp } : item),
            user: { ...current.user, totalScore: current.user.totalScore + log.executedValue,
              xp_earth: current.user.xp_earth + log.executedValue, pranaLevel: result.pranaAfter } }));
          return log;
        }
        const existing = input.coreEntityId ? state.actions.find((action) => action.id === input.coreEntityId) : undefined;
        if (input.coreEntityId && !existing) throw new Error('A ocorrência vinculada não foi encontrada.');
        const built = buildNativeCompletion(input, state.user.pranaLevel ?? 100, existing);
        const { action, pranaAfter } = built;
        const log: ExecutionLog = { ...built.log, fireSpark: fireSparkOf(built.log.executedValue) };
        // Um despacho para Action, projeção, ledger e energia. Repetições retornam o mesmo log.
        set((current) => ({
          actions: [...current.actions.filter((item) => item.id !== action.id), action],
          tasks: [action, ...current.tasks.filter((item) => item.id !== action.id)],
          executionLogs: [...current.executionLogs, log],
          user: { ...current.user, totalScore: current.user.totalScore + log.executedValue,
            xp_earth: current.user.xp_earth + log.executedValue, pranaLevel: pranaAfter },
        }));
        return log;
      },
      undoNativeHabitCompletion: (habitId, logId, receipt) => {
        const state = get();
        const candidate = state.executionLogs.find((item) => item.id === logId) ?? receipt;
        const log = candidate?.id === logId && candidate.subjectId === habitId && candidate.subjectType === 'HABIT' && candidate.sourceModule === 'modulo_treino' ? candidate : undefined;
        const habit = state.habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_treino');
        if (!log || !habit || !habit.completions.some((item) => item.id === log.id)) throw new Error('O registro de pontuação não está disponível para desfazer com segurança.');
        const completions = habit.completions.filter((item) => item.id !== log.id);
        const { streak, longestStreak, lastCompletedAt } = getScheduledStreak(state, habit, completions);
        const updated = { ...habit, completions, streak, longestStreak, lastCompletedAt, updatedAt: new Date() };
        const membership = state.sequenceMemberships.find((item) => item.habitId === habitId);
        set((current) => ({
          habits: current.habits.map((item) => item.id === habitId ? updated : item),
          actions: current.actions.map((item) => item.id === habitId ? { ...item, completions, streak, longestStreak, lastCompletedAt: updated.lastCompletedAt, updatedAt: new Date() } : item),
          executionLogs: current.executionLogs.filter((item) => item.id !== log.id),
          cycleSequences: current.cycleSequences.map((sequence) => {
            if (sequence.id !== membership?.sequenceId || !sequence.lastCompletedDate || !isSameDay(sequence.lastCompletedDate, new Date(log.timestamp))) return sequence;
            const before = log.rotationBefore;
            return { ...sequence, currentPosition: before?.currentPosition ?? sequence.currentPosition,
              lastCompletedDate: before?.lastCompletedDate ?? null, cursorDate: before?.cursorDate, updatedAt: new Date() };
          }),
          user: { ...current.user, totalScore: Math.max(0, current.user.totalScore-log.executedValue),
            xp_earth: Math.max(0, current.user.xp_earth-log.executedValue),
            pranaLevel: Math.max(0, Math.min(100, (current.user.pranaLevel ?? 100)-(log.pranaDeltaApplied ?? 0))) },
        }));
      },
      removeEmptyNativeExecution: (receipt) => {
        const state = get();
        const log = state.executionLogs.find((item) => item.id === receipt.id) ?? receipt;
        if (log.sourceModule !== 'modulo_treino' || log.executedValue !== 0 || log.baseValue !== 0 || !Number.isFinite(log.actualTimeMinutes) || !Number.isFinite(log.pranaDeltaApplied) || log.actualTimeMinutes < 0 || log.actualTimeMinutes >= 1) throw new Error('Este registro não é uma sessão vazia curta.');
        if (log.subjectType === 'HABIT') { get().undoNativeHabitCompletion(log.subjectId, log.id, log); return; }
        if (log.subjectType !== 'ACTION' || !state.tasks.some((task) => task.id === log.subjectId && task.sourceModule === 'modulo_treino' && task.sourceRefId === log.sourceRefId && task.isCompleted && task.completedScore === 0)) throw new Error('O registro Core não está disponível para remover com segurança.');
        set((current) => ({
          tasks: current.tasks.filter((item) => item.id !== log.subjectId),
          actions: current.actions.filter((item) => item.id !== log.subjectId),
          executionLogs: current.executionLogs.filter((item) => item.id !== log.id),
          user: { ...current.user, pranaLevel: Math.max(0, Math.min(100, (current.user.pranaLevel ?? 100) - (log.pranaDeltaApplied ?? 0))) },
        }));
      },
      user: initialUser,
      
      mutateOccurrenceReminder: (accountId, userId, revision, mutation) => {
        let result!: ProfileReminders;
        set((state) => {
          if (state.currentAccountId !== accountId || state.user.id !== userId) throw new Error('O perfil mudou. Abra o aviso novamente.');
          result = mutateProfileReminders(state, state.user.reminderState, revision, mutation);
          return result === state.user.reminderState ? state : { user: { ...state.user, reminderState: result } };
        });
        return result;
      },

      updateUser: (updates) => {
        set((state) => ({
          user: { ...state.user, ...updates },
        }));
      },
      
      recoverCycleXp: (accountId, signature) => {
        const state = get();
        if (state.currentAccountId !== accountId) throw new Error('A conta mudou. Confira a prévia novamente.');
        const plan = planCycleXpRecovery(state.habits);
        if (plan.signature !== signature) throw new Error('Os registros mudaram. Confira a prévia novamente.');
        if (!plan.entries.length) return { plan, backupKey: null };
        if (!Number.isFinite(plan.total) || plan.total > Number.MAX_SAFE_INTEGER) throw new Error('Total fora do limite seguro de precisão.');
        const backupKey = `conselho-cycle-xp-backup:${accountId ?? 'local'}:${crypto.randomUUID()}`;
        const snapshot = JSON.stringify({ schema: 1, purpose: 'cycle-xp-recovery', savedAt: new Date().toISOString(), accountId, user: state.user, habits: state.habits });
        // The explicit recovery is blocked if its pre-change backup cannot be stored and read back.
        window.localStorage.setItem(backupKey, snapshot);
        if (window.localStorage.getItem(backupKey) !== snapshot) throw new Error('Não foi possível verificar a cópia anterior.');
        const habits = recoverCycleReceipts(state.habits, plan);
        set({ habits, user: applyCycleXpDelta(state.user, state.habits, habits) });
        return { plan, backupKey };
      },

      getLevelProgress: () => LevelingCalculatorService.calculateAvatar(get().user),
      getElementLevelProgress: (elementId) => {
        const user = get().user;
        return LevelingCalculatorService.calculate(({ terra: user.xp_earth, fogo: user.xp_fire, agua: user.xp_water, ar: user.xp_air })[elementId]);
      },
      getMasteryProgress: () => {
        const user = get().user;
        return { avatar: LevelingCalculatorService.calculateAvatar(user), terra: LevelingCalculatorService.calculate(user.xp_earth), fogo: LevelingCalculatorService.calculate(user.xp_fire), agua: LevelingCalculatorService.calculate(user.xp_water), ar: LevelingCalculatorService.calculate(user.xp_air) };
      },

      addScore: (amount) => {
        set((state) => ({
          user: {
            ...state.user,
            totalScore: state.user.totalScore + amount,
          },
        }));
      },

      refreshDerived: () => set((state) => ({ actions: state.actions })),

      closePastDays: (now = new Date()) => {
        const state = get();
        const closes = state.user.dayCloses ?? [];
        const days = daysToClose(closes, now);
        if (!days.length) return 0;
        const closedAt = now.toISOString();
        const added = days.map(id => ({ id, due: dueOnDate(state, id), closedAt }));
        set((current) => {
          const known = new Set((current.user.dayCloses ?? []).map(close => close.id));
          const fresh = added.filter(close => !known.has(close.id));
          return fresh.length ? { user: { ...current.user, dayCloses: [...(current.user.dayCloses ?? []), ...fresh].sort((a, b) => a.id.localeCompare(b.id)) } } : {};
        });
        return added.length;
      },

      recomputeUserProgress: () => {
        set((state) => {
          const metrics = calculateUserProgressFromState(state);
          return { user: { ...state.user, totalScore: metrics.totalScore, streak: metrics.streak, longestStreak: metrics.longestStreak } };
        });
      },
      
      // ========== ONBOARDING ==========
      onboarding: initialOnboarding,
      
      setOnboardingStep: (step) => {
        set((state) => ({
          onboarding: { ...state.onboarding, step },
        }));
      },
      
      selectArea: (areaId) => {
        set((state) => ({
          onboarding: {
            ...state.onboarding,
            selectedAreas: state.onboarding.selectedAreas.includes(areaId)
              ? state.onboarding.selectedAreas
              : [...state.onboarding.selectedAreas, areaId],
          },
        }));
      },
      
      deselectArea: (areaId) => {
        set((state) => ({
          onboarding: {
            ...state.onboarding,
            selectedAreas: state.onboarding.selectedAreas.filter((id) => id !== areaId),
          },
        }));
      },
      
      setAvatar: (avatar) => {
        set((state) => ({
          onboarding: { ...state.onboarding, avatar },
        }));
      },
      
      completeOnboarding: () => {
        set((state) => ({
          onboarding: { ...state.onboarding, isComplete: true },
          user: {
            ...state.user,
            avatar: state.onboarding.avatar,
          },
        }));
      },

      // ========== AREAS CUSTOMIZADAS ==========
      customAreas: [],
      customSubareas: {},
      linkedSubareasByAreaId: {},

      addCustomArea: (name, elementId) => {
        const trimmedName = name.trim();
        if (!trimmedName) {
          throw new Error('Nome da area e obrigatorio');
        }

        const customArea: Area = {
          id: crypto.randomUUID(),
          name: trimmedName,
          description: 'Area personalizada criada pelo usuario',
          elementId,
          color: ELEMENTS[elementId].color,
          parentId: null,
          subareas: [],
          isUserSelected: true,
          isCustom: true,
        };

        set((state) => ({
          customAreas: [customArea, ...state.customAreas],
          onboarding: {
            ...state.onboarding,
            selectedAreas: state.onboarding.selectedAreas.includes(customArea.id)
              ? state.onboarding.selectedAreas
              : [...state.onboarding.selectedAreas, customArea.id],
          },
        }));

        return customArea;
      },

      addCustomSubarea: (parentAreaId, name, elementId, color) => {
        const trimmedName = name.trim();
        if (!trimmedName) {
          throw new Error('Nome da subarea e obrigatorio');
        }

        const customSubarea: Area = {
          id: crypto.randomUUID(),
          name: trimmedName,
          description: 'Subarea personalizada criada pelo usuario',
          elementId,
          color,
          parentId: parentAreaId,
          subareas: [],
          isUserSelected: true,
          isCustom: true,
        };

        set((state) => ({
          customSubareas: {
            ...state.customSubareas,
            [parentAreaId]: [customSubarea, ...(state.customSubareas[parentAreaId] || [])],
          },
          linkedSubareasByAreaId: {
            ...state.linkedSubareasByAreaId,
            [parentAreaId]: [
              customSubarea.id,
              ...(state.linkedSubareasByAreaId[parentAreaId] || []),
            ],
          },
        }));

        return customSubarea;
      },

      linkSubarea: (parentAreaId, subareaId) => {
        const trimmedId = subareaId.trim();
        if (!trimmedId) return;

        set((state) => {
          const current = state.linkedSubareasByAreaId[parentAreaId] || [];
          if (current.includes(trimmedId)) return state;

          return {
            linkedSubareasByAreaId: {
              ...state.linkedSubareasByAreaId,
              [parentAreaId]: [...current, trimmedId],
            },
          };
        });
      },

      unlinkSubarea: (parentAreaId, subareaId) => {
        set((state) => ({
          linkedSubareasByAreaId: {
            ...state.linkedSubareasByAreaId,
            [parentAreaId]: (state.linkedSubareasByAreaId[parentAreaId] || []).filter((id) => id !== subareaId),
          },
        }));
      },

      removeCustomSubarea: (parentAreaId, subareaId) => {
        set((state) => ({
          customSubareas: {
            ...state.customSubareas,
            [parentAreaId]: (state.customSubareas[parentAreaId] || []).filter((subarea) => subarea.id !== subareaId),
          },
          linkedSubareasByAreaId: {
            ...state.linkedSubareasByAreaId,
            [parentAreaId]: (state.linkedSubareasByAreaId[parentAreaId] || []).filter((id) => id !== subareaId),
          },
        }));
      },
      
      // ========== TAREFAS ==========
      actions: [],
      tasks: [],
      
      addTask: (taskData) => {
        const dueDate = operationalDateKey(taskData.dueDate);
        const state = get();
        // Calcular o próximo displayOrder (maior existente + 1)
        const maxOrder = state.tasks.reduce((max, task) => Math.max(max, task.displayOrder || 0), 0);
        
        const newTask: Task = {
          id: crypto.randomUUID(),
          title: taskData.title || 'Novo Encargo',
          dueDate,
          description: taskData.description || '',
          lifecycleType: 'ACTION',
          type: 'TASK',
          semanticType: null,
          baseValue: taskData.baseValue ?? DEFAULT_SCORES.RITUAL.baseValue,
          effortLevel: taskData.effortLevel ?? DEFAULT_SCORES.RITUAL.effortLevel,
           plannedTimeMinutes: 'plannedTimeMinutes' in taskData ? (taskData.plannedTimeMinutes ?? null) : (DEFAULT_SCORES.RITUAL.plannedTimeMinutes ?? null),
          actualTimeMinutes: null,
          completedScore: null,
          completedAt: null,
          areaPrimaryId: taskData.areaPrimaryId || null,
          areaSecondaryId1: taskData.areaSecondaryId1 || null,
          areaSecondaryId2: taskData.areaSecondaryId2 || null,
          subareaPrimaryId: taskData.subareaPrimaryId || null,
          subareaSecondaryId1: taskData.subareaSecondaryId1 || null,
          subareaSecondaryId2: taskData.subareaSecondaryId2 || null,
          elementId: [...AREAS, ...state.customAreas].find(area => area.id === taskData.areaPrimaryId)?.elementId ?? taskData.elementId ?? 'terra',
          isCompleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          parentId: taskData.parentId || null,
          children: [],
          isAggregator: false,
          aggregatedScore: 0,
          isInProgress: false,
          elapsedSeconds: 0,
          lastStartedAt: null,
          childItems: [],
          isExpanded: false,
          displayOrder: taskData.displayOrder ?? (maxOrder + 1),
        };
        const rootAction: Action = { ...newTask, parentId: null, lifecycleType: 'ACTION', semanticType: null, children: [] };
        set((state) => ({ actions: [...state.actions, rootAction], tasks: [newTask, ...state.tasks] }));
        return newTask;
      },
      
      updateTask: (taskId, updates) => {
        if ('dueDate' in updates) updates = { ...updates, dueDate: operationalDateKey(updates.dueDate) };
        // An explicitly changed primary area and its element describe the same classification.
        // Keep the chosen element when removing a category; never rewrite historical XP receipts.
        if (updates.areaPrimaryId) {
          const area = [...AREAS, ...get().customAreas].find(area => area.id === updates.areaPrimaryId);
          if (area) updates = { ...updates, elementId: area.elementId };
        }
        set((state) => ({
          actions: state.actions.map((action) => action.id === taskId ? { ...action, ...updates, updatedAt: new Date() } : action),
          tasks: state.tasks.map((task) => task.id === taskId ? { ...task, ...updates, updatedAt: new Date() } : task),
        }));
      },
      
      deleteTask: (taskId) => {
        set((state) => ({
          actions: state.actions.filter((action) => action.id !== taskId && action.parentId !== taskId),
        tasks: state.tasks.filter((task) => task.id !== taskId),
        }));
      },
      
      completeTask: (taskId, actualTimeMinutes) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task || task.isCompleted) return 0;
        if (task.sourceModule === 'modulo_treino' && task.sourceRefId) {
          return get().completeNativeAction({ sessionId: task.sourceRefId, coreEntityId: task.id,
            effortLevel: task.effortLevel ?? 1,
            title: task.title, baseValue: task.baseValue ?? 0,
            durationSeconds: (actualTimeMinutes ?? task.actualTimeMinutes ?? 0) * 60,
            completedAt: new Date().toISOString() }).executedValue;
        }
        
        // Helper: Contar descendentes completos recursivamente
        const countCompletedDescendants = (items: TaskItem[]): { completed: number; total: number } => {
          let completed = 0;
          let total = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              const childCounts = countCompletedDescendants(item.childItems);
              completed += childCounts.completed;
              total += childCounts.total;
            } else {
              total++;
              if (item.isCompleted) completed++;
            }
          }
          
          return { completed, total };
        };
        
        // Helper: Marcar todos recursivamente (Case A)
        const markAllCompleteRecursively = (items: TaskItem[]): TaskItem[] => {
          return items.map(item => {
            if (item.childItems && item.childItems.length > 0) {
              return {
                ...item,
                isCompleted: true,
                childItems: markAllCompleteRecursively(item.childItems)
              };
            } else {
              return { ...item, isCompleted: true };
            }
          });
        };
        
        // Helper: Calcular score apenas das folhas completas (Case B)
        const calculateCompletedChildrenScore = (items: TaskItem[]): number => {
          let totalScore = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              totalScore += calculateCompletedChildrenScore(item.childItems);
            } else if (item.isCompleted) {
              const itemScore = (item.baseValue || 1) * EFFORT_MULTIPLIERS[2]; // Esforço leve padrão
              totalScore += itemScore;
            }
          }
          
          return totalScore;
        };
        
        // Helper: Obter todas as folhas da árvore
        const getAllLeafItems = (items: TaskItem[]): TaskItem[] => {
          const leaves: TaskItem[] = [];
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              leaves.push(...getAllLeafItems(item.childItems));
            } else {
              leaves.push(item);
            }
          }
          return leaves;
        };
        
        // Verificar se é agregador (tem filhos)
        const hasChildren = task.childItems && task.childItems.length > 0;
        
        if (!hasChildren) {
          // FOLHA: comportamento normal
          const timeMinutes = actualTimeMinutes ?? (task.elapsedSeconds / 60);
          const hasCategory = !!task.areaPrimaryId;
          
          const score = calculateTaskScore(
            task.baseValue || 1,
            task.effortLevel || 1,
            timeMinutes,
            hasCategory
          );
          
          const roundedScore = Math.round(score);

          set((s) => withTaskXpUpdate(s, ({
            tasks: s.tasks.map((t) =>
              t.id === taskId 
                ? { 
                    ...t, 
                    isCompleted: true, 
                    actualTimeMinutes: timeMinutes,
                    completedScore: roundedScore,
                    completedAt: new Date(),
                    updatedAt: new Date(),
                    isInProgress: false,
                    elapsedSeconds: 0,
                  } 
                : t
            ),
            user: {
              ...s.user,
              totalScore: s.user.totalScore + roundedScore,
            },
          })));
          
          return roundedScore;
        }
        
        // AGREGADOR: Case A ou Case B
        const counts = countCompletedDescendants(task.childItems);
        
        if (counts.completed === 0) {
          // **CASE A**: Nenhum filho completo → auto-completar todos
          const updatedChildItems = markAllCompleteRecursively(task.childItems);
          
          // Calcular score de todos os filhos agora completos
          const allLeaves = getAllLeafItems(updatedChildItems);
          const totalScore = allLeaves.reduce((sum, leaf) => {
            const itemScore = (leaf.baseValue || 1) * EFFORT_MULTIPLIERS[2];
            return sum + itemScore;
          }, 0);
          
          const roundedScore = Math.round(totalScore);

          set((s) => withTaskXpUpdate(s, ({
            tasks: s.tasks.map((t) =>
              t.id === taskId 
                ? { 
                    ...t, 
                    isCompleted: true,
                    completedScore: roundedScore,
                    completedAt: new Date(),
                    childItems: updatedChildItems,
                    updatedAt: new Date(),
                  } 
                : t
            ),
            user: {
              ...s.user,
              totalScore: s.user.totalScore + roundedScore,
            },
          })));
          
          return roundedScore;
        } else {
          // **CASE B**: Alguns filhos completos → completar apenas o pai, somar apenas os completos
          const partialScore = calculateCompletedChildrenScore(task.childItems);
          
          const roundedScore = Math.round(partialScore);

          set((s) => withTaskXpUpdate(s, ({
            tasks: s.tasks.map((t) =>
              t.id === taskId 
                ? { 
                    ...t, 
                    isCompleted: true,
                    completedScore: roundedScore,
                    completedAt: new Date(),
                    updatedAt: new Date(),
                  } 
                : t
            ),
            user: {
              ...s.user,
              totalScore: s.user.totalScore + roundedScore,
            },
          })));
          
          return roundedScore;
        }
      },

      uncompleteTask: (taskId) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task || !task.isCompleted) return;
        if (task.sourceModule === 'modulo_treino') {
          const log = state.executionLogs.find((item) => item.subjectId === taskId);
          if (!log) return;
          set((current) => withTaskXpUpdate(current, ({
            actions: current.actions.map((item) => item.id === taskId ? { ...item, isCompleted: false, completedAt: null, completedScore: null } : item),
            tasks: current.tasks.map((item) => item.id === taskId ? { ...item, isCompleted: false, completedAt: null, completedScore: null } : item),
            executionLogs: current.executionLogs.filter((item) => item.id !== log.id),
            user: { ...current.user, totalScore: Math.max(0, current.user.totalScore - log.executedValue),
              xp_earth: Math.max(0, current.user.xp_earth - log.executedValue),
              pranaLevel: Math.max(0, Math.min(100, (current.user.pranaLevel ?? 100) - (log.pranaDeltaApplied ?? 0))) },
          })));
          return;
        }

        // Helper: Contar descendentes completos
        const countCompletedDescendants = (items: TaskItem[]): { completed: number; total: number } => {
          let completed = 0;
          let total = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              const childCounts = countCompletedDescendants(item.childItems);
              completed += childCounts.completed;
              total += childCounts.total;
            } else {
              total++;
              if (item.isCompleted) completed++;
            }
          }
          
          return { completed, total };
        };

        // Helper: Desmarcar todos recursivamente (usado em Case A)
        const unmarkAllRecursively = (items: TaskItem[]): TaskItem[] => {
          return items.map((item) => ({
            ...item,
            isCompleted: false,
            updatedAt: new Date(),
            childItems: item.childItems && item.childItems.length > 0 
              ? unmarkAllRecursively(item.childItems)
              : item.childItems
          }));
        };

        // Verificar se é agregador
        const hasChildren = task.childItems && task.childItems.length > 0;
        let updatedChildItems = task.childItems;

        const calculateCompletedChildrenScore = (items: TaskItem[]): number => {
          let totalScore = 0;
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              totalScore += calculateCompletedChildrenScore(item.childItems);
            } else if (item.isCompleted) {
              totalScore += (item.baseValue || 1) * EFFORT_MULTIPLIERS[2];
            }
          }
          return totalScore;
        };

        const calculateAllLeavesScore = (items: TaskItem[]): number => {
          let totalScore = 0;
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              totalScore += calculateAllLeavesScore(item.childItems);
            } else {
              totalScore += (item.baseValue || 1) * EFFORT_MULTIPLIERS[2];
            }
          }
          return totalScore;
        };

        const fallbackScore = () => {
          if (!hasChildren) {
            const score = calculateTaskScore(
              task.baseValue || 1,
              task.effortLevel || 1,
              task.actualTimeMinutes ?? 0,
              !!task.areaPrimaryId
            );
            return Math.round(score);
          }

          const counts = countCompletedDescendants(task.childItems);
          if (counts.completed === counts.total) {
            return Math.round(calculateAllLeavesScore(task.childItems));
          }
          return Math.round(calculateCompletedChildrenScore(task.childItems));
        };

        const removedScore = Math.max(0, task.completedScore ?? fallbackScore());

        if (hasChildren) {
          // Detectar se foi Case A ou B
          const counts = countCompletedDescendants(task.childItems);
          
          if (counts.completed === counts.total) {
            // **Case A**: Todos os filhos estão completos → unmar todos
            updatedChildItems = unmarkAllRecursively(task.childItems);
          }
          // **Case B**: Nem todos completos → desmarcar apenas o pai (updatedChildItems permanece inalterado)
        }

        set((state) => withTaskXpUpdate(state, ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  isCompleted: false,
                  actualTimeMinutes: null,
                  completedScore: null,
                  completedAt: null,
                  updatedAt: new Date(),
                  childItems: updatedChildItems,
                }
              : t
          ),
          user: {
            ...state.user,
            totalScore: Math.max(0, state.user.totalScore - removedScore),
          },
        })));
      },
      
      toggleTaskExpansion: (taskId) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, isExpanded: !task.isExpanded } : task
          ),
        }));
      },
      
      moveTaskUp: (taskId) => {
        const state = get();
        const tasks = [...state.tasks].sort((a, b) => a.displayOrder - b.displayOrder);
        const currentIndex = tasks.findIndex(t => t.id === taskId);
        
        if (currentIndex > 0) {
          const current = tasks[currentIndex];
          const previous = tasks[currentIndex - 1];
          
          // Trocar displayOrder
          const tempOrder = current.displayOrder;
          current.displayOrder = previous.displayOrder;
          previous.displayOrder = tempOrder;
          
          set((state) => ({
            tasks: state.tasks.map(task => {
              if (task.id === current.id) return current;
              if (task.id === previous.id) return previous;
              return task;
            }),
          }));
        }
      },
      
      moveTaskDown: (taskId) => {
        const state = get();
        const tasks = [...state.tasks].sort((a, b) => a.displayOrder - b.displayOrder);
        const currentIndex = tasks.findIndex(t => t.id === taskId);
        
        if (currentIndex < tasks.length - 1 && currentIndex >= 0) {
          const current = tasks[currentIndex];
          const next = tasks[currentIndex + 1];
          
          // Trocar displayOrder
          const tempOrder = current.displayOrder;
          current.displayOrder = next.displayOrder;
          next.displayOrder = tempOrder;
          
          set((state) => ({
            tasks: state.tasks.map(task => {
              if (task.id === current.id) return current;
              if (task.id === next.id) return next;
              return task;
            }),
          }));
        }
      },

      reorderTasks: (orderedTaskIds) => {
        set((state) => {
          const orderMap = new Map<string, number>();
          orderedTaskIds.forEach((id, index) => {
            orderMap.set(id, index + 1);
          });

          return {
            tasks: state.tasks.map((task) => {
              const nextOrder = orderMap.get(task.id);
              return nextOrder != null
                ? { ...task, displayOrder: nextOrder }
                : task;
            }),
          };
        });
      },

      duplicateTask: (taskId) => {
        const state = get();
        const taskToDuplicate = state.tasks.find((t) => t.id === taskId);
        if (!taskToDuplicate) throw new Error('Task not found');

        // Clone recursively including all childItems
        const cloneItems = (items: TaskItem[]): TaskItem[] => {
          return items.map(item => ({
            ...item,
            id: crypto.randomUUID(),
            updatedAt: new Date(),
            childItems: item.childItems.length > 0 ? cloneItems(item.childItems) : [],
          }));
        };

        const duplicatedTask: Task = {
          ...taskToDuplicate,
          id: crypto.randomUUID(),
          title: `${taskToDuplicate.title} (cópia)`,
          createdAt: new Date(),
          updatedAt: new Date(),
          isCompleted: false,
          actualTimeMinutes: null,
          isInProgress: false,
          elapsedSeconds: 0,
          lastStartedAt: null,
          childItems: cloneItems(taskToDuplicate.childItems),
        };

        set((state) => ({
          tasks: [...state.tasks, duplicatedTask],
        }));

        return duplicatedTask;
      },

      createHabitFromTask: (taskId, effectiveStartDate) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task) throw new Error('Task not found');
        const habitStartDate = effectiveStartDate ? new Date(effectiveStartDate) : new Date();

        const mapTaskItemToHabit = (item: TaskItem, parentElementId: ElementId): Habit => {
          const childHabits = item.childItems.map((child) => mapTaskItemToHabit(child, parentElementId));
          const hasChildren = childHabits.length > 0;
          const semanticType = item.semanticType || 'valuable';
          const plannedPoints = String(semanticType).toUpperCase() === 'VALUABLE' ? (item.baseValue ?? 0) : 0;
          const plannedTimeMinutes = String(semanticType).toUpperCase() === 'VALUABLE' ? (item.plannedTimeMinutes ?? 0) : 0;

          return {
            id: crypto.randomUUID(),
            title: item.title,
            name: item.title,
            description: item.description || '',
            type: 'HABIT',
            lifecycleType: 'HABIT',
            areaId: item.areaPrimaryId || task.areaPrimaryId || getDefaultAreaIdForElement(parentElementId),
            subareaId: item.subareaPrimaryId || null,
            elementId: parentElementId,
            semanticType,
            semanticValueBackup: String(semanticType).toUpperCase() === 'VALUABLE'
              ? {
                  plannedPoints,
                  plannedTimeMinutes,
                }
              : null,
            semanticStructuralBackup: String(semanticType).toUpperCase() === 'VALUELESS'
              ? {
                  plannedPoints,
                  plannedTimeMinutes,
                }
              : null,
            plannedTimeMinutes,
            plannedPoints,
            baseValue: plannedPoints,
            effortLevel: 1,
            actualTimeMinutes: null,
            areaPrimaryId: item.areaPrimaryId || task.areaPrimaryId || getDefaultAreaIdForElement(parentElementId),
            areaSecondaryId1: null,
            areaSecondaryId2: null,
            subareaPrimaryId: item.subareaPrimaryId || null,
            subareaSecondaryId1: null,
            subareaSecondaryId2: null,
            lastStartedAt: null,
            displayOrder: item.sortOrder ?? 0,
            recurrenceType: 'DAILY',
            recurrenceConfig: {},
            startDate: new Date(habitStartDate),
            createdAt: new Date(),
            updatedAt: new Date(),
            streak: 0,
            longestStreak: 0,
            lastCompletedAt: null,
            completions: [],
            parentId: null,
            children: [],
            isAggregator: hasChildren,
            aggregatedScore: 0,
            isCompleted: false,
            childHabits,
            isInProgress: false,
            elapsedSeconds: 0,
            sortOrder: item.sortOrder ?? 0,
            isExpanded: false,
            controlledBySequenceId: null,
          };
        };

        const mappedChildHabits = task.childItems.map((item) => mapTaskItemToHabit(item, task.elementId));
        const hasChildren = mappedChildHabits.length > 0;
        const maxHabitOrder = state.habits.reduce((max, h) => Math.max(max, h.sortOrder || 0), 0);
        const maxSequenceOrder = state.cycleSequences.reduce((max, sequence) => Math.max(max, sequence.displayOrder || 0), 0);

        const newHabit: Habit = {
          id: crypto.randomUUID(),
          title: task.title,
          name: task.title,
          description: task.description || '',
          type: 'HABIT',
          lifecycleType: 'HABIT',
          areaId: task.areaPrimaryId || getDefaultAreaIdForElement(task.elementId),
          subareaId: task.subareaPrimaryId || null,
          elementId: task.elementId,
          semanticType: 'VALUABLE',
          semanticValueBackup: {
            plannedPoints: hasChildren ? 0 : (task.baseValue ?? 0),
            plannedTimeMinutes: task.plannedTimeMinutes ?? 0,
          },
          semanticStructuralBackup: null,
          plannedTimeMinutes: task.plannedTimeMinutes ?? 0,
          plannedPoints: hasChildren ? 0 : (task.baseValue ?? 0),
          baseValue: hasChildren ? 0 : (task.baseValue ?? 0),
          effortLevel: task.effortLevel ?? 1,
          actualTimeMinutes: null,
          areaPrimaryId: task.areaPrimaryId || getDefaultAreaIdForElement(task.elementId),
          areaSecondaryId1: task.areaSecondaryId1 ?? null,
          areaSecondaryId2: task.areaSecondaryId2 ?? null,
          subareaPrimaryId: task.subareaPrimaryId ?? null,
          subareaSecondaryId1: task.subareaSecondaryId1 ?? null,
          subareaSecondaryId2: task.subareaSecondaryId2 ?? null,
          lastStartedAt: null,
          displayOrder: Math.max(maxHabitOrder, maxSequenceOrder) + 1,
          recurrenceType: 'DAILY',
          recurrenceConfig: {},
          startDate: new Date(habitStartDate),
          createdAt: new Date(),
          updatedAt: new Date(),
          streak: 0,
          longestStreak: 0,
          lastCompletedAt: null,
          completions: [],
          parentId: null,
          children: [],
          isAggregator: hasChildren,
          aggregatedScore: 0,
          isCompleted: false,
          childHabits: mappedChildHabits,
          isInProgress: false,
          elapsedSeconds: 0,
          sortOrder: Math.max(maxHabitOrder, maxSequenceOrder) + 1,
          isExpanded: false,
          controlledBySequenceId: null,
        };

        const canonicalHabit: Action = { ...newHabit, parentId: null, lifecycleType: 'HABIT', semanticType: null, children: [] };
        set((state) => ({ actions: [...state.actions, canonicalHabit], habits: [...state.habits, newHabit] }));

        if (hasChildren) {
          get().calculateHabitAggregation(newHabit.id);
        }

        return newHabit;
      },

      // ========== ITENS DE TAREFA ==========
      addTaskItem: (taskId, itemData, parentItemId = null) => {
        const findItemById = (items: TaskItem[], itemId: string): TaskItem | null => {
          for (const item of items) {
            if (item.id === itemId) return item;
            if (item.childItems.length > 0) {
              const found = findItemById(item.childItems, itemId);
              if (found) return found;
            }
          }
          return null;
        };

        const getSiblingItems = (task: Task): TaskItem[] => {
          if (!parentItemId) return task.childItems;
          const parentItem = findItemById(task.childItems, parentItemId);
          return parentItem ? parentItem.childItems : [];
        };

        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        const parentItem = task && parentItemId ? findItemById(task.childItems, parentItemId) : null;
        const siblings = task ? getSiblingItems(task) : [];
        const nextSortOrder = siblings.reduce((max, item) => Math.max(max, item.sortOrder || 0), 0) + 1;

        const newItem: TaskItem = {
          id: crypto.randomUUID(),
          taskId,
          type: 'TASK_ITEM',
          lifecycleType: null,
          title: itemData.title || 'Novo Item',
          semanticType: itemData.semanticType || 'VALUABLE',
          isCompleted: false,
          baseValue: itemData.baseValue ?? 1,
          plannedTimeMinutes: itemData.plannedTimeMinutes ?? null,
          actualTimeMinutes: null,
          effortLevel: null,
          elementId: [...AREAS, ...state.customAreas].find(area => area.id === (itemData.areaPrimaryId ?? parentItem?.areaPrimaryId ?? task?.areaPrimaryId))?.elementId ?? itemData.elementId ?? parentItem?.elementId ?? task?.elementId ?? 'terra',
          isInProgress: false,
          elapsedSeconds: 0,
          lastStartedAt: null,
          displayOrder: itemData.sortOrder ?? nextSortOrder,
          sortOrder: itemData.sortOrder ?? nextSortOrder,
          createdAt: new Date(),
          updatedAt: new Date(),
          parentId: parentItemId,
          children: [],
          isAggregator: false,
          aggregatedScore: 0,
          // Herança completa de áreas (primária + secundária + terciária)
          areaPrimaryId:
            itemData.areaPrimaryId ?? parentItem?.areaPrimaryId ?? task?.areaPrimaryId ?? null,
          subareaPrimaryId:
            itemData.subareaPrimaryId ?? parentItem?.subareaPrimaryId ?? task?.subareaPrimaryId ?? null,
          areaSecondaryId1:
            itemData.areaSecondaryId1 ?? parentItem?.areaSecondaryId1 ?? task?.areaSecondaryId1 ?? null,
          subareaSecondaryId1:
            itemData.subareaSecondaryId1 ?? parentItem?.subareaSecondaryId1 ?? task?.subareaSecondaryId1 ?? null,
          areaSecondaryId2:
            itemData.areaSecondaryId2 ?? parentItem?.areaSecondaryId2 ?? task?.areaSecondaryId2 ?? null,
          subareaSecondaryId2:
            itemData.subareaSecondaryId2 ?? parentItem?.subareaSecondaryId2 ?? task?.subareaSecondaryId2 ?? null,
          childItems: [], // Suporta recursão!
          isExpanded: false,
        };
        
        // Persistência canônica: um registro Action separado ligado ao pai imediato.
        const canonicalAction: Action = { ...newItem, type: 'TASK', lifecycleType: null, semanticType: ({ valuable: 'VALUABLE', structural: 'VALUELESS', text: 'NOTE' } as Record<string, SemanticType>)[String(newItem.semanticType).toLowerCase()] ?? 'VALUABLE', parentId: parentItemId ?? taskId, children: [] };
        set((state) => ({ actions: [...state.actions, canonicalAction] }));

        // Projeção temporária da UI antiga (removida na etapa Style Swap).
        const addItemRecursively = (items: TaskItem[]): TaskItem[] => {
          return items.map(item => {
            if (item.id === parentItemId) {
              const isFirstChild = item.childItems.length === 0; // 🎯 Primeiro filho deste item?
              return {
                ...item,
                childItems: [...item.childItems, newItem],
                isAggregator: true,
                baseValue: isFirstChild ? 0 : item.baseValue, // 🎯 Item perde pontuação própria ao ganhar primeiro filho
              };
            } else if (item.childItems.length > 0) {
              return {
                ...item,
                childItems: addItemRecursively(item.childItems),
              };
            }
            return item;
          });
        };
        
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id === taskId) {
              const isFirstChild = task.childItems.length === 0 && !parentItemId;
              if (parentItemId) {
                // Adiciona ao item pai recursivamente
                return {
                  ...task,
                  childItems: addItemRecursively(task.childItems),
                };
              } else {
                // Adiciona direto na raiz - SE FOR O PRIMEIRO FILHO, PAI PERDE baseValue (vira agregador puro)
                return { 
                  ...task, 
                  childItems: [...task.childItems, newItem],
                  isAggregator: true,
                  baseValue: isFirstChild ? 0 : task.baseValue, // 🎯 Pai perde pontuação própria ao ganhar primeiro filho
                };
              }
            }
            return task;
          }),
        }));

        get().calculateTaskAggregation(taskId);
      },
      
      updateTaskItem: (taskId, itemId, updates) => {
        if (updates.areaPrimaryId) {
          const area = [...AREAS, ...get().customAreas].find(area => area.id === updates.areaPrimaryId);
          if (area) updates = { ...updates, elementId: area.elementId };
        }
        // Função auxiliar para atualizar item recursivamente
        const updateItemRecursively = (items: TaskItem[]): TaskItem[] => {
          return items.map(item => {
            if (item.id === itemId) {
              return { ...item, ...updates, updatedAt: new Date() };
            } else if (item.childItems.length > 0) {
              return {
                ...item,
                childItems: updateItemRecursively(item.childItems),
              };
            }
            return item;
          });
        };
        
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  childItems: updateItemRecursively(task.childItems),
                }
              : task
          ),
        }));

        get().calculateTaskAggregation(taskId);
      },
      
      deleteTaskItem: (taskId, itemId) => {
        // Função auxiliar para deletar item recursivamente
        const deleteItemRecursively = (items: TaskItem[]): TaskItem[] => {
          return items
            .filter(item => item.id !== itemId)
            .map(item => ({
              ...item,
              childItems: deleteItemRecursively(item.childItems),
            }));
        };
        
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  childItems: deleteItemRecursively(task.childItems),
                  isAggregator: deleteItemRecursively(task.childItems).length > 0,
                }
              : task
          ),
        }));

        get().calculateTaskAggregation(taskId);
      },
      
      completeTaskItem: (taskId, itemId) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task) return;
        
        const findItemById = (items: TaskItem[], searchId: string): TaskItem | null => {
          for (const item of items) {
            if (item.id === searchId) return item;
            if (item.childItems.length > 0) {
              const found = findItemById(item.childItems, searchId);
              if (found) return found;
            }
          }
          return null;
        };

        // Helper: Contar descendentes completos recursivamente
        const countCompletedDescendants = (items: TaskItem[]): { completed: number; total: number } => {
          let completed = 0;
          let total = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              const childCounts = countCompletedDescendants(item.childItems);
              completed += childCounts.completed;
              total += childCounts.total;
            } else {
              total++;
              if (item.isCompleted) completed++;
            }
          }
          
          return { completed, total };
        };

        // Helper: Marcar todos recursivamente (Case A)
        const markAllCompleteRecursively = (items: TaskItem[]): TaskItem[] => {
          return items.map(item => {
            if (item.childItems && item.childItems.length > 0) {
              return {
                ...item,
                isCompleted: true,
                childItems: markAllCompleteRecursively(item.childItems)
              };
            } else {
              return { ...item, isCompleted: true };
            }
          });
        };

        // Helper: Calcular score apenas das folhas completas (Case B)
        const calculateCompletedChildrenScore = (items: TaskItem[]): number => {
          let totalScore = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              totalScore += calculateCompletedChildrenScore(item.childItems);
            } else if (item.isCompleted) {
              const itemScore = (item.baseValue || 1) * EFFORT_MULTIPLIERS[2];
              totalScore += itemScore;
            }
          }
          
          return totalScore;
        };

        // Helper: Obter todas as folhas da árvore
        const getAllLeafItems = (items: TaskItem[]): TaskItem[] => {
          const leaves: TaskItem[] = [];
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              leaves.push(...getAllLeafItems(item.childItems));
            } else {
              leaves.push(item);
            }
          }
          return leaves;
        };

        const item = findItemById(task.childItems, itemId);
        if (!item || item.isCompleted) return;

        // Verificar se é agregador (tem filhos)
        const hasChildren = item.childItems && item.childItems.length > 0;
        
        let scoreToAdd = 0;
        let updatedChildItems = task.childItems;

        if (!hasChildren) {
          // FOLHA: comportamento normal
          scoreToAdd = (item.baseValue || 1) * EFFORT_MULTIPLIERS[2];
          
          const markCompleteRecursively = (items: TaskItem[]): TaskItem[] => {
            return items.map((child) => {
              if (child.id === itemId) {
                return { ...child, isCompleted: true, updatedAt: new Date() };
              }
              if (child.childItems.length > 0) {
                return { ...child, childItems: markCompleteRecursively(child.childItems) };
              }
              return child;
            });
          };

          updatedChildItems = markCompleteRecursively(task.childItems);
        } else {
          // AGREGADOR: Case A ou Case B
          const counts = countCompletedDescendants(item.childItems);
          
          if (counts.completed === 0) {
            // **CASE A**: Nenhum filho completo → auto-completar todos
            const updatedItem = {
              ...item,
              isCompleted: true,
              childItems: markAllCompleteRecursively(item.childItems)
            };
            
            // Calcular score de todos os filhos agora completos
            const allLeaves = getAllLeafItems(updatedItem.childItems);
            scoreToAdd = allLeaves.reduce((sum, leaf) => {
              const leafScore = (leaf.baseValue || 1) * EFFORT_MULTIPLIERS[2];
              return sum + leafScore;
            }, 0);

            // Atualizar a árvore com o item agregador atualizado
            updatedChildItems = task.childItems.map(child => {
              if (child.id === itemId) return updatedItem;
              if (child.childItems && child.childItems.length > 0) {
                const updateInTree = (items: TaskItem[]): TaskItem[] => {
                  return items.map(subItem => {
                    if (subItem.id === itemId) return updatedItem;
                    if (subItem.childItems && subItem.childItems.length > 0) {
                      return { ...subItem, childItems: updateInTree(subItem.childItems) };
                    }
                    return subItem;
                  });
                };
                return { ...child, childItems: updateInTree(child.childItems) };
              }
              return child;
            });
          } else {
            // **CASE B**: Alguns filhos completos → completar apenas o item, somar apenas os completos
            scoreToAdd = calculateCompletedChildrenScore(item.childItems);

            const markItemCompleteOnly = (items: TaskItem[]): TaskItem[] => {
              return items.map(child => {
                if (child.id === itemId) {
                  return { ...child, isCompleted: true, updatedAt: new Date() };
                }
                if (child.childItems && child.childItems.length > 0) {
                  return { ...child, childItems: markItemCompleteOnly(child.childItems) };
                }
                return child;
              });
            };

            updatedChildItems = markItemCompleteOnly(task.childItems);
          }
        }

        // Helper: Encontrar pai de um item recursivamente
        const findParentOfItem = (items: TaskItem[], searchId: string, parent: TaskItem | null = null): TaskItem | null => {
          for (const item of items) {
            if (item.id === searchId) return parent;
            if (item.childItems && item.childItems.length > 0) {
              const found = findParentOfItem(item.childItems, searchId, item);
              if (found !== null) return found;
            }
          }
          return null;
        };

        // Helper: Auto-completar pai se todos os filhos estão completos
        const autoCompleteParentIfNeeded = (items: TaskItem[], parentId: string): TaskItem[] => {
          return items.map(item => {
            if (item.id === parentId) {
              // Verificar se TODOS os filhos estão completos
              const allChildrenComplete = item.childItems.every(child => {
                if (child.childItems && child.childItems.length > 0) {
                  // Filho agregador - verificar recursivamente
                  const counts = countCompletedDescendants(child.childItems);
                  return child.isCompleted && counts.completed === counts.total;
                }
                return child.isCompleted;
              });

              if (allChildrenComplete && !item.isCompleted) {
                return { ...item, isCompleted: true, updatedAt: new Date() };
              }
              return item;
            }
            if (item.childItems && item.childItems.length > 0) {
              return { ...item, childItems: autoCompleteParentIfNeeded(item.childItems, parentId) };
            }
            return item;
          });
        };

        set((s) => withTaskXpUpdate(s, ({
          tasks: s.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  childItems: updatedChildItems,
                  aggregatedScore: t.aggregatedScore + Math.round(scoreToAdd),
                }
              : t
          ),
        })));

        // Adicionar pontuação ao usuário
        get().addScore(Math.round(scoreToAdd));
        get().calculateTaskAggregation(taskId);

        // Propagar completamento para cima se todos os irmãos estão completos
        let currentItemId = itemId;
        let shouldContinue = true;
        
        while (shouldContinue) {
          const currentState = get();
          const currentTask = currentState.tasks.find((t) => t.id === taskId);
          if (!currentTask) break;

          const parent = findParentOfItem(currentTask.childItems, currentItemId);
          if (!parent) break; // Não há pai (é filho direto da task)

          // Verificar se TODOS os filhos do pai estão completos
          const allChildrenComplete = parent.childItems.every(child => {
            if (child.childItems && child.childItems.length > 0) {
              // Filho agregador
              const counts = countCompletedDescendants(child.childItems);
              return child.isCompleted && counts.completed === counts.total;
            }
            return child.isCompleted;
          });

          if (allChildrenComplete && !parent.isCompleted) {
            // Marcar o pai
            set((s) => withTaskXpUpdate(s, ({
              tasks: s.tasks.map((t) =>
                t.id === taskId
                  ? { ...t, childItems: autoCompleteParentIfNeeded(t.childItems, parent.id) }
                  : t
              ),
            })));
            // Continuar para verificar o avô
            currentItemId = parent.id;
          } else {
            shouldContinue = false;
          }
        }
      },
      
      uncompleteTaskItem: (taskId, itemId) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task) return;
        
        const findItemById = (items: TaskItem[], searchId: string): TaskItem | null => {
          for (const item of items) {
            if (item.id === searchId) return item;
            if (item.childItems.length > 0) {
              const found = findItemById(item.childItems, searchId);
              if (found) return found;
            }
          }
          return null;
        };

        // Helper: Contar descendentes completos
        const countCompletedDescendants = (items: TaskItem[]): { completed: number; total: number } => {
          let completed = 0;
          let total = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              const childCounts = countCompletedDescendants(item.childItems);
              completed += childCounts.completed;
              total += childCounts.total;
            } else {
              total++;
              if (item.isCompleted) completed++;
            }
          }
          
          return { completed, total };
        };

        // Helper: Calcular score apenas das folhas completas
        const calculateCompletedChildrenScore = (items: TaskItem[]): number => {
          let totalScore = 0;
          
          for (const item of items) {
            if (item.childItems && item.childItems.length > 0) {
              totalScore += calculateCompletedChildrenScore(item.childItems);
            } else if (item.isCompleted) {
              const itemScore = (item.baseValue || 1) * EFFORT_MULTIPLIERS[2];
              totalScore += itemScore;
            }
          }
          
          return totalScore;
        };

        // Helper: Desmarcar TODOS os descendentes recursivamente
        const unmarkAllDescendants = (items: TaskItem[]): TaskItem[] => {
          return items.map((item) => ({
            ...item,
            isCompleted: false,
            updatedAt: new Date(),
            childItems: item.childItems && item.childItems.length > 0
              ? unmarkAllDescendants(item.childItems)
              : item.childItems
          }));
        };

        // Helper: Procurar itemId, encontrar e desmarcar ele + todos descendentes
        const unmarkItemAndDescendants = (items: TaskItem[]): TaskItem[] => {
          return items.map((item) => {
            if (item.id === itemId) {
              // Encontramos - desmarcar este item E todos seus descendentes
              return {
                ...item,
                isCompleted: false,
                updatedAt: new Date(),
                childItems: item.childItems && item.childItems.length > 0
                  ? unmarkAllDescendants(item.childItems)
                  : item.childItems
              };
            }
            // Não é o item procurado - procurar nos filhos
            if (item.childItems && item.childItems.length > 0) {
              return { ...item, childItems: unmarkItemAndDescendants(item.childItems) };
            }
            return item;
          });
        };

        // Helper: Desmarcar apenas o item (usado em Case B)
        const unmarkItemOnly = (items: TaskItem[]): TaskItem[] => {
          return items.map((item) => {
            if (item.id === itemId) {
              return { ...item, isCompleted: false, updatedAt: new Date() };
            }
            if (item.childItems.length > 0) {
              return { ...item, childItems: unmarkItemOnly(item.childItems) };
            }
            return item;
          });
        };

        const item = findItemById(task.childItems, itemId);
        if (!item || !item.isCompleted) return;

        // Verificar se é agregador (tem filhos)
        const hasChildren = item.childItems && item.childItems.length > 0;
        
        let scoreToRemove = 0;
        let updatedChildItems = task.childItems;
        
        if (!hasChildren) {
          // FOLHA: deducao simples e desmarcar só o item
          scoreToRemove = (item.baseValue || 1) * EFFORT_MULTIPLIERS[2];
          updatedChildItems = unmarkItemOnly(task.childItems);
        } else {
          // AGREGADOR: detectar se foi Case A ou B
          const counts = countCompletedDescendants(item.childItems);
          
          if (counts.completed === counts.total) {
            // **Case A**: Todos os filhos estão completos → foi auto-completamento
            // Ao desmarcar, desmarcar TODOS os filhos
            scoreToRemove = calculateCompletedChildrenScore(item.childItems);
            updatedChildItems = unmarkItemAndDescendants(task.childItems);
          } else {
            // **Case B**: Nem todos completos → foi completamento parcial
            // Ao desmarcar, manter filhos como estão
            scoreToRemove = calculateCompletedChildrenScore(item.childItems);
            updatedChildItems = unmarkItemOnly(task.childItems);
          }
        }

        set((s) => withTaskXpUpdate(s, ({
          tasks: s.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  childItems: updatedChildItems,
                  aggregatedScore: Math.max(0, t.aggregatedScore - Math.round(scoreToRemove)),
                }
              : t
          ),
        })));

        // Remover pontuação do usuário
        get().addScore(-Math.round(scoreToRemove));
        get().calculateTaskAggregation(taskId);

        // Helper: Encontrar pai de um item
        const findParentOfItem = (items: TaskItem[], searchId: string, parent: TaskItem | null = null): TaskItem | null => {
          for (const item of items) {
            if (item.id === searchId) return parent;
            if (item.childItems && item.childItems.length > 0) {
              const found = findParentOfItem(item.childItems, searchId, item);
              if (found !== null) return found;
            }
          }
          return null;
        };

        // Helper: Desmarcar pai se estava completo
        const unmarkParentIfNeeded = (items: TaskItem[], parentId: string): TaskItem[] => {
          return items.map(item => {
            if (item.id === parentId && item.isCompleted) {
              return { ...item, isCompleted: false, updatedAt: new Date() };
            }
            if (item.childItems && item.childItems.length > 0) {
              return { ...item, childItems: unmarkParentIfNeeded(item.childItems, parentId) };
            }
            return item;
          });
        };

        // Propagar desmarcação para cima
        let currentItemId = itemId;
        let shouldContinue = true;
        
        while (shouldContinue) {
          const currentState = get();
          const currentTask = currentState.tasks.find((t) => t.id === taskId);
          if (!currentTask) break;

          const parent = findParentOfItem(currentTask.childItems, currentItemId);
          if (!parent) break; // Não há pai

          if (parent.isCompleted) {
            // Desmarcar o pai
            set((s) => withTaskXpUpdate(s, ({
              tasks: s.tasks.map((t) =>
                t.id === taskId
                  ? { ...t, childItems: unmarkParentIfNeeded(t.childItems, parent.id) }
                  : t
              ),
            })));
            // Continuar para verificar o avô
            currentItemId = parent.id;
          } else {
            shouldContinue = false;
          }
        }
      },
      
      toggleTaskItemExpansion: (taskId, itemId) => {
        // Função auxiliar para toggle recursivo
        const toggleItemRecursively = (items: TaskItem[]): TaskItem[] => {
          return items.map(item => {
            if (item.id === itemId) {
              return { ...item, isExpanded: !item.isExpanded };
            } else if (item.childItems.length > 0) {
              return {
                ...item,
                childItems: toggleItemRecursively(item.childItems),
              };
            }
            return item;
          });
        };
        
        set((state) => ({
          tasks: state.tasks.map(task =>
            task.id === taskId
              ? {
                  ...task,
                  childItems: toggleItemRecursively(task.childItems),
                }
              : task
          ),
        }));
      },

      moveTaskItemUp: (taskId, itemId) => {
        const reorderItems = (items: TaskItem[]): TaskItem[] => {
          const index = items.findIndex((item) => item.id === itemId);
          if (index === -1) {
            return items.map((item) => ({
              ...item,
              childItems: reorderItems(item.childItems),
            }));
          }

          const sorted = [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          const sortedIndex = sorted.findIndex((item) => item.id === itemId);
          if (sortedIndex <= 0) return items;

          const current = sorted[sortedIndex];
          const previous = sorted[sortedIndex - 1];
          const currentOrder = current.sortOrder ?? sortedIndex + 1;
          const previousOrder = previous.sortOrder ?? sortedIndex;

          return sorted.map((item) => {
            if (item.id === current.id) return { ...item, sortOrder: previousOrder };
            if (item.id === previous.id) return { ...item, sortOrder: currentOrder };
            return item;
          });
        };

        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, childItems: reorderItems(task.childItems) }
              : task
          ),
        }));
      },

      moveTaskItemDown: (taskId, itemId) => {
        const reorderItems = (items: TaskItem[]): TaskItem[] => {
          const index = items.findIndex((item) => item.id === itemId);
          if (index === -1) {
            return items.map((item) => ({
              ...item,
              childItems: reorderItems(item.childItems),
            }));
          }

          const sorted = [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          const sortedIndex = sorted.findIndex((item) => item.id === itemId);
          if (sortedIndex === -1 || sortedIndex >= sorted.length - 1) return items;

          const current = sorted[sortedIndex];
          const next = sorted[sortedIndex + 1];
          const currentOrder = current.sortOrder ?? sortedIndex + 1;
          const nextOrder = next.sortOrder ?? sortedIndex + 2;

          return sorted.map((item) => {
            if (item.id === current.id) return { ...item, sortOrder: nextOrder };
            if (item.id === next.id) return { ...item, sortOrder: currentOrder };
            return item;
          });
        };

        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? { ...task, childItems: reorderItems(task.childItems) }
              : task
          ),
        }));
      },
      
      calculateTaskAggregation: (taskId) => {
        type TaskAggregation = {
          totalValue: number;
          totalTime: number;
          areaTotals: Record<string, number>;
        };

        const aggregateItems = (items: TaskItem[]): TaskAggregation => {
          return items.reduce(
            (acc: TaskAggregation, item: TaskItem): TaskAggregation => {
              const childAgg = item.childItems.length > 0 ? aggregateItems(item.childItems) : null;
              const itemValue = String(item.semanticType).toUpperCase() === 'VALUABLE' ? (item.baseValue || 0) : 0;
              const itemTime = item.plannedTimeMinutes || 0;

              const value = childAgg ? childAgg.totalValue : itemValue;
              const time = childAgg ? childAgg.totalTime : itemTime;

              const areaTotals = { ...acc.areaTotals };
              if (childAgg) {
                Object.entries(childAgg.areaTotals).forEach(([areaId, areaValue]: [string, number]) => {
                  areaTotals[areaId] = (areaTotals[areaId] || 0) + areaValue;
                });
              } else {
                // Agregar área primária
                if (item.areaPrimaryId && value > 0) {
                  areaTotals[item.areaPrimaryId] = (areaTotals[item.areaPrimaryId] || 0) + value;
                }
                // Agregar áreas secundárias
                if (item.areaSecondaryId1 && value > 0) {
                  areaTotals[item.areaSecondaryId1] = (areaTotals[item.areaSecondaryId1] || 0) + value;
                }
                if (item.areaSecondaryId2 && value > 0) {
                  areaTotals[item.areaSecondaryId2] = (areaTotals[item.areaSecondaryId2] || 0) + value;
                }
                // Agregar áreas terciárias
                if (item.areaTertiaryId1 && value > 0) {
                  areaTotals[item.areaTertiaryId1] = (areaTotals[item.areaTertiaryId1] || 0) + value;
                }
                if (item.areaTertiaryId2 && value > 0) {
                  areaTotals[item.areaTertiaryId2] = (areaTotals[item.areaTertiaryId2] || 0) + value;
                }
              }

              return {
                totalValue: acc.totalValue + value,
                totalTime: acc.totalTime + time,
                areaTotals,
              };
            },
            { totalValue: 0, totalTime: 0, areaTotals: {} }
          );
        };

        set((state) => ({
          tasks: state.tasks.map(task => {
            if (task.id === taskId) {
              const aggregated = aggregateItems(task.childItems);
              const hasChildren = task.childItems.length > 0;
              const topAreaEntry = (Object.entries(aggregated.areaTotals) as Array<[string, number]>)
                .sort((a, b) => b[1] - a[1])[0];
              const topAreaId = topAreaEntry ? topAreaEntry[0] : null;

              return {
                ...task,
                // 🎯 Agregador SEMPRE tem baseValue = 0 (não copiar totalValue para baseValue)
                baseValue: hasChildren ? 0 : task.baseValue,
                plannedTimeMinutes: hasChildren && aggregated.totalTime > 0 ? aggregated.totalTime : task.plannedTimeMinutes,
                areaPrimaryId: hasChildren && topAreaId ? topAreaId : task.areaPrimaryId,
                isAggregator: hasChildren,
              };
            }
            return task;
          }),
        }));
      },
      
      // ========== HÁBITOS ==========
      habits: [],
      
      addHabit: (habitData) => {
        const state = get();
        const maxHabitOrder = state.habits.reduce((max, h) => Math.max(max, h.sortOrder || 0), 0);
        const maxSequenceOrder = state.cycleSequences.reduce((max, sequence) => Math.max(max, sequence.displayOrder || 0), 0);
        const nextSortOrder = habitData.sortOrder ?? Math.max(maxHabitOrder, maxSequenceOrder) + 1;
        
        const areaForElement = habitData.areaId ? getAreaById(habitData.areaId) : undefined;
        const resolvedElementId = habitData.elementId ?? areaForElement?.elementId ?? 'terra';
        const newHabit: Habit = {
          id: crypto.randomUUID(),
          title: habitData.title || habitData.name || 'Novo Ciclo',
          name: habitData.name || habitData.title || 'Novo Ciclo',
          description: habitData.description || '',
          type: 'HABIT',
          lifecycleType: 'HABIT',
          areaId: habitData.areaId || 'sem-categoria',
          subareaId: habitData.subareaId ?? null,
          elementId: resolvedElementId,
          semanticType: habitData.sourceModule === 'modulo_treino' ? null : habitData.semanticType || 'VALUABLE',
          sourceModule: habitData.sourceModule,
          sourceRefId: habitData.sourceRefId,
          baseValue: habitData.baseValue ?? habitData.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints,
          effortLevel: habitData.effortLevel ?? 1,
          areaPrimaryId: habitData.areaPrimaryId ?? habitData.areaId ?? null,
          areaSecondaryId1: null, areaSecondaryId2: null,
          subareaPrimaryId: habitData.subareaId ?? null, subareaSecondaryId1: null, subareaSecondaryId2: null,
          actualTimeMinutes: null, lastStartedAt: null, displayOrder: nextSortOrder,
          semanticValueBackup: {
            plannedPoints: habitData.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints,
            plannedTimeMinutes: habitData.plannedTimeMinutes ?? 0,
          },
          semanticStructuralBackup: null,
          plannedTimeMinutes: habitData.plannedTimeMinutes ?? 0,
          plannedPoints: habitData.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints,
          recurrenceType: habitData.recurrenceType || 'DAILY',
          recurrenceConfig: habitData.recurrenceConfig && Object.keys(habitData.recurrenceConfig).length
            ? habitData.recurrenceConfig
            : defaultRecurrenceConfig(habitData.recurrenceType ?? 'DAILY', habitData.startDate ? new Date(habitData.startDate) : new Date()),
          startDate: habitData.startDate ? new Date(habitData.startDate) : new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
          streak: 0,
          longestStreak: 0,
          lastCompletedAt: null,
          completions: [],
          parentId: habitData.parentId || null,
          children: [],
          isAggregator: false,
          aggregatedScore: 0,
          isCompleted: false,
          childHabits: [],
          isInProgress: false,
          elapsedSeconds: 0,
          sortOrder: nextSortOrder,
          isExpanded: false,
          controlledBySequenceId: null,
        };
        const canonicalHabit: Action = { ...newHabit, parentId: null, lifecycleType: 'HABIT', semanticType: null, children: [] };
        set((state) => ({ actions: [...state.actions, canonicalHabit], habits: [...state.habits, newHabit] }));
        return newHabit;
      },
      
      configureHabitDailyTracking: (habitId, config) => {
        const habit = get().habits.find(item => item.id === habitId);
        if (!habit || habit.sourceModule === 'modulo_treino') throw new Error('Este ciclo não aceita contador manual.');
        const validated = validateDailyTracking(config);
        if (habit.dailyEntries?.some(entry => entry.unit !== validated.unit)) throw new Error('Mantenha a unidade dos registros existentes. Para outra unidade, use outro ciclo.');
        get().updateHabit(habitId, { dailyTracking: validated });
      },
      recordHabitQuantity: (habitId, date) => {
        const habit = get().habits.find(item => item.id === habitId);
        if (!habit?.dailyTracking || habit.sourceModule === 'modulo_treino') throw new Error('Configure o contador deste ciclo primeiro.');
        const config = validateDailyTracking(habit.dailyTracking);
        const entry = { id: crypto.randomUUID(), dateKey: dailyDateKey(date), quantity: config.step, unit: config.unit, recordedAt: new Date().toISOString() };
        get().updateHabit(habitId, { dailyEntries: [...(habit.dailyEntries ?? []), entry] });
        return entry.id;
      },
      removeHabitQuantity: (habitId, entryId) => {
        const habit = get().habits.find(item => item.id === habitId);
        if (!habit || habit.sourceModule === 'modulo_treino') return;
        get().updateHabit(habitId, { dailyEntries: (habit.dailyEntries ?? []).filter(entry => entry.id !== entryId) });
      },

      updateHabit: (habitId, updates) => {
        set((state) => ({
          actions: state.actions.map((action) => action.id === habitId ? { ...action, ...updates, updatedAt: new Date() } : action),
          habits: state.habits.map((habit) =>
            habit.id === habitId
              ? syncHabitSemanticBackups({ ...habit, ...updates, updatedAt: new Date() })
              : habit
          ),
        }));
      },
      
      deleteHabit: (habitId) => {
        set((state) => {
          const rootHabit = state.habits.find((habit) => habit.id === habitId);
          if (!rootHabit) return state;

          const idsToRemove = new Set(collectHabitIdsDeep(rootHabit));
          const nextMemberships = state.sequenceMemberships.filter(
            (membership) => !idsToRemove.has(membership.habitId)
          );
          const normalized = normalizeSequenceState(state.cycleSequences, nextMemberships);

          return {
            habits: state.habits.filter((habit) => habit.id !== habitId),
            sequenceMemberships: normalized.memberships,
            cycleSequences: normalized.sequences,
          };
        });
      },
      
      completeHabit: (habitId, timeSpentMinutes, completionDate, metadata) => {
        return get().completeHabitChild(habitId, timeSpentMinutes, completionDate ?? new Date(), metadata);
      },

      uncompleteHabit: (habitId, completionDate) => {
        // Reutiliza as mesmas regras de desmarcar de subitens,
        // inclusive para agregadores e descendentes no dia selecionado.
        get().uncompleteHabitChild(habitId, completionDate);
      },

      duplicateHabit: (habitId) => {
        const state = get();
        const habitToDuplicate = state.habits.find((h) => h.id === habitId);
        if (!habitToDuplicate) throw new Error('Habit not found');

        // Clone recursively including all childHabits
        const cloneHabits = (habits: Habit[]): Habit[] => {
          return habits.map(habit => ({
            ...habit,
            id: crypto.randomUUID(),
            createdAt: new Date(),
            updatedAt: new Date(),
            completions: [],
            dailyEntries: [],
            lastCompletedAt: null,
            streak: 0,
            longestStreak: 0,
            isCompleted: false,
            // Cópia passa a valer a partir do momento em que foi criada.
            startDate: new Date(),
            isInProgress: false,
            elapsedSeconds: 0,
            childHabits: habit.childHabits.length > 0 ? cloneHabits(habit.childHabits) : [],
            controlledBySequenceId: null,
          }));
        };

        const duplicatedHabit: Habit = {
          ...habitToDuplicate,
          id: crypto.randomUUID(),
          name: `${habitToDuplicate.name} (cópia)`,
          title: `${habitToDuplicate.title} (cópia)`,
          createdAt: new Date(),
          updatedAt: new Date(),
          completions: [],
          dailyEntries: [],
          lastCompletedAt: null,
          streak: 0,
          longestStreak: 0,
          isCompleted: false,
          // Cópia passa a valer a partir do momento em que foi criada.
          startDate: new Date(),
          isInProgress: false,
          elapsedSeconds: 0,
          semanticType: habitToDuplicate.semanticType || 'VALUABLE',
          semanticValueBackup: habitToDuplicate.semanticValueBackup || {
            plannedPoints: habitToDuplicate.plannedPoints,
            plannedTimeMinutes: habitToDuplicate.plannedTimeMinutes,
          },
          semanticStructuralBackup: habitToDuplicate.semanticStructuralBackup || null,
          childHabits: habitToDuplicate.childHabits.length > 0 ? cloneHabits(habitToDuplicate.childHabits) : [],
          controlledBySequenceId: null,
        };

        set((state) => ({
          habits: [...state.habits, duplicatedHabit],
        }));

        return duplicatedHabit;
      },

      moveHabitUp: (habitId) => {
        set((state) => ({
          habits: moveNodeUp(state.habits, habitId),
        }));
      },
      
      moveHabitDown: (habitId) => {
        set((state) => ({
          habits: moveNodeDown(state.habits, habitId),
        }));
      },

      reorderHabits: (orderedHabitIds) => {
        set((state) => {
          const orderMap = new Map<string, number>();
          orderedHabitIds.forEach((id, index) => {
            orderMap.set(id, index + 1);
          });

          return {
            habits: state.habits.map((habit) => {
              const nextOrder = orderMap.get(habit.id);
              return nextOrder != null
                ? { ...habit, sortOrder: nextOrder }
                : habit;
            }),
          };
        });
      },

      addHabitChild: (parentHabitId, habitData) => {
        const state = get();
        const findHabitById = (habits: Habit[], id: string): Habit | null => {
          for (const habit of habits) {
            if (habit.id === id) return habit;
            if (habit.childHabits.length > 0) {
              const found = findHabitById(habit.childHabits, id);
              if (found) return found;
            }
          }
          return null;
        };

        const parentHabit = findHabitById(state.habits, parentHabitId);
        const siblingHabits = parentHabit ? parentHabit.childHabits : [];
        const nextSortOrder = calculateNextSortOrder(siblingHabits);

        const resolvedAreaId = habitData.areaId ?? parentHabit?.areaId ?? 'sem-categoria';
        const allKnownAreas = [...AREAS, ...state.customAreas];
        const allKnownSubareas = [
          ...allKnownAreas.flatMap((area) => area.subareas || []),
          ...Object.values(state.customSubareas).flat(),
        ];
        const areaForElement = allKnownAreas.find((area) => area.id === resolvedAreaId);
        const requestedSubareaId = habitData.subareaId
          ?? (resolvedAreaId === parentHabit?.areaId ? parentHabit?.subareaId : null)
          ?? null;
        const subareaForArea = requestedSubareaId
          ? allKnownSubareas.find((subarea) => subarea.id === requestedSubareaId && subarea.parentId === resolvedAreaId)
          : undefined;
        const resolvedSubareaId = subareaForArea?.id ?? null;
        const resolvedElementId = habitData.elementId
          ?? areaForElement?.elementId
          ?? parentHabit?.elementId
          ?? 'terra';

        const newHabit: Habit = {
          id: crypto.randomUUID(),
          title: habitData.title || habitData.name || 'Novo Subciclo',
          name: habitData.name || habitData.title || 'Novo Subciclo',
          description: habitData.description || '',
          type: 'HABIT',
          lifecycleType: 'HABIT',
          areaId: resolvedAreaId,
          subareaId: resolvedSubareaId,
          elementId: resolvedElementId,
          semanticType: habitData.semanticType || 'VALUABLE',
          semanticValueBackup: {
            plannedPoints: habitData.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints,
            plannedTimeMinutes: habitData.plannedTimeMinutes ?? 0,
          },
          semanticStructuralBackup: null,
          plannedTimeMinutes: habitData.plannedTimeMinutes ?? 0,
          plannedPoints: habitData.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints,
          baseValue: habitData.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints,
          effortLevel: 1,
          actualTimeMinutes: null,
          areaPrimaryId: resolvedAreaId,
          areaSecondaryId1: null,
          areaSecondaryId2: null,
          subareaPrimaryId: resolvedSubareaId,
          subareaSecondaryId1: null,
          subareaSecondaryId2: null,
          lastStartedAt: null,
          displayOrder: nextSortOrder,
          recurrenceType: habitData.recurrenceType || parentHabit?.recurrenceType || 'DAILY',
          recurrenceConfig: habitData.recurrenceConfig || parentHabit?.recurrenceConfig || {},
          startDate: habitData.startDate
            ? new Date(habitData.startDate)
            : (parentHabit?.startDate ? new Date(parentHabit.startDate) : new Date()),
          createdAt: new Date(),
          updatedAt: new Date(),
          streak: 0,
          longestStreak: 0,
          lastCompletedAt: null,
          completions: [],
          parentId: parentHabitId,
          children: [],
          isAggregator: false,
          aggregatedScore: 0,
          isCompleted: false,
          childHabits: [],
          isInProgress: false,
          elapsedSeconds: 0,
          sortOrder: habitData.sortOrder ?? nextSortOrder,
          isExpanded: false,
          controlledBySequenceId: null,
        };

        const addChildRecursively = (habits: Habit[]): Habit[] => {
          return habits.map((habit) => {
            if (habit.id === parentHabitId) {
              const isFirstChild = habit.childHabits.length === 0;
              return {
                ...habit,
                childHabits: [...habit.childHabits, newHabit],
                isAggregator: true,
                 semanticValueBackup: {
                   plannedPoints: isFirstChild 
                     ? (habit.plannedPoints ?? habit.semanticValueBackup?.plannedPoints ?? DEFAULT_SCORES.CICLO.plannedPoints)
                     : habit.semanticValueBackup?.plannedPoints ?? habit.plannedPoints,
                   plannedTimeMinutes: habit.semanticValueBackup?.plannedTimeMinutes ?? habit.plannedTimeMinutes,
                 },
                 plannedPoints: 0,
              };
            }
            if (habit.childHabits.length > 0) {
              return {
                ...habit,
                childHabits: addChildRecursively(habit.childHabits),
              };
            }
            return habit;
          });
        };

        const canonicalChild: Action = { ...newHabit, parentId: parentHabitId, lifecycleType: null, semanticType: newHabit.semanticType === 'structural' ? 'VALUELESS' : newHabit.semanticType === 'text' ? 'NOTE' : 'VALUABLE', children: [] };
        set((current) => ({ actions: [...current.actions, canonicalChild], habits: addChildRecursively(current.habits) }));

        get().calculateHabitAggregation(parentHabitId);
      },

      updateHabitChild: (habitId, updates) => {
        const currentState = get();
        const allKnownAreas = [...AREAS, ...currentState.customAreas];
        const allKnownSubareas = [
          ...allKnownAreas.flatMap((area) => area.subareas || []),
          ...Object.values(currentState.customSubareas).flat(),
        ];
        const findParentId = (habits: Habit[], targetId: string): string | null => {
          for (const habit of habits) {
            if (habit.childHabits.some((child) => child.id === targetId)) {
              return habit.id;
            }
            if (habit.childHabits.length > 0) {
              const parentId = findParentId(habit.childHabits, targetId);
              if (parentId) return parentId;
            }
          }
          return null;
        };

        const parentId = findParentId(get().habits, habitId);

        const updateRecursively = (habits: Habit[]): Habit[] => {
          return habits.map((habit) => {
            if (habit.id === habitId) {
              const merged = { ...habit, ...updates, updatedAt: new Date() };
              const semanticType = String(merged.semanticType ?? 'VALUABLE').toUpperCase();
              const isNote = semanticType === 'NOTE' || semanticType === 'TEXT';
              const resolvedAreaId = isNote ? 'sem-categoria' : merged.areaId || 'sem-categoria';
              const requestedSubareaId = isNote ? null : merged.subareaId || null;
              const resolvedSubareaId = requestedSubareaId
                && allKnownSubareas.some((subarea) => subarea.id === requestedSubareaId && subarea.parentId === resolvedAreaId)
                ? requestedSubareaId
                : null;
              const resolvedArea = allKnownAreas.find((area) => area.id === resolvedAreaId);
              return syncHabitSemanticBackups({
                ...merged,
                areaId: resolvedAreaId,
                subareaId: resolvedSubareaId,
                areaPrimaryId: resolvedAreaId,
                subareaPrimaryId: resolvedSubareaId,
                elementId: resolvedArea?.elementId ?? merged.elementId,
                plannedPoints: isNote ? 0 : merged.plannedPoints,
                baseValue: isNote ? 0 : merged.baseValue,
                plannedTimeMinutes: isNote ? 0 : merged.plannedTimeMinutes,
              });
            }
            if (habit.childHabits.length > 0) {
              return {
                ...habit,
                childHabits: updateRecursively(habit.childHabits),
              };
            }
            return habit;
          });
        };

        set((current) => ({
          habits: updateRecursively(current.habits),
        }));

        if (parentId) {
          get().calculateHabitAggregation(parentId);
        }
      },

      deleteHabitChild: (habitId) => {
        const findParentId = (habits: Habit[], targetId: string): string | null => {
          for (const habit of habits) {
            if (habit.childHabits.some((child) => child.id === targetId)) {
              return habit.id;
            }
            if (habit.childHabits.length > 0) {
              const parentId = findParentId(habit.childHabits, targetId);
              if (parentId) return parentId;
            }
          }
          return null;
        };

        const parentId = findParentId(get().habits, habitId);

        const deleteRecursively = (habits: Habit[]): Habit[] => {
          return habits
            .filter((habit) => habit.id !== habitId)
            .map((habit) => ({
              ...habit,
              childHabits: deleteRecursively(habit.childHabits),
            }));
        };

        set((current) => {
          const targetHabit = findHabitByIdDeep(current.habits, habitId);
          const idsToRemove = new Set(targetHabit ? collectHabitIdsDeep(targetHabit) : [habitId]);
          const nextMemberships = current.sequenceMemberships.filter(
            (membership) => !idsToRemove.has(membership.habitId)
          );
          const normalized = normalizeSequenceState(current.cycleSequences, nextMemberships);

          return {
            habits: deleteRecursively(current.habits),
            sequenceMemberships: normalized.memberships,
            cycleSequences: normalized.sequences,
          };
        });

        if (parentId) {
          get().calculateHabitAggregation(parentId);
        }
      },

      completeHabitChild: (habitId, timeSpentMinutes, completionDate, metadata) => {
        const state = get();
        const previousTotalScore = state.user.totalScore;
        const completionAt = completionDate ? new Date(completionDate) : new Date();

        const findHabitById = (habits: Habit[], id: string): Habit | null => {
          for (const habit of habits) {
            if (habit.id === id) return habit;
            if (habit.childHabits.length > 0) {
              const found = findHabitById(habit.childHabits, id);
              if (found) return found;
            }
          }
          return null;
        };

        const findParentId = (habits: Habit[], targetId: string): string | null => {
          for (const habit of habits) {
            if (habit.childHabits.some((child) => child.id === targetId)) {
              return habit.id;
            }
            if (habit.childHabits.length > 0) {
              const parentId = findParentId(habit.childHabits, targetId);
              if (parentId) return parentId;
            }
          }
          return null;
        };

        const isCompletedOnDateOrPredicted = (habit: Habit, predictedIds: Set<string>) => {
          return predictedIds.has(habit.id) || isHabitCompletedOnDate(habit, completionAt);
        };

        const areAllDescendantsCompleted = (habit: Habit, predictedIds: Set<string>): boolean => {
          if (habit.childHabits.length === 0) {
            return isCompletedOnDateOrPredicted(habit, predictedIds);
          }

          return habit.childHabits.every((child) => areAllDescendantsCompleted(child, predictedIds));
        };

        const collectDescendantIds = (habit: Habit): string[] => {
          return habit.childHabits.flatMap((child) => [child.id, ...collectDescendantIds(child)]);
        };

        const countCompletedDescendantsOnDate = (habit: Habit): number => {
          return habit.childHabits.reduce((count, child) => {
            const ownCount = isHabitCompletedOnDate(child, completionAt) ? 1 : 0;
            return count + ownCount + countCompletedDescendantsOnDate(child);
          }, 0);
        };

        const targetHabit = findHabitById(state.habits, habitId);
        if (!targetHabit || isHabitCompletedOnDate(targetHabit, completionAt)) {
          return 0;
        }

        const targetPlannedScore = calculateHabitPlannedScore(targetHabit);
        const targetExecutedScore = calculateHabitExecutedScore(targetHabit, timeSpentMinutes);

        // Case A (doc): parent with no descendants completed on this date auto-completes all descendants.
        const targetHasDescendants = targetHabit.childHabits.length > 0;
        const completedDescendantsCount = countCompletedDescendantsOnDate(targetHabit);
        const shouldAutocompleteDescendants = targetHasDescendants && completedDescendantsCount === 0;
        const descendantIdsToComplete = shouldAutocompleteDescendants
          ? new Set(collectDescendantIds(targetHabit))
          : new Set<string>();

        // Upward propagation: if a parent has all descendants completed on the same date,
        // it is auto-marked as completed (status only).
        const parentIdsToComplete = new Set<string>();
        const predictedCompletedIds = new Set<string>([habitId]);
        descendantIdsToComplete.forEach((id) => predictedCompletedIds.add(id));
        let currentId: string | null = habitId;
        while (currentId) {
          const parentId = findParentId(state.habits, currentId);
          if (!parentId) break;

          const parentHabit = findHabitById(state.habits, parentId);
          if (!parentHabit) break;

          if (areAllDescendantsCompleted(parentHabit, predictedCompletedIds)) {
            parentIdsToComplete.add(parentId);
            predictedCompletedIds.add(parentId);
            currentId = parentId;
          } else {
            break;
          }
        }

        const completion: HabitCompletion = {
          id: crypto.randomUUID(),
          habitId,
          completionDate: completionAt,
          dateKey: completionDateKey(completionAt),
          timeSpentMinutes,
          // Score ledger fields: used to keep cross-device/user progress deterministic.
          scoreEarned: targetExecutedScore,
          plannedScoreAtCompletion: targetPlannedScore,
          executedScore: targetExecutedScore,
          actualEffortLevel: 1,
          formulaVersion: 'habit-v1',
          xpAwarded: Number.isFinite(targetExecutedScore) ? targetExecutedScore : 0,
          xpElementId: targetHabit.elementId,
          xpRuleset: 'cycle-xp-v1',
          // Faísca de Fogo (02-Motor §8.1; Matheus, 01/12/2026): every completion also lights Fogo.
          ...(Number.isFinite(targetExecutedScore) && targetExecutedScore > 0 ? { fireSpark: fireSparkOf(targetExecutedScore) } : {}),
          startedAtCycleSeconds: metadata?.startedAtCycleSeconds,
          endedAtCycleSeconds: metadata?.endedAtCycleSeconds,
        };

        const completeRecursively = (habits: Habit[]): Habit[] => {
          return habits.map((habit) => {
            const updatedChildren = habit.childHabits.length > 0
              ? completeRecursively(habit.childHabits)
              : habit.childHabits;

            const baseHabit = habit.childHabits.length > 0
              ? { ...habit, childHabits: updatedChildren }
              : habit;

            const shouldAddTargetCompletion = habit.id === habitId;
            const shouldAutoCompleteDescendant =
              descendantIdsToComplete.has(habit.id) && !isHabitCompletedOnDate(baseHabit, completionAt);
            const shouldAutoCompleteParent =
              parentIdsToComplete.has(habit.id) && !isHabitCompletedOnDate(baseHabit, completionAt);

            if (shouldAddTargetCompletion || shouldAutoCompleteDescendant || shouldAutoCompleteParent) {
              const completionToApply: HabitCompletion = shouldAddTargetCompletion
                ? completion
                : {
                    id: crypto.randomUUID(),
                    habitId: habit.id,
                    completionDate: completionAt,
                    dateKey: completionDateKey(completionAt),
                    timeSpentMinutes: 0,
                    scoreEarned: 0,
                    // Cascaded leaves receive their existing zero-minute score; parents only aggregate.
                    xpAwarded: shouldAutoCompleteDescendant ? calculateHabitExecutedScore(habit, 0) : 0,
                    xpElementId: habit.elementId,
                    xpRuleset: 'cycle-xp-v1',
                    ...(shouldAutoCompleteDescendant && calculateHabitExecutedScore(habit, 0) > 0 ? { fireSpark: fireSparkOf(calculateHabitExecutedScore(habit, 0)) } : {}),
                  };
              const updatedCompletions = [...baseHabit.completions, completionToApply];
              const streakData = getScheduledStreak(state, baseHabit, updatedCompletions);
              return {
                ...baseHabit,
                completions: updatedCompletions,
                lastCompletedAt: streakData.lastCompletedAt,
                streak: streakData.streak,
                longestStreak: Math.max(streakData.longestStreak, baseHabit.longestStreak || 0),
                isInProgress: shouldAddTargetCompletion ? false : baseHabit.isInProgress,
                elapsedSeconds: shouldAddTargetCompletion ? 0 : baseHabit.elapsedSeconds,
              };
            }

            return baseHabit;
          });
        };

        set((current) => {
          const habits = completeRecursively(current.habits);
          return { habits, user: applyCycleXpDelta(current.user, current.habits, habits) };
        });

        // Sequencia: marca o item do dia como concluido e so avanca visualmente no proximo dia disponivel.
        const latestState = get();
        const membership = latestState.sequenceMemberships.find((item) => item.habitId === habitId);
        if (membership) {
          const sequence = latestState.cycleSequences.find((item) => item.id === membership.sequenceId);
          if (sequence && sequence.isActive) {
            const sameDayCompleted = sequence.lastCompletedDate
              ? isSameDay(sequence.lastCompletedDate, completionAt)
              : false;

            const members = latestState.sequenceMemberships
              .filter((item) => item.sequenceId === sequence.id)
              .sort((a, b) => a.position - b.position);

            if (members.length > 0) {
              const effectivePosition = getSequencePositionForDate(sequence, members.length, completionAt);

              if (!sameDayCompleted && membership.position === effectivePosition) {
                set((current) => ({
                  cycleSequences: current.cycleSequences.map((item) =>
                    item.id === sequence.id
                      ? {
                          ...item,
                          // Mantem a posicao no item concluido do dia.
                          // O avanço para o proximo item é calculado por data.
                          currentPosition: effectivePosition,
                          lastCompletedDate: new Date(completionAt),
                          updatedAt: new Date(),
                        }
                      : item
                  ),
                }));
              }
            }
          }
        }

        get().recomputeUserProgress();
        const updatedTotalScore = get().user.totalScore;
        const awardedScore = Math.max(0, updatedTotalScore - previousTotalScore);

        return awardedScore;
      },

      uncompleteHabitChild: (habitId, completionDate) => {
        const targetDate = new Date(completionDate).toDateString();
        let didUncomplete = false;
        const isCompletedOnTargetDate = (habit: Habit) =>
          habit.completions.some(
            (c) => completionDay(c).toDateString() === targetDate
          );

        const areAllDescendantsCompletedOnTargetDate = (habit: Habit): boolean => {
          if (habit.childHabits.length === 0) {
            return isCompletedOnTargetDate(habit);
          }
          return habit.childHabits.every((child) => areAllDescendantsCompletedOnTargetDate(child));
        };

        const uncompleteHabitAndDescendants = (habit: Habit): { habit: Habit; removedScore: number } => {
          const removedCompletions = habit.completions.filter(
            (c) => completionDay(c).toDateString() === targetDate
          );
          const remainingCompletions = habit.completions.filter(
            (c) => completionDay(c).toDateString() !== targetDate
          );
          const removedScore = removedCompletions.reduce(
            (sum, c) => sum + (c.scoreEarned ?? habit.plannedPoints),
            0
          );

          const streakData = getScheduledStreak(get(), habit, remainingCompletions);

          const shouldUncompleteDescendants =
            habit.childHabits.length > 0 && areAllDescendantsCompletedOnTargetDate(habit);

          let totalRemoved = removedScore;
          const updatedChildren = shouldUncompleteDescendants
            ? habit.childHabits.map((child) => {
                const result = uncompleteHabitAndDescendants(child);
                totalRemoved += result.removedScore;
                return result.habit;
              })
            : habit.childHabits;

          return {
            habit: {
              ...habit,
              completions: remainingCompletions,
              lastCompletedAt: streakData.lastCompletedAt,
              streak: streakData.streak,
              longestStreak: Math.max(streakData.longestStreak, habit.longestStreak || 0),
              updatedAt: new Date(),
              childHabits: updatedChildren,
            },
            removedScore: totalRemoved,
          };
        };

        const uncompleteRecursively = (habits: Habit[]): { habits: Habit[]; removedScore: number; found: boolean } => {
          let removedScore = 0;
          let found = false;

          const updatedHabits = habits.map((habit) => {
            if (habit.id === habitId) {
              const result = uncompleteHabitAndDescendants(habit);
              removedScore += result.removedScore;
              found = true;
              return result.habit;
            }

            if (habit.childHabits.length > 0) {
              const result = uncompleteRecursively(habit.childHabits);
              if (result.found) {
                const parentRemovedCompletions = habit.completions.filter(
                  (c) => completionDay(c).toDateString() === targetDate
                );
                const parentRemainingCompletions = habit.completions.filter(
                  (c) => completionDay(c).toDateString() !== targetDate
                );
                const parentRemovedScore = parentRemovedCompletions.reduce(
                  (sum, c) => sum + (c.scoreEarned ?? habit.plannedPoints),
                  0
                );
                const parentStreakData = getScheduledStreak(get(), habit, parentRemainingCompletions);

                removedScore += result.removedScore + parentRemovedScore;
                found = true;
                return {
                  ...habit,
                  completions: parentRemainingCompletions,
                  lastCompletedAt: parentStreakData.lastCompletedAt,
                  streak: parentStreakData.streak,
                  longestStreak: Math.max(parentStreakData.longestStreak, habit.longestStreak || 0),
                  updatedAt: new Date(),
                  childHabits: result.habits,
                };
              }
            }

            return habit;
          });

          return { habits: updatedHabits, removedScore, found };
        };

        set((current) => {
          const result = uncompleteRecursively(current.habits);
          if (!result.found) {
            return current;
          }

          didUncomplete = true;

          return {
            ...current,
            habits: result.habits,
            user: applyCycleXpDelta(current.user, current.habits, result.habits),
          };
        });

        // Se o item da sequencia foi desmarcado no mesmo dia da conclusao da sequencia,
        // remove a trava diaria para manter a simetria com o complete.
        if (didUncomplete) {
          const latest = get();
          const membership = latest.sequenceMemberships.find((item) => item.habitId === habitId);

          if (membership) {
            const sequence = latest.cycleSequences.find((item) => item.id === membership.sequenceId);

            if (sequence?.lastCompletedDate && isSameDay(sequence.lastCompletedDate, completionDate)) {
              const members = latest.sequenceMemberships
                .filter((item) => item.sequenceId === sequence.id)
                .sort((a, b) => a.position - b.position);

              const effectivePosition = getSequencePositionForDate(sequence, members.length, completionDate);

              if (membership.position === effectivePosition) {
                set((current) => ({
                  cycleSequences: current.cycleSequences.map((item) =>
                    item.id === sequence.id
                      ? {
                          ...item,
                          lastCompletedDate: null,
                          updatedAt: new Date(),
                        }
                      : item
                  ),
                }));
              }
            }
          }
        }

        get().recomputeUserProgress();
      },

      toggleHabitChildExpansion: (habitId) => {
        const toggleRecursively = (habits: Habit[]): Habit[] => {
          return habits.map((habit) => {
            if (habit.id === habitId) {
              return { ...habit, isExpanded: !habit.isExpanded };
            }
            if (habit.childHabits.length > 0) {
              return {
                ...habit,
                childHabits: toggleRecursively(habit.childHabits),
              };
            }
            return habit;
          });
        };

        set((current) => ({
          habits: toggleRecursively(current.habits),
        }));
      },

      moveHabitChildUp: (habitId) => {
        const reorderRecursively = (habits: Habit[]): Habit[] => {
          const index = habits.findIndex((habit) => habit.id === habitId);
          if (index === -1) {
            return habits.map((habit) => ({
              ...habit,
              childHabits: reorderRecursively(habit.childHabits),
            }));
          }

          const sorted = [...habits].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          const sortedIndex = sorted.findIndex((habit) => habit.id === habitId);
          if (sortedIndex <= 0) return habits;

          const current = sorted[sortedIndex];
          const previous = sorted[sortedIndex - 1];
          const currentOrder = current.sortOrder ?? sortedIndex + 1;
          const previousOrder = previous.sortOrder ?? sortedIndex;

          return sorted.map((habit) => {
            if (habit.id === current.id) return { ...habit, sortOrder: previousOrder };
            if (habit.id === previous.id) return { ...habit, sortOrder: currentOrder };
            return habit;
          });
        };

        set((current) => ({
          habits: reorderRecursively(current.habits),
        }));
      },

      moveHabitChildDown: (habitId) => {
        const reorderRecursively = (habits: Habit[]): Habit[] => {
          const index = habits.findIndex((habit) => habit.id === habitId);
          if (index === -1) {
            return habits.map((habit) => ({
              ...habit,
              childHabits: reorderRecursively(habit.childHabits),
            }));
          }

          const sorted = [...habits].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          const sortedIndex = sorted.findIndex((habit) => habit.id === habitId);
          if (sortedIndex === -1 || sortedIndex >= sorted.length - 1) return habits;

          const current = sorted[sortedIndex];
          const next = sorted[sortedIndex + 1];
          const currentOrder = current.sortOrder ?? sortedIndex + 1;
          const nextOrder = next.sortOrder ?? sortedIndex + 2;

          return sorted.map((habit) => {
            if (habit.id === current.id) return { ...habit, sortOrder: nextOrder };
            if (habit.id === next.id) return { ...habit, sortOrder: currentOrder };
            return habit;
          });
        };

        set((current) => ({
          habits: reorderRecursively(current.habits),
        }));
      },

      reorderHabitChildren: (parentHabitId, orderedChildHabitIds) => {
        const normalizeSort = (items: Habit[]): Habit[] => {
          return items.map((item, index) => ({ ...item, sortOrder: index + 1 }));
        };

        const reorderChildren = (items: Habit[]): Habit[] => {
          return items.map((habit) => {
            if (habit.id === parentHabitId) {
              const byId = new Map(habit.childHabits.map((child) => [child.id, child]));
              const seen = new Set<string>();

              const ordered = orderedChildHabitIds
                .map((id) => {
                  const child = byId.get(id);
                  if (!child) return null;
                  seen.add(id);
                  return child;
                })
                .filter((child): child is Habit => child !== null);

              habit.childHabits.forEach((child) => {
                if (!seen.has(child.id)) ordered.push(child);
              });

              return {
                ...habit,
                childHabits: normalizeSort(ordered),
                updatedAt: new Date(),
              };
            }

            if (habit.childHabits.length === 0) return habit;
            return {
              ...habit,
              childHabits: reorderChildren(habit.childHabits),
            };
          });
        };

        set((current) => ({
          habits: reorderChildren(current.habits),
        }));
      },

      promoteHabitChildLevel: (habitId) => {
        const normalizeSort = (items: Habit[]): Habit[] => {
          return items.map((item, index) => ({ ...item, sortOrder: index + 1 }));
        };

        const findParentInfo = (
          items: Habit[],
          targetId: string,
          parentId: string | null = null,
          grandParentId: string | null = null
        ): { parentId: string | null; grandParentId: string | null } | null => {
          for (const item of items) {
            if (item.id === targetId) {
              return { parentId, grandParentId };
            }

            if (item.childHabits.length > 0) {
              const found = findParentInfo(item.childHabits, targetId, item.id, parentId);
              if (found) return found;
            }
          }

          return null;
        };

        const extractFromParent = (
          items: Habit[],
          parentId: string,
          targetId: string
        ): { nextItems: Habit[]; extracted: Habit | null } => {
          let extracted: Habit | null = null;

          const walk = (nodes: Habit[]): Habit[] => {
            return nodes.map((node) => {
              if (node.id === parentId) {
                const remaining = node.childHabits.filter((child) => {
                  if (child.id === targetId) {
                    extracted = child;
                    return false;
                  }
                  return true;
                });

                return {
                  ...node,
                  childHabits: normalizeSort(remaining),
                  updatedAt: new Date(),
                };
              }

              if (node.childHabits.length === 0) return node;
              return {
                ...node,
                childHabits: walk(node.childHabits),
              };
            });
          };

          return { nextItems: walk(items), extracted };
        };

        const insertAfterInSiblings = (
          siblings: Habit[],
          anchorId: string,
          moving: Habit,
          newParentId: string | null
        ): Habit[] => {
          const normalizedSiblings = [...siblings].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          const anchorIndex = normalizedSiblings.findIndex((item) => item.id === anchorId);
          if (anchorIndex < 0) return normalizeSort(normalizedSiblings);

          const movedItem: Habit = {
            ...moving,
            parentId: newParentId,
            updatedAt: new Date(),
          };

          const next = [...normalizedSiblings];
          next.splice(anchorIndex + 1, 0, movedItem);
          return normalizeSort(next);
        };

        set((current) => {
          const parentInfo = findParentInfo(current.habits, habitId);
          if (!parentInfo?.parentId) return current;

          const sourceParentId = parentInfo.parentId;
          const destinationParentId = parentInfo.grandParentId;

          const extractedResult = extractFromParent(current.habits, sourceParentId, habitId);
          const movingHabit = extractedResult.extracted;
          if (!movingHabit) return current;

          if (!destinationParentId) {
            const updatedRoot = insertAfterInSiblings(
              extractedResult.nextItems,
              sourceParentId,
              movingHabit,
              null
            );

            return { habits: updatedRoot };
          }

          const insertIntoGrandParent = (items: Habit[]): Habit[] => {
            return items.map((item) => {
              if (item.id === destinationParentId) {
                return {
                  ...item,
                  childHabits: insertAfterInSiblings(
                    item.childHabits,
                    sourceParentId,
                    movingHabit,
                    destinationParentId
                  ),
                  updatedAt: new Date(),
                };
              }

              if (item.childHabits.length === 0) return item;
              return {
                ...item,
                childHabits: insertIntoGrandParent(item.childHabits),
              };
            });
          };

          return {
            habits: insertIntoGrandParent(extractedResult.nextItems),
          };
        });
      },

      calculateHabitAggregation: (habitId) => {
        type HabitAggregation = {
          totalPoints: number;
          totalTime: number;
          areaTotals: Record<string, number>;
        };

        const aggregateHabits = (habits: Habit[]): HabitAggregation => {
          return habits.reduce(
            (acc: HabitAggregation, habit: Habit): HabitAggregation => {
              const semanticType = String(habit.semanticType ?? 'VALUABLE').toUpperCase();
              const isNote = semanticType === 'NOTE' || semanticType === 'TEXT';
              const isStructural = semanticType === 'VALUELESS' || semanticType === 'STRUCTURAL';
              const childAgg = !isNote && habit.childHabits.length > 0 ? aggregateHabits(habit.childHabits) : null;
              const value = isNote || (isStructural && !childAgg)
                ? 0
                : childAgg ? childAgg.totalPoints : habit.plannedPoints;
              const time = isNote || (isStructural && !childAgg)
                ? 0
                : childAgg ? childAgg.totalTime : habit.plannedTimeMinutes;

              const areaTotals = { ...acc.areaTotals };
              if (childAgg) {
                Object.entries(childAgg.areaTotals).forEach(([areaId, areaValue]: [string, number]) => {
                  areaTotals[areaId] = (areaTotals[areaId] || 0) + areaValue;
                });
              } else if (!isNote && !isStructural && habit.areaId && value > 0) {
                areaTotals[habit.areaId] = (areaTotals[habit.areaId] || 0) + value;
              }

              return {
                totalPoints: acc.totalPoints + value,
                totalTime: acc.totalTime + time,
                areaTotals,
              };
            },
            { totalPoints: 0, totalTime: 0, areaTotals: {} }
          );
        };

        set((current) => ({
          habits: current.habits.map((habit) => {
            const updateRecursively = (h: Habit): Habit => {
              if (h.id !== habitId && h.childHabits.length > 0) {
                return { ...h, childHabits: h.childHabits.map(updateRecursively) };
              }
              if (h.id !== habitId) return h;

              const aggregated = aggregateHabits(h.childHabits);
              const hasChildren = h.childHabits.length > 0;
              const topAreaEntry = (Object.entries(aggregated.areaTotals) as Array<[string, number]>)
                .sort((a, b) => b[1] - a[1])[0];
              const topAreaId = topAreaEntry ? topAreaEntry[0] : null;

              return {
                ...h,
                 plannedPoints: hasChildren 
                   ? (aggregated.totalPoints || 0) 
                   : (h.semanticValueBackup?.plannedPoints ?? h.plannedPoints),
                plannedTimeMinutes: hasChildren ? (aggregated.totalTime || 0) : h.plannedTimeMinutes,
                areaId: hasChildren ? topAreaId || 'sem-categoria' : h.areaId,
                areaPrimaryId: hasChildren ? topAreaId || 'sem-categoria' : h.areaPrimaryId,
                subareaId: hasChildren ? null : h.subareaId,
                subareaPrimaryId: hasChildren ? null : h.subareaPrimaryId,
                isAggregator: hasChildren,
              };
            };

            return updateRecursively(habit);
          }),
        }));
      },
      
      getHabitsForDate: (date) => {
        const { habits, cycleSequences, sequenceMemberships } = get();

        const standalone = habits.filter((habit) => {
          if (habit.controlledBySequenceId) return false;
          return habitMatchesDate(habit, date);
        });

        const sequenceHabits: Habit[] = [];
        cycleSequences
          .filter((sequence) => sequence.isActive)
          .forEach((sequence) => {
            if (!sequenceMatchesDate(sequence, date)) return;

            const members = sequenceMemberships
              .filter((membership) => membership.sequenceId === sequence.id)
              .sort((a, b) => a.position - b.position);

            if (members.length === 0) return;

            const displayPosition = getSequencePositionForDate(sequence, members.length, date);
            const currentMember = members[displayPosition];
            const currentHabit = findHabitByIdDeep(habits, currentMember.habitId);
            if (!currentHabit) return;
            if (!habitHasStartedByDate(currentHabit, date)) return;

            sequenceHabits.push(currentHabit);
          });

        return [...standalone, ...sequenceHabits];
      },

      // ========== SEQUENCIAS DE CICLOS ==========
      cycleSequences: [],
      sequenceMemberships: [],
      commitments: [],

      addCommitment: (input) => {
        const now = new Date();
        const commitment: Commitment = {
          id: crypto.randomUUID(),
          title: input.title.trim() || 'Novo compromisso',
          date: new Date(input.date),
          recurrence: input.recurrence ?? 'ONCE',
          ...(input.untilDate ? { untilDate: input.untilDate } : {}),
          ...(input.description ? { description: input.description } : {}),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ commitments: [...state.commitments, commitment] }));
        return commitment;
      },

      updateCommitment: (commitmentId, updates) => {
        set((state) => ({
          commitments: state.commitments.map((commitment) => commitment.id === commitmentId
            ? { ...commitment, ...updates, updatedAt: new Date() }
            : commitment),
        }));
      },

      deleteCommitment: (commitmentId) => {
        set((state) => ({ commitments: state.commitments.filter((commitment) => commitment.id !== commitmentId) }));
      },

      createRotationWithMembers: (input, members) => {
        const state = get();
        const existing = state.cycleSequences.find((item) => item.id === input.sourceRefId ||
          (item.sourceModule === 'modulo_treino' && item.sourceRefId === input.sourceRefId));
        if (existing?.isActive && !input.replaceMembers) return existing;
        if (!input.name.trim() || members.length < 2 || new Set(members.map((item) => item.sourceRefId)).size !== members.length) throw new Error('Escolha ao menos dois treinos diferentes.');
        const days = [...new Set(input.daysOfWeek)].sort((a, b) => a - b);
        if (!days.length || days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error('Selecione dias válidos.');
        if (members.some((item) => item.sourceModule !== 'modulo_treino' || !item.sourceRefId || !item.title?.trim() || !item.areaId || !Number.isFinite(item.baseValue) || (item.baseValue ?? -1) < 0 || !Number.isInteger(item.effortLevel) || (item.effortLevel ?? 0) < 1 || (item.effortLevel ?? 0) > 5 || !Number.isFinite(item.plannedTimeMinutes) || (item.plannedTimeMinutes ?? -1) < 0)) throw new Error('Dados de treino inválidos.');
        const now = new Date();
        const displayOrder = Math.max(0, ...state.habits.map((item) => 'sortOrder' in item && typeof item.sortOrder === 'number' ? item.sortOrder : item.displayOrder ?? 0), ...state.cycleSequences.map((item) => item.displayOrder)) + 1;
        const rotation: CycleSequence = { id: existing?.id ?? input.sourceRefId, name: input.name.trim(), description: input.description,
          status: input.replaceMembers ? existing?.status ?? 'ACTIVE' : 'ACTIVE', memberRestriction: 'WORKOUT', templateIds: members.map((item) => item.sourceRefId!),
          sourceModule: 'modulo_treino', sourceRefId: input.sourceRefId, displayOrder,
          recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: days }, currentPosition: 0,
          lastCompletedDate: existing?.lastCompletedDate ?? null, isActive: input.replaceMembers ? existing?.isActive ?? true : true, createdAt: existing?.createdAt ?? now, updatedAt: now };
        if (input.replaceMembers && existing) {
          rotation.cursorDate = existing.cursorDate; rotation.recurrenceType = existing.recurrenceType;
          rotation.recurrenceConfig = structuredClone(existing.recurrenceConfig);
        }
        const priorMemberships = existing ? state.sequenceMemberships.filter((item) => item.sequenceId === existing.id) : [];
        if (!input.replaceMembers && priorMemberships.length && priorMemberships.length === members.length && priorMemberships.sort((a,b) => a.position-b.position).every((membership, index) =>
          findHabitByIdDeep(state.habits, membership.habitId)?.sourceRefId === members[index].sourceRefId)) {
          set((current) => ({ cycleSequences: current.cycleSequences.map((item) => item.id === rotation.id
            ? { ...rotation, currentPosition: item.currentPosition } : item) }));
          return get().cycleSequences.find((item) => item.id === rotation.id)!;
        }
        if (priorMemberships.length && !input.replaceMembers) throw new Error('A composição ativada difere do planejamento. Preserve os membros ou crie outra sequência.');
        const habits: Habit[] = members.map((data, index) => {
          const retained = priorMemberships.map((membership) => findHabitByIdDeep(state.habits, membership.habitId))
            .find((habit) => habit?.sourceRefId === data.sourceRefId);
          if (retained) return { ...retained, controlledBySequenceId: rotation.id, updatedAt: now };
          return Object.assign({
          ...data, id: crypto.randomUUID(), title: data.title!, name: data.title!, type: 'HABIT' as const,
          lifecycleType: 'HABIT' as const, semanticType: null, parentId: null, children: [], childHabits: [],
          isAggregator: false, aggregatedScore: 0, isCompleted: false, createdAt: now, updatedAt: now,
          areaId: data.areaId!, areaPrimaryId: data.areaPrimaryId ?? data.areaId!, areaSecondaryId1: null, areaSecondaryId2: null,
          subareaPrimaryId: null, subareaSecondaryId1: null, subareaSecondaryId2: null, elementId: 'terra' as const,
          baseValue: data.baseValue!, effortLevel: data.effortLevel!, plannedPoints: data.baseValue!, plannedTimeMinutes: data.plannedTimeMinutes!, actualTimeMinutes: null,
          recurrenceType: 'WEEKLY' as const, recurrenceConfig: { daysOfWeek: [...days] }, controlledBySequenceId: rotation.id,
          completions: [], streak: 0, longestStreak: 0, lastCompletedAt: null, isInProgress: false,
          elapsedSeconds: 0, lastStartedAt: null, isExpanded: false, displayOrder: displayOrder + index,
        }, { sortOrder: displayOrder + index, startDate: now });
        });
        const memberships: SequenceMembership[] = habits.map((habit, position) => {
          const previous = priorMemberships.find((member) => member.habitId === habit.id);
          return { id: previous?.id ?? crypto.randomUUID(), sequenceId: rotation.id, habitId: habit.id, position, addedAt: previous?.addedAt ?? now };
        });
        const removedIds = new Set(priorMemberships.filter((member) => !habits.some((habit) => habit.id === member.habitId)).map((member) => member.habitId));
        const previousCurrent = priorMemberships.find((member) => member.position === existing?.currentPosition);
        rotation.currentPosition = Math.max(0, memberships.findIndex((member) => member.habitId === previousCurrent?.habitId));
        if (existing) rotation.displayOrder = existing.displayOrder;
        set((current) => ({ cycleSequences: current.cycleSequences.some((item) => item.id === rotation.id)
          ? current.cycleSequences.map((item) => item.id === rotation.id ? rotation : item) : [...current.cycleSequences, rotation],
          habits: [...current.habits.map((habit) => habits.find((item) => item.id === habit.id) ??
            (removedIds.has(habit.id) ? { ...habit, controlledBySequenceId: null, updatedAt: now } : habit)),
            ...habits.filter((habit) => !current.habits.some((item) => item.id === habit.id))],
          actions: [...current.actions.map((action) => {
            const retained = habits.find((habit) => habit.id === action.id);
            return retained ? { ...action, controlledBySequenceId: rotation.id, updatedAt: now } :
              removedIds.has(action.id) ? { ...action, controlledBySequenceId: null, updatedAt: now } : action;
          }), ...habits.filter((habit) => !current.actions.some((action) => action.id === habit.id))],
          sequenceMemberships: [...current.sequenceMemberships.filter((member) => member.sequenceId !== rotation.id), ...memberships] }));
        return rotation;
      },

      createCycleSequence: (input) => {
        const now = input.startDate ? new Date(input.startDate) : new Date();
        const state = get();
        const maxHabitOrder = state.habits.reduce((max, h) => Math.max(max, h.sortOrder || 0), 0);
        const maxSequenceOrder = state.cycleSequences.reduce((max, sequence) => Math.max(max, sequence.displayOrder || 0), 0);
        const newSequence: CycleSequence = {
          status: 'ACTIVE', memberRestriction: input.memberRestriction ?? 'ANY',
          id: crypto.randomUUID(),
          name: input.name.trim() || 'Nova Sequencia',
          displayOrder: Math.max(maxHabitOrder, maxSequenceOrder) + 1,
          recurrenceType: input.recurrenceType ?? 'DAILY',
          recurrenceConfig: input.recurrenceConfig ?? {},
          currentPosition: 0,
          lastCompletedDate: null,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          cycleSequences: [...state.cycleSequences, newSequence],
        }));

        return newSequence;
      },

      updateCycleSequence: (sequenceId, updates) => {
        set((state) => ({
          cycleSequences: state.cycleSequences.map((sequence) =>
            sequence.id === sequenceId
              ? { ...sequence, ...updates, updatedAt: new Date() }
              : sequence
          ),
        }));
      },

      deleteCycleSequence: (sequenceId) => {
        set((state) => {
          const releasedHabitIds = new Set(
            state.sequenceMemberships
              .filter((membership) => membership.sequenceId === sequenceId)
              .map((membership) => membership.habitId)
          );

          const releaseHabitOwnership = (items: Habit[]): Habit[] => {
            return items.map((habit) => {
              const shouldRelease = releasedHabitIds.has(habit.id) || habit.controlledBySequenceId === sequenceId;
              const updatedChildren = habit.childHabits.length > 0
                ? releaseHabitOwnership(habit.childHabits)
                : habit.childHabits;

              return shouldRelease || updatedChildren !== habit.childHabits
                ? {
                    ...habit,
                    controlledBySequenceId: shouldRelease ? null : habit.controlledBySequenceId ?? null,
                    updatedAt: shouldRelease ? new Date() : habit.updatedAt,
                    childHabits: updatedChildren,
                  }
                : habit;
            });
          };

          return {
            cycleSequences: state.cycleSequences.filter((sequence) => sequence.id !== sequenceId),
            sequenceMemberships: state.sequenceMemberships.filter((membership) => membership.sequenceId !== sequenceId),
            habits: releaseHabitOwnership(state.habits),
            // Release the canonical projection too; recurrence settings are kept verbatim.
            actions: state.actions.map((action) => action.controlledBySequenceId === sequenceId || releasedHabitIds.has(action.id)
              ? { ...action, controlledBySequenceId: null, updatedAt: new Date() }
              : action),
          };
        });
      },

      reorderCycleSequences: (orderedSequenceIds) => {
        set((state) => {
          if (orderedSequenceIds.length === 0) return state;

          const byId = new Map(state.cycleSequences.map((sequence) => [sequence.id, sequence]));
          const seen = new Set<string>();

          const ordered = orderedSequenceIds
            .map((id) => {
              const sequence = byId.get(id);
              if (!sequence) return null;
              seen.add(id);
              return sequence;
            })
            .filter((sequence): sequence is CycleSequence => sequence !== null);

          // Mantem qualquer sequencia nao incluida no array ao final para resiliencia.
          state.cycleSequences.forEach((sequence) => {
            if (!seen.has(sequence.id)) ordered.push(sequence);
          });

          return {
            cycleSequences: ordered.map((sequence, index) => ({
              ...sequence,
              displayOrder: index + 1,
              updatedAt: new Date(),
            })),
          };
        });
      },

      toggleCycleSequenceActive: (sequenceId) => {
        set((state) => ({
          cycleSequences: state.cycleSequences.map((sequence) =>
            sequence.id === sequenceId
              ? {
                  ...sequence,
                  isActive: !sequence.isActive,
                  status: sequence.isActive ? 'PAUSED' : 'ACTIVE',
                  updatedAt: new Date(),
                }
              : sequence
          ),
        }));
      },

      moveHabitInSequence: (sequenceId, habitId, direction) => {
        set((state) => {
          const members = state.sequenceMemberships
            .filter((membership) => membership.sequenceId === sequenceId)
            .sort((a, b) => a.position - b.position);

          const index = members.findIndex((membership) => membership.habitId === habitId);
          if (index === -1) return state;

          const targetIndex = direction === 'up' ? index - 1 : index + 1;
          if (targetIndex < 0 || targetIndex >= members.length) return state;

          const reordered = [...members];
          const [moved] = reordered.splice(index, 1);
          reordered.splice(targetIndex, 0, moved);

          const updatedById = new Map<string, SequenceMembership>();
          reordered.forEach((membership, nextPosition) => {
            updatedById.set(membership.id, {
              ...membership,
              position: nextPosition,
            });
          });

          const nextMemberships = state.sequenceMemberships.map((membership) =>
            updatedById.get(membership.id) ?? membership
          );

          const nextSequences = state.cycleSequences.map((sequence) => {
            if (sequence.id !== sequenceId) return sequence;
            return {
              ...sequence,
              currentPosition: Math.min(sequence.currentPosition, reordered.length - 1),
              updatedAt: new Date(),
            };
          });

          return {
            sequenceMemberships: nextMemberships,
            cycleSequences: syncWorkoutSequenceOrder(nextSequences, nextMemberships, state.habits),
          };
        });
      },

      reorderHabitsInSequence: (sequenceId, orderedHabitIds) => {
        set((state) => {
          const members = state.sequenceMemberships
            .filter((membership) => membership.sequenceId === sequenceId)
            .sort((a, b) => a.position - b.position);

          if (members.length <= 1) return state;

          const orderedSet = new Set(orderedHabitIds);
          const allPresent = members.every((member) => orderedSet.has(member.habitId));
          if (!allPresent || orderedHabitIds.length !== members.length) return state;

          const byHabitId = new Map<string, SequenceMembership>();
          members.forEach((member) => byHabitId.set(member.habitId, member));

          const sequence = state.cycleSequences.find((item) => item.id === sequenceId);
          if (!sequence) return state;

          const currentMember = members[sequence.currentPosition % members.length];
          const currentHabitId = currentMember?.habitId;

          const updatedMembershipsForSequence = orderedHabitIds.map((habitId, index) => {
            const existing = byHabitId.get(habitId);
            if (!existing) return null;
            return {
              ...existing,
              position: index,
            };
          }).filter((item): item is SequenceMembership => item !== null);

          const updatedById = new Map(updatedMembershipsForSequence.map((m) => [m.id, m]));
          const nextMemberships = state.sequenceMemberships.map((membership) =>
            updatedById.get(membership.id) ?? membership
          );

          const newCurrentPosition = currentHabitId
            ? Math.max(0, orderedHabitIds.findIndex((id) => id === currentHabitId))
            : 0;

          const nextSequences = state.cycleSequences.map((item) =>
            item.id === sequenceId
              ? {
                  ...item,
                  currentPosition: newCurrentPosition,
                  updatedAt: new Date(),
                }
              : item
          );

          return {
            sequenceMemberships: nextMemberships,
            cycleSequences: syncWorkoutSequenceOrder(nextSequences, nextMemberships, state.habits),
          };
        });
      },

      skipCycleSequence: (sequenceId, date) => {
        if (!isSameDay(date, new Date())) throw new Error('Pule a vez no dia de hoje.');
        set((state) => {
          const sequence = state.cycleSequences.find((item) => item.id === sequenceId);
          const members = state.sequenceMemberships.filter((item) => item.sequenceId === sequenceId).sort((a,b) => a.position-b.position);
          if (!sequence?.isActive || !members.length) throw new Error('A sequência não tem membros ativos.');
          if ((sequence.lastCompletedDate && isSameDay(new Date(sequence.lastCompletedDate), date)) ||
            members.some((member) => findHabitByIdDeep(state.habits, member.habitId)?.completions.some((completion) => isSameDay(completionDay(completion), date)))) {
            throw new Error('A sequência já foi concluída hoje. Desfaça a conclusão antes de pular.');
          }
          if (members.some((member) => findHabitByIdDeep(state.habits, member.habitId)?.isInProgress)) throw new Error('Pare a execução antes de pular.');
          const nextPosition = (getSequencePositionForDate(sequence, members.length, date) + 1) % members.length;
          return { cycleSequences: state.cycleSequences.map((item) => item.id === sequenceId
            ? { ...item, currentPosition: nextPosition, cursorDate: new Date(date), updatedAt: new Date() } : item) };
        });
      },

      resetCycleSequenceToStart: (sequenceId) => {
        set((state) => ({
          cycleSequences: state.cycleSequences.map((sequence) =>
            sequence.id === sequenceId
              ? {
                  ...sequence,
                  currentPosition: 0,
                  lastCompletedDate: null,
                  updatedAt: new Date(),
                }
              : sequence
          ),
        }));
      },

      addHabitToSequence: (sequenceId, habitId) => {
        const state = get();
        const sequence = state.cycleSequences.find((item) => item.id === sequenceId);
        if (!sequence) throw new Error('Sequencia nao encontrada');

        const existingMembership = state.sequenceMemberships.find((membership) => membership.habitId === habitId);
        if (existingMembership) {
          if (existingMembership.sequenceId === sequenceId) return;
          throw new Error('Este ciclo ja pertence a outra sequencia');
        }

        const habit = findHabitByIdDeep(state.habits, habitId);
        if (!habit) throw new Error('Ciclo nao encontrado');
        if (sequence.status === 'PLANNING') throw new Error('Ative esta sequência pelo módulo de origem.');
        if (sequence.memberRestriction === 'WORKOUT' && habit.sourceModule !== 'modulo_treino') throw new Error('Esta sequência aceita apenas treinos.');

        const nextPosition = state.sequenceMemberships
          .filter((membership) => membership.sequenceId === sequenceId)
          .length;

        const membership: SequenceMembership = {
          id: crypto.randomUUID(),
          sequenceId,
          habitId,
          position: nextPosition,
          addedAt: new Date(),
        };

        set((current) => ({
          sequenceMemberships: [...current.sequenceMemberships, membership],
          cycleSequences: current.cycleSequences.map((item) => item.id === sequenceId && item.memberRestriction === 'WORKOUT'
            ? { ...item, templateIds: [...(item.templateIds ?? []), habit.sourceRefId!], updatedAt: new Date() } : item),
          habits: updateHabitByIdDeep(current.habits, habitId, (item) => ({
            ...item,
            controlledBySequenceId: sequenceId,
            updatedAt: new Date(),
          })),
        }));
      },

      removeHabitFromSequence: (sequenceId, habitId) => {
        set((state) => {
          const target = state.sequenceMemberships.find(
            (membership) => membership.sequenceId === sequenceId && membership.habitId === habitId
          );
          if (!target) return state;

          const nextMemberships = state.sequenceMemberships
            .filter((membership) => membership.id !== target.id)
            .map((membership) => ({ ...membership }));

          const remainingForSequence = nextMemberships
            .filter((membership) => membership.sequenceId === sequenceId)
            .sort((a, b) => a.position - b.position);

          remainingForSequence.forEach((membership, index) => {
            membership.position = index;
          });

          const nextSequences = state.cycleSequences.map((sequence) => {
            if (sequence.id !== sequenceId) return sequence;

            if (remainingForSequence.length === 0) {
              return {
                ...sequence,
                currentPosition: 0,
                updatedAt: new Date(),
              };
            }

            const maxPosition = remainingForSequence.length - 1;
            return {
              ...sequence,
              currentPosition: Math.min(sequence.currentPosition, maxPosition),
              updatedAt: new Date(),
            };
          });

          return {
            sequenceMemberships: nextMemberships,
            cycleSequences: syncWorkoutSequenceOrder(nextSequences, nextMemberships, state.habits),
            habits: updateHabitByIdDeep(state.habits, habitId, (habit) => ({
              ...habit,
              controlledBySequenceId: null,
              updatedAt: new Date(),
            })),
          };
        });
      },
      
      // ========== PROJETOS ==========
      projects: [],
      
      addProject: (projectData) => {
        const newProject: Project = {
          id: crypto.randomUUID(),
          title: projectData.title || 'Nova Grande Obra',
          description: projectData.description || '',
          type: 'PROJECT',
          lifecycleType: 'PROJECT',
          areaId: projectData.areaId || AREAS[0].id,
          elementId: projectData.elementId || 'terra',
          status: projectData.status || 'active',
          progress: 0,
          missions: [],
          quests: [],
          tasks: [],
          habits: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          parentId: null,
          children: [],
          isAggregator: true,
          aggregatedScore: 0,
          isCompleted: false,
          dueDate: projectData.dueDate || null,
          reward: projectData.reward,
          xpBonus: projectData.xpBonus || 0,
          bonusAutomatico: projectData.xpBonus === undefined,
        };
        set((state) => ({
          projects: [newProject, ...state.projects],
        }));
        return newProject;
      },
      
      setAchievementCompleted: (kind, id, completed, accountId, signature) => {
        const state = get();
        if (state.currentAccountId !== accountId) throw new Error('A conta mudou. Abra a conquista novamente.');
        if (kind !== 'quest' && kind !== 'project') throw new Error('Conquista inválida.');
        const plan = achievementPlan(state, kind, id);
        if (!plan) throw new Error('Esta conquista não está mais disponível.');
        if (plan.trail.completed === completed) return { changed: false, amount: 0 };
        if (plan.signature !== signature) throw new Error('A conquista mudou. Confira os detalhes novamente.');
        if (completed && !plan.canComplete) throw new Error('Conclua os encargos pendentes e confira o bônus antes de encerrar.');
        if (!plan.validAmount) throw new Error('O bônus registrado precisa de revisão.');
        const amount = plan.amount;
        const completedAt = new Date().toISOString();
        const completionBonus = completed ? { id: crypto.randomUUID(), amount, elementId: plan.element,
          completedAt, ruleset: 'achievement-bonus-v1' as const } : undefined;
        // Fundação da Terra / Conquista da Água (02-Motor §8.3–8.4; Matheus, 01/12/2026): a share of what was executed
        // inside it, frozen now, paid once per goal for life. Reopening removes it; the claim stays.
        const claimed = plan.entity.resonanceClaimedAt;
        const basis = completed && !claimed ? goalResonanceBasis(collectLedger({ core: state as unknown as Record<string, unknown>, workout: workoutLedger() }),
          new Set(plan.trail.steps.map(step => step.id))) : 0;
        const resonanceBonus = completed && !claimed && basis > 0 ? { id: crypto.randomUUID(), amount: roundXp(basis * RESONANCE.goal),
          elementId: kind === 'project' ? 'terra' as const : 'agua' as const, basis, completedAt, ruleset: 'goal-resonance-v1' as const } : undefined;
        const updated = { ...plan.entity, isCompleted: completed, status: completed ? 'completed' as const : 'active' as const,
          completionBonus, resonanceBonus, resonanceClaimedAt: claimed ?? (completed ? completedAt : undefined), updatedAt: new Date() };
        const key = achievementXpKeys[plan.element];
        const delta = completed ? amount : -amount;
        const previousPoints = plan.entity.completionBonus?.amount ?? plan.entity.xpBonus;
        const pointDelta = completed ? amount : -(Number.isFinite(previousPoints) ? Math.max(0, previousPoints) : 0);
        if (!Number.isFinite(state.user[key] + delta) || state.user[key] + delta > Number.MAX_SAFE_INTEGER) throw new Error('Saldo fora do limite seguro.');
        set({
          ...(kind === 'quest' ? { quests: state.quests.map(q => q.id === id ? updated as Quest : q) }
            : { projects: state.projects.map(p => p.id === id ? updated as Project : p) }),
          user: { ...state.user, [key]: Math.max(0, state.user[key] + delta),
            totalScore: Math.max(0, state.user.totalScore + pointDelta) },
        });
        return { changed: true, amount: delta };
      },

      updateProject: (projectId, updates) => {
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === projectId ? { ...project, ...updates, updatedAt: new Date() } : project
          ),
        }));
      },
      
      deleteProject: (projectId) => {
        set((state) => ({
          projects: state.projects.filter((project) => project.id !== projectId),
        }));
      },
      
      addMissionToProject: (projectId, missionData) => {
        const newMission: Mission = {
          id: crypto.randomUUID(),
          projectId,
          title: missionData.title || 'Nova Campanha',
          description: missionData.description || '',
          type: 'MISSION',
          lifecycleType: 'MISSION',
          elementId: missionData.elementId || 'terra',
          areaId: missionData.areaId || AREAS[0].id,
          status: missionData.status || 'active',
          progress: 0,
          tasks: [],
          habits: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          parentId: projectId,
          children: [],
          isAggregator: true,
          aggregatedScore: 0,
          isCompleted: false,
          dueDate: missionData.dueDate || null,
        };
        
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === projectId
              ? { ...project, missions: [...project.missions, newMission] }
              : project
          ),
        }));
      },
      
      updateProjectProgress: (projectId) => {
        set((state) => {
          const project = state.projects.find((p) => p.id === projectId);
          if (!project) return state;
          
          const totalItems = project.missions.length + project.quests.length + 
                            project.tasks.length + project.habits.length;
          
          if (totalItems === 0) return state;
          
          const completedItems = 
            project.missions.filter((m) => m.isCompleted).length +
            project.quests.filter((q) => q.isCompleted).length +
            project.tasks.filter((t) => t.isCompleted).length +
            project.habits.filter((h) => h.isCompleted).length;
          
          const progress = Math.round((completedItems / totalItems) * 100);
          
          return {
            projects: state.projects.map((p) =>
              p.id === projectId ? { ...p, progress } : p
            ),
          };
        });
      },
      
      // ========== MISSÕES ==========
      addTaskToMission: (projectId, missionId, taskData) => {
        const newTask = get().addTask({
          ...taskData,
          parentId: missionId,
        });
        
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  missions: project.missions.map((mission) =>
                    mission.id === missionId
                      ? { ...mission, tasks: [...mission.tasks, newTask] }
                      : mission
                  ),
                }
              : project
          ),
        }));
      },
      
      addHabitToMission: (projectId, missionId, habitData) => {
        const newHabit = get().addHabit({
          ...habitData,
          parentId: missionId,
        });
        
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  missions: project.missions.map((mission) =>
                    mission.id === missionId
                      ? { ...mission, habits: [...mission.habits, newHabit] }
                      : mission
                  ),
                }
              : project
          ),
        }));
      },
      
      // ========== QUESTS ==========
      quests: [],
      
      addQuest: (questData) => {
        const newQuest: Quest = {
          id: crypto.randomUUID(),
          title: questData.title || 'Nova Jornada',
          description: questData.description || '',
          type: 'QUEST',
          lifecycleType: 'QUEST',
          areaId: questData.areaId || AREAS[0].id,
          elementId: questData.elementId || 'terra',
          status: questData.status || 'active',
          progress: 0,
          tasks: [],
          habits: [],
          itemOrder: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          parentId: null,
          children: [],
          isAggregator: true,
          aggregatedScore: 0,
          isCompleted: false,
          dueDate: questData.dueDate || null,
          reward: questData.reward,
          xpBonus: questData.xpBonus || 0,
          bonusAutomatico: questData.xpBonus === undefined,
        };
        set((state) => ({
          quests: [newQuest, ...state.quests],
        }));
        return newQuest;
      },
      
      updateQuest: (questId, updates) => {
        set((state) => ({
          quests: state.quests.map((quest) =>
            quest.id === questId ? { ...quest, ...updates, updatedAt: new Date() } : quest
          ),
        }));
      },
      
      deleteQuest: (questId) => {
        set((state) => ({
          quests: state.quests.filter((quest) => quest.id !== questId),
        }));
      },
      
      addTaskToQuest: (questId, taskData) => {
        const newTask = get().addTask({
          ...taskData,
          parentId: questId,
        });
        
        set((state) => ({
          quests: state.quests.map((quest) =>
            quest.id === questId
              ? { 
                  ...quest, 
                  tasks: [...quest.tasks, newTask],
                  itemOrder: [...quest.itemOrder, newTask.id],
                }
              : quest
          ),
        }));
      },
      
      addHabitToQuest: (questId, habitData) => {
        const newHabit = get().addHabit({
          ...habitData,
          parentId: questId,
        });
        
        set((state) => ({
          quests: state.quests.map((quest) =>
            quest.id === questId
              ? { 
                  ...quest, 
                  habits: [...quest.habits, newHabit],
                  itemOrder: [...quest.itemOrder, newHabit.id],
                }
              : quest
          ),
        }));
      },
      
      updateQuestProgress: (questId) => {
        set((state) => {
          const quest = state.quests.find((q) => q.id === questId);
          if (!quest) return state;
          
          const totalItems = quest.tasks.length + quest.habits.length;
          if (totalItems === 0) return state;
          
          const completedItems = 
            quest.tasks.filter((t) => t.isCompleted).length +
            quest.habits.filter((h) => h.isCompleted).length;
          
          const progress = Math.round((completedItems / totalItems) * 100);
          
          return {
            quests: state.quests.map((q) =>
              q.id === questId ? { ...q, progress } : q
            ),
          };
        });
      },
      
      // ========== RAScUNHOS ==========
      drafts: [],
      
      addDraft: (title, notes) => {
        const newDraft: Draft = {
          id: crypto.randomUUID(),
          title,
          notes,
          createdAt: new Date(),
        };
        set((state) => ({
          drafts: [newDraft, ...state.drafts],
        }));
        return newDraft;
      },
      
      updateDraft: (draftId, updates) => {
        set((state) => ({
          drafts: state.drafts.map((draft) =>
            draft.id === draftId ? { ...draft, ...updates } : draft
          ),
        }));
      },
      
      deleteDraft: (draftId) => {
        set((state) => ({
          drafts: state.drafts.filter((draft) => draft.id !== draftId),
        }));
      },
      
      convertDraft: (draftId, type) => {
        const { drafts } = get();
        const draft = drafts.find((d) => d.id === draftId);
        if (!draft) return null;
        
        let newId: string | null = null;
        
        // Converter baseado no tipo
        switch (type) {
          case 'ACTION': {
            const task = get().addTask({
              title: draft.title,
              description: draft.notes || '',
              lifecycleType: 'ACTION',
              baseValue: DEFAULT_SCORES.RITUAL.baseValue,
              effortLevel: DEFAULT_SCORES.RITUAL.effortLevel,
              plannedTimeMinutes: DEFAULT_SCORES.RITUAL.plannedTimeMinutes,
              areaPrimaryId: null, // Sem categoria = +1 ponto
              elementId: 'terra',
            });
            newId = task.id;
            break;
          }
          case 'HABIT': {
            const habit = get().addHabit({
              name: draft.title,
              description: draft.notes || '',
              areaId: 'sem-categoria',
              elementId: 'terra',
              plannedTimeMinutes: DEFAULT_SCORES.CICLO.plannedTimeMinutes,
              plannedPoints: DEFAULT_SCORES.CICLO.plannedPoints,
              recurrenceType: 'DAILY',
            });
            newId = habit.id;
            break;
          }
          case 'QUEST': {
            const quest = get().addQuest({
              title: draft.title,
              description: draft.notes || '',
              areaId: AREAS[0].id,
              elementId: 'terra',
              status: 'active',
            });
            newId = quest.id;
            break;
          }
          case 'PROJECT': {
            const project = get().addProject({
              title: draft.title,
              description: draft.notes || '',
              areaId: AREAS[0].id,
              elementId: 'terra',
              status: 'active',
            });
            newId = project.id;
            break;
          }
        }
        
        // Clareza do Ar (02-Motor §8.2; Matheus, 01/12/2026): classifying a draft pays Ar once, on what it became.
        const clarityBonus = { amount: RESONANCE.clarity, draftId, at: new Date().toISOString() };
        const stamp = <T extends { id: string }>(items: T[]) => items.map(item => item.id === newId ? { ...item, clarityBonus } : item);
        set((state) => ({
          drafts: state.drafts.filter((d) => d.id !== draftId),
          ...(type === 'ACTION' ? { tasks: stamp(state.tasks) } : type === 'HABIT' ? { habits: stamp(state.habits) }
            : type === 'QUEST' ? { quests: stamp(state.quests) } : { projects: stamp(state.projects) }),
        }));
        
        return newId;
      },
      
      // ========== TIMER ==========
      timer: initialTimer,
      
      startTimer: (entityId, entityType, activityDate = new Date()) => {
        if (get().timer.entityId !== null) return;
        set(() => ({
          timer: {
            entityId,
            entityType,
            isRunning: true,
            elapsedSeconds: 0,
            startedAt: new Date(),
            activityDate: dailyDateKey(activityDate),
          },
        }));
        
        // Marcar como em progresso
        if (entityType === 'TASK') {
          set((state) => ({
            tasks: state.tasks.map((task) =>
              task.id === entityId 
                ? { ...task, isInProgress: true, lastStartedAt: new Date() } 
                : task
            ),
          }));
        } else if (entityType === 'HABIT') {
          set((state) => ({
            habits: state.habits.map((habit) =>
              habit.id === entityId 
                ? { ...habit, isInProgress: true } 
                : habit
            ),
          }));
        }
      },
      
      pauseTimer: () => {
        set((state) => ({
          timer: { ...state.timer, elapsedSeconds: elapsedTimerSeconds(state.timer), isRunning: false },
        }));
      },
      
      resumeTimer: () => {
        set((state) => ({
          timer: state.timer.entityId && !state.timer.isRunning ? { ...state.timer, isRunning: true, startedAt: new Date(Date.now() - state.timer.elapsedSeconds * 1000) } : state.timer,
        }));
      },
      
      stopTimer: () => {
        const { timer } = get();
        const elapsedSeconds = elapsedTimerSeconds(timer);
        
        set((state) => ({
          timer: initialTimer,
          tasks: state.tasks.map((task) =>
            task.id === timer.entityId && timer.entityType === 'TASK'
              ? { ...task, isInProgress: false, elapsedSeconds }
              : task
          ),
          habits: state.habits.map((habit) =>
            habit.id === timer.entityId && timer.entityType === 'HABIT'
              ? { ...habit, isInProgress: false, elapsedSeconds }
              : habit
          ),
        }));
        
        return elapsedSeconds;
      },
      
      tickTimer: () => {
        set((state) => ({
          timer: state.timer.isRunning
            ? { ...state.timer, elapsedSeconds: elapsedTimerSeconds(state.timer) }
            : state.timer,
        }));
      },
      
      // ========== PONTUAÇÕES ==========
      // Pontos elementais are the XP of the ledger (Matheus, 01/12/2026): every screen reads the same number,
      // executions plus their bonuses. Counts say how many encargos were concluded and how many cycle completions paid.
      getElementScores: () => {
        const state = get();
        const events = collectLedger({ core: state as unknown as Record<string, unknown>, workout: workoutLedger() });
        const totals = xpByElement(events);
        const habitCount: Record<ElementId, number> = { terra: 0, fogo: 0, agua: 0, ar: 0 };
        for (const event of events) if (event.source === 'cycle' && event.element) habitCount[event.element] += 1;
        const taskCount: Record<ElementId, number> = { terra: 0, fogo: 0, agua: 0, ar: 0 };
        for (const task of state.tasks) if (task.isCompleted && Object.hasOwn(taskCount, task.elementId)) taskCount[task.elementId] += 1;
        const total = Object.values(totals).reduce((sum, value) => sum + value, 0);
        return (['terra', 'fogo', 'agua', 'ar'] as ElementId[]).map((elementId) => ({
          elementId,
          score: roundXp(totals[elementId]),
          percentage: total > 0 ? Math.round((totals[elementId] / total) * 100) : 25,
          taskCount: taskCount[elementId],
          habitCount: habitCount[elementId],
        }));
      },

      // An area holds what was executed in it (the primary area of the encargo or the ciclo's area). The elemental
      // bonuses belong to the elements, not to an area, so they are not here.
      getAreaScores: () => {
        const state = get();
        const areaMap: Record<string, { score: number; taskCount: number; habitCount: number }> = {};
        const of = (areaId: string) => (areaMap[areaId] ??= { score: 0, taskCount: 0, habitCount: 0 });
        for (const event of collectLedger({ core: state as unknown as Record<string, unknown>, workout: workoutLedger() })) {
          if (!event.areaId || !EXECUTION_SOURCES.includes(event.source)) continue;
          of(event.areaId).score += event.xp;
          if (event.source === 'cycle') of(event.areaId).habitCount += 1;
        }
        for (const task of state.tasks) if (task.isCompleted && task.areaPrimaryId) of(task.areaPrimaryId).taskCount += 1;
        return Object.entries(areaMap).map(([areaId, data]) => ({ areaId, score: roundXp(data.score), taskCount: data.taskCount, habitCount: data.habitCount }));
      },

      getTotalScore: () => {
        return get().user.totalScore;
      },
      
      // ========== ESTATÍSTICAS ==========
      getCompletedTasksToday: () => {
        const { tasks } = get();
        const today = new Date().toDateString();
        return tasks.filter(
          (task) => {
            const updatedAt = toValidDate(task.updatedAt);
            return task.isCompleted && updatedAt?.toDateString() === today;
          }
        ).length;
      },
      
      getCompletedTasksThisWeek: () => {
        const { tasks } = get();
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return tasks.filter(
          (task) => {
            const updatedAt = toValidDate(task.updatedAt);
            return task.isCompleted && Boolean(updatedAt && updatedAt >= weekAgo);
          }
        ).length;
      },
      
      getCompletedHabitsToday: () => {
        const { habits } = get();
        const today = new Date().toDateString();
        return habits.filter(
          (habit) => toValidDate(habit.lastCompletedAt)?.toDateString() === today
        ).length;
      },
      
      getStreak: () => {
        return get().user.streak;
      },
      
      updateStreak: () => {
        set((state) => {
          const today = new Date().toDateString();
          const hasCompletedToday = state.habits.some(
            (h) => toValidDate(h.lastCompletedAt)?.toDateString() === today
          ) || state.tasks.some(
            (t) => {
              const updatedAt = toValidDate(t.updatedAt);
              return t.isCompleted && updatedAt?.toDateString() === today;
            }
          );
          
          if (hasCompletedToday) {
            return {
              user: {
                ...state.user,
                streak: state.user.streak + 1,
                longestStreak: Math.max(state.user.streak + 1, state.user.longestStreak),
              },
            };
          }
          
          return state;
        });
      },
      
      // ========== CRIAÇÃO RÁPIDA ==========
      quickCreate: (title, type) => {
        if (!title.trim()) return '';
        
        switch (type) {
          case 'ACTION': {
            const task = get().addTask({
              title: title.trim(),
              baseValue: DEFAULT_SCORES.RITUAL.baseValue,
              effortLevel: DEFAULT_SCORES.RITUAL.effortLevel,
              plannedTimeMinutes: DEFAULT_SCORES.RITUAL.plannedTimeMinutes,
              areaPrimaryId: null, // Sem categoria = +1 ponto
              elementId: 'terra',
            });
            return task.id;
          }
          case 'HABIT': {
            const habit = get().addHabit({
              name: title.trim(),
              plannedTimeMinutes: DEFAULT_SCORES.CICLO.plannedTimeMinutes,
              plannedPoints: DEFAULT_SCORES.CICLO.plannedPoints,
              recurrenceType: 'DAILY',
              areaId: 'sem-categoria',
              elementId: 'terra',
            });
            return habit.id;
          }
          case 'DRAFT': {
            const draft = get().addDraft(title.trim());
            return draft.id;
          }
          default:
            return '';
        }
      },
    });
    },
    {
      name: 'conselho-elemental-storage',
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // The saved copy may be stale (versions before 11d): rebuild it once, writing only if it changed.
        const tasks = state.tasks ?? [], carried = carryStepCompletions(tasks, state.actions);
        const goals = refreshGoalCopies(carried, state.habits ?? [], state.quests ?? [], state.projects ?? []);
        if (carried !== tasks || goals.quests !== state.quests || goals.projects !== state.projects
          || xpFromLedger(state as unknown as Record<string, unknown>, state.user) !== state.user
          || JSON.stringify(deriveActions(carried, state.habits ?? [])) !== JSON.stringify(state.actions ?? [])) state.refreshDerived();
        // The old single "experience" balance has no executed events behind it: it no longer counts (item 12).
        state.recomputeUserProgress();
      },
      partialize: (state) => ({
        executionLogs: state.executionLogs,
        accounts: state.accounts,
        currentAccountId: state.currentAccountId,
        accountDataById: state.accountDataById,
        user: state.user,
        onboarding: state.onboarding,
        customAreas: state.customAreas,
        customSubareas: state.customSubareas,
        linkedSubareasByAreaId: state.linkedSubareasByAreaId,
        actions: state.actions,
        tasks: state.tasks,
        habits: state.habits,
        cycleSequences: state.cycleSequences,
        sequenceMemberships: state.sequenceMemberships,
        commitments: state.commitments,
        projects: state.projects,
        quests: state.quests,
        drafts: state.drafts,
      }),
    }
  )
);
