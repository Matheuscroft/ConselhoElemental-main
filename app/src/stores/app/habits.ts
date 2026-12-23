import { apagandoSemPerder } from './preservando';
/** Ciclos (hábitos): criar, concluir, contadores do dia e ordem. Os subciclos ficam em `habit-children`. */
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { dailyDateKey, validateDailyTracking } from '@/lib/cycles/daily-tracking';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import { oficioDevidoEm } from './oficio';
import { CICLO_DE_AULAS, cicloNoDia, liceuDevidoEm } from './liceu';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
import type { Habit, Action } from '@/types';
import { DEFAULT_SCORES, getAreaById } from '@/constants';
import { moveNodeUp, moveNodeDown } from '@/lib/tree-helpers';
import { syncHabitSemanticBackups, habitHasStartedByDate, sequenceMatchesDate, findHabitByIdDeep, collectHabitIdsDeep, normalizeSequenceState } from './helpers';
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
          title: habitData.title || 'Novo Ciclo',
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
          areaSecondaryId1: habitData.areaSecondaryId1 ?? null, areaSecondaryId2: null,
          subareaSecondaryId1: habitData.subareaSecondaryId1 ?? null, subareaSecondaryId2: null,
          areaTertiaryId1: habitData.areaTertiaryId1 ?? null, subareaTertiaryId1: habitData.subareaTertiaryId1 ?? null,
          actualTimeMinutes: null, lastStartedAt: null, sortOrder: nextSortOrder,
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
          isAggregator: false,
          aggregatedScore: 0,
          isCompleted: false,
          childHabits: [],
          isInProgress: false,
          elapsedSeconds: 0,
          isExpanded: false,
          controlledBySequenceId: null,
        };
        const canonicalHabit: Action = { ...newHabit, parentId: null, lifecycleType: 'HABIT', semanticType: null, };
        set((state) => ({ actions: [...state.actions, canonicalHabit], habits: [...state.habits, newHabit] }));
        return newHabit;
      },
      
      configureHabitDailyTracking: (habitId, config) => {
        const habit = get().habits.find(item => item.id === habitId);
        if (!habit || habit.sourceModule === 'modulo_treino') throw new Error('Este ciclo não aceita contador manual.');
        if (habit.sourceModule === 'modulo_botica') throw new Error('As doses se marcam na Botica.');
        if (habit.sourceModule === 'modulo_hidratacao') throw new Error('A meta da Hidratação se ajusta no módulo de Hidratação.');
        const validated = validateDailyTracking(config);
        if (habit.dailyEntries?.some(entry => entry.unit !== validated.unit)) throw new Error('Mantenha a unidade dos registros existentes. Para outra unidade, use outro ciclo.');
        get().updateHabit(habitId, { dailyTracking: validated });
      },
      recordHabitQuantity: (habitId, date, options) => {
        const habit = get().habits.find(item => item.id === habitId);
        if (habit?.sourceModule === 'modulo_botica') throw new Error('As doses se marcam na Botica.');
        if (!habit?.dailyTracking || habit.sourceModule === 'modulo_treino') throw new Error('Configure o contador deste ciclo primeiro.');
        const config = validateDailyTracking(habit.dailyTracking);
        const quantity = options?.quantity ?? config.step;
        if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) throw new Error('Informe uma quantidade válida.');
        const entry = { id: crypto.randomUUID(), dateKey: dailyDateKey(date), quantity, unit: config.unit, recordedAt: new Date().toISOString(),
          ...(options?.vesselId ? { vesselId: options.vesselId } : {}),
          ...(options?.drinkId ? { drinkId: options.drinkId } : {}),
          ...(options?.drinkMode ? { drinkMode: options.drinkMode } : {}),
          ...(options?.drinkVolumeMl !== undefined ? { drinkVolumeMl: options.drinkVolumeMl } : {}),
          ...(options?.fromCheck ? { fromCheck: true } : {}),
          ...(options?.target !== undefined && Number.isFinite(options.target) && options.target > 0 ? { target: options.target } : {}) };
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
        apagandoSemPerder(set, habitId, (state) => {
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

      uncompleteHabit: (habitId, completionDate, contaPeriodo) => {
        // Reutiliza as mesmas regras de desmarcar de subitens,
        // inclusive para agregadores e descendentes no dia selecionado.
        const antes = get().habits.find(item => item.id === habitId);
        get().uncompleteHabitChild(habitId, completionDate, contaPeriodo);
        // Desmarcar a leitura devolve a página do livro à da sessão anterior.
        if (antes?.sourceModule === 'modulo_leitura') get().alinharPagina(antes.completions);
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

      getHabitsForDate: (date) => {
        const { habits, cycleSequences, sequenceMemberships } = get();

        const standalone = habits.filter((habit) => {
          if (habit.controlledBySequenceId) return false;
          // Ofício: the journey and its exceptions decide the day; a holiday, leave or day off is never pending (ADR-008, decisão 9).
          if (habit.sourceModule === 'modulo_oficio') return oficioDevidoEm(get(), habit, date);
          // Liceu: the timetable, breaks and holidays decide the class days (ADR-018).
          if (habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === CICLO_DE_AULAS) return liceuDevidoEm(get(), habit, date);
          return habitMatchesDate(habit, date);
        });

        const sequenceHabits: Habit[] = [];
        cycleSequences
          .filter((sequence) => sequence.status === 'ACTIVE')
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

        return [...standalone, ...sequenceHabits].map(habit => habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === CICLO_DE_AULAS ? cicloNoDia(get(), habit, date) : habit);
      },

}) satisfies Partial<AppState>;
