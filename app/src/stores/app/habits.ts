/** Ciclos (hábitos) e seus subciclos. */
import { completionDateKey, completionDay } from '@/lib/cycles/completion-day';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { dailyDateKey, validateDailyTracking } from '@/lib/cycles/daily-tracking';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import { fireSparkOf } from '@/lib/domain/ledger';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
import type { Habit, HabitCompletion, Action } from '@/types';
import { AREAS, DEFAULT_SCORES, getAreaById } from '@/constants';
import { moveNodeUp, moveNodeDown, calculateNextSortOrder } from '@/lib/tree-helpers';
import { isSameDay, isHabitCompletedOnDate, syncHabitSemanticBackups, calculateHabitPlannedScore, calculateHabitExecutedScore, getScheduledStreak, habitHasStartedByDate, sequenceMatchesDate, findHabitByIdDeep, collectHabitIdsDeep, normalizeSequenceState } from './helpers';
import type { AppState, StoreGet, StoreSet } from './types';

export const createHabitsSlice = (set: StoreSet, get: StoreGet) => ({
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

}) satisfies Partial<AppState>;
