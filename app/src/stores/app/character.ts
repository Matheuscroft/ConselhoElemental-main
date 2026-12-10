/** Personagem: XP e registro de execuções, onboarding, áreas próprias, pontuações, estatísticas e criação rápida. */
import { completionDateKey } from '@/lib/cycles/completion-day';
import { mutateProfileReminders, type ProfileReminders } from '@/lib/reminders/profile-reminders';
import { daysToClose, dueOnDate } from '@/lib/domain/day-close';
import { collectLedger, xpByElement, fireSparkOf, roundXp, countsInArea, xpOutsideAreas, xpDoOficio } from '@/lib/domain/ledger';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
import { semArea } from '@/lib/areas/sem-area';
import { buildNativeCompletion } from '@/lib/core/native-action-completion';
import type { Area, ElementId, HabitCompletion, ExecutionLog } from '@/types';
import { DEFAULT_SCORES, ELEMENTS } from '@/constants';
import { LevelingCalculatorService } from '@/services/leveling-calculator';
import { initialUser, initialOnboarding, toValidDate, isSameDay, isHabitCompletedOnDate, getScheduledStreak } from './helpers';
import type { AppState, StoreGet, StoreSet } from './types';

export const createCharacterSlice = (set: StoreSet, get: StoreGet) => ({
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
          const sequence = membership ? state.cycleSequences.find((item) => item.id === membership.sequenceId && item.status === 'ACTIVE') : undefined;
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
      undoNativeHabitCompletion: (habitId, logId) => {
        const state = get();
        const candidate = state.executionLogs.find((item) => item.id === logId);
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
      user: initialUser,
      
      mutateOccurrenceReminder: (userId, revision, mutation) => {
        let result!: ProfileReminders;
        set((state) => {
          if (state.user.id !== userId) throw new Error('O personagem mudou. Abra o aviso novamente.');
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

      refreshDerived: () => set((state) => ({ actions: state.actions, cycleSequences: state.cycleSequences })),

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

      // The character's streak and points are derived on every change (item 13); this only asks for a refresh.
      recomputeUserProgress: () => set((state) => ({ user: state.user })),
      
      // ========== ONBOARDING ==========
      onboarding: initialOnboarding,
      
      setOnboardingStep: (step) => {
        set((state) => ({
          onboarding: { ...state.onboarding, step },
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

        set((state) => ({ customAreas: [customArea, ...state.customAreas] }));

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
        }));

        return customSubarea;
      },

      removeCustomSubarea: (parentAreaId, subareaId) => {
        set((state) => ({
          customSubareas: {
            ...state.customSubareas,
            [parentAreaId]: (state.customSubareas[parentAreaId] || []).filter((subarea) => subarea.id !== subareaId),
          },
        }));
      },
      
      // ========== PONTUAÇÕES ==========
      // Pontos elementais are the XP of the ledger (Matheus, 01/12/2026): every screen reads the same number,
      // executions plus their bonuses. Counts say how many encargos were concluded and how many cycle completions paid.
      getElementScores: () => {
        const state = get();
        const events = collectLedger({ core: state as unknown as Record<string, unknown> });
        const totals = xpByElement(events);
        const habitCount: Record<ElementId, number> = { terra: 0, fogo: 0, agua: 0, ar: 0 };
        for (const event of events) if (event.source === 'cycle' && event.element && !event.extraShare) habitCount[event.element] += 1;
        const taskCount: Record<ElementId, number> = { terra: 0, fogo: 0, agua: 0, ar: 0 };
        // An encargo with no area is in no element until it gets one (10/12/2026).
        for (const task of state.tasks) if (task.isCompleted && !semArea(task.areaId) && Object.hasOwn(taskCount, task.elementId)) taskCount[task.elementId] += 1;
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
        for (const event of collectLedger({ core: state as unknown as Record<string, unknown> })) {
          if (!countsInArea(event)) continue;
          of(event.areaId).score += event.xp;
          if (event.source === 'cycle' && !event.extraShare) of(event.areaId).habitCount += 1;
        }
        for (const task of state.tasks) if (task.isCompleted && task.areaId) of(task.areaId).taskCount += 1;
        return Object.entries(areaMap).map(([areaId, data]) => ({ areaId, score: roundXp(data.score), taskCount: data.taskCount, habitCount: data.habitCount }));
      },

      // What entered an element without an area: with the areas it closes the element's total (ADR-008, fase 0).
      getOutsideAreaScores: () => xpOutsideAreas(collectLedger({ core: get() as unknown as Record<string, unknown> })),

      // The part of each element that came from the Ofício, for the stripes of the Placar and the balance (display only, ADR-008).
      getOficioElementScores: () => {
        const parts = xpDoOficio(collectLedger({ core: get() as unknown as Record<string, unknown> }));
        return { terra: parts.terra, fogo: parts.fogo, agua: parts.agua, ar: parts.ar } as Record<ElementId, number>;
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
              areaId: null, // Sem categoria = +1 ponto
              elementId: 'terra',
            });
            return task.id;
          }
          case 'HABIT': {
            const habit = get().addHabit({
              title: title.trim(),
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
}) satisfies Partial<AppState>;
