import { apagandoSemPerder } from './preservando';
/** Subciclos dos ciclos: conclusão, ordem, promoção e a soma da árvore. */
import { podeConcluirArcadia } from './arcadia';
import { podeConcluirLacos } from './lacos';
import { completionDateKey, completionDay } from '@/lib/cycles/completion-day';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { fireSparkOf } from '@/lib/domain/ledger';
import { semArea } from '@/lib/areas/sem-area';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
import type { Habit, HabitCompletion, Action } from '@/types';
import { AREAS, DEFAULT_SCORES } from '@/constants';
import { calculateNextSortOrder } from '@/lib/tree-helpers';
import { isSameDay, isHabitCompletedOnDate, syncHabitSemanticBackups, calculateHabitPlannedScore, calculateHabitExecutedScore, getScheduledStreak, findHabitByIdDeep, collectHabitIdsDeep, normalizeSequenceState } from './helpers';
import { xpSharesFor } from '@/lib/cycles/area-split';
import { REVISAO, periodoDoCiclo } from '@/lib/cofre/ciclos';
import { cicloDoCofre, conclusoesDoPeriodo } from './cofre';
import { ehCicloDeLista } from './morada';
import { ehCicloDaRotina } from './bestiario';
import { REGRA_DO_OFICIO, pontosDoOficio } from '@/lib/oficio/pontos';
import { preservadosDe } from '@/lib/domain/preservados';
import { PONTOS_DA_LUZ, ehLuzDaManha } from '@/lib/enfermaria/luz-da-manha';
import { bateuAMeta, chaveDoDia, noiteDoDia } from '@/lib/repouso/noites';
import { temSonhoNoDia } from '@/lib/repouso/sonhos';
import { diaRegistrado, lerAlimentacao, refeicoesDe } from '@/lib/alimentacao/dia';
import type { AppState, StoreGet, StoreSet } from './types';

export const createHabitChildrenSlice = (set: StoreSet, get: StoreGet) => ({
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

        const inherited = resolvedAreaId === parentHabit?.areaId ? parentHabit : null;

        const newHabit: Habit = {
          id: crypto.randomUUID(),
          title: habitData.title || 'Novo Subciclo',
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
          areaSecondaryId1: habitData.areaSecondaryId1 ?? inherited?.areaSecondaryId1 ?? null,
          areaSecondaryId2: null,
          subareaSecondaryId1: habitData.subareaSecondaryId1 ?? inherited?.subareaSecondaryId1 ?? null,
          subareaSecondaryId2: null,
          areaTertiaryId1: habitData.areaTertiaryId1 ?? inherited?.areaTertiaryId1 ?? null,
          subareaTertiaryId1: habitData.subareaTertiaryId1 ?? inherited?.subareaTertiaryId1 ?? null,
          lastStartedAt: null,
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

        const canonicalChild: Action = { ...newHabit, parentId: parentHabitId, lifecycleType: null, semanticType: newHabit.semanticType === 'structural' ? 'VALUELESS' : newHabit.semanticType === 'text' ? 'NOTE' : 'VALUABLE', };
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

        apagandoSemPerder(set, habitId, (current) => {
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
        if (!targetHabit) return 0;
        // Liceu (ADR-018): the day's completion comes from the recorded classes and study minutes, not from this engine.
        if (targetHabit.sourceModule === 'modulo_liceu') return get().concluirCicloDoLiceu(targetHabit, completionAt, timeSpentMinutes, !!metadata?.timedSeconds);
        // Ateliê (ADR-022): the same, one cycle per art.
        if (targetHabit.sourceModule === 'modulo_atelie') return get().concluirCicloDoAtelie(targetHabit, completionAt, timeSpentMinutes, !!metadata?.timedSeconds);
        // Jardim (ADR-029): the day comes from the waterings and the plant care recorded there.
        if (targetHabit.sourceModule === 'modulo_jardim') return get().conferirCicloDoJardim(completionAt);
        // Altar (ADR-031): marking the cycle records the practice in the diary, and the day is paid from there.
        if (targetHabit.sourceModule === 'modulo_altar') return get().concluirCicloDoAltar(targetHabit, completionAt, timeSpentMinutes);
        // Bestiário (ADR-030): the routine only concludes a day its records say is done; each care's cycle runs through the engine below.
        if (ehCicloDaRotina(targetHabit) && !get().rotinaDosBichosPaga(completionAt)) return 0;
        // Morada (ADR-026): a cleaning list's day comes from the recorded cleanings; a care's cycle runs through the engine below.
        if (ehCicloDeLista(state.moradaItens, targetHabit)) return get().concluirCicloDaMorada(targetHabit, completionAt);
        // Cofre (ADR-016): a bill's cycle is done once per due date, not once per day (two may be paid on the same day).
        const conta = targetHabit.sourceModule === 'modulo_cofre' && targetHabit.sourceRefId !== REVISAO && cicloDoCofre(state.habits, targetHabit.sourceRefId ?? '')?.id === habitId
          ? state.cofreItens.find((item) => item.id === targetHabit.sourceRefId) : undefined;
        const contaPeriodo = conta ? metadata?.contaPeriodo ?? periodoDoCiclo(conta, completionAt) : undefined;
        if (conta ? conclusoesDoPeriodo(targetHabit, conta, contaPeriodo!).length > 0 : isHabitCompletedOnDate(targetHabit, completionAt)) {
          return 0;
        }

        // Laços (ADR-019): once a week, and only for a week with a recorded moment, whoever asks.
        if (targetHabit.sourceModule === 'modulo_lacos' && !podeConcluirLacos(targetHabit, state.lacosMomentos, chaveDoDia(completionAt))) {
          return 0;
        }

        // Arcádia (ADR-025): the same rule, with a recorded leisure moment.
        if (targetHabit.sourceModule === 'modulo_arcadia' && !podeConcluirArcadia(targetHabit, state.arcadiaRegistros, chaveDoDia(completionAt))) {
          return 0;
        }

        // Repouso (ADR-010): only a recorded night that reaches its goal concludes the sleep ciclo, whoever asks.
        if (targetHabit.sourceModule === 'modulo_sono' && !bateuAMeta(noiteDoDia(state.sleepEntries, chaveDoDia(completionAt)))) {
          return 0;
        }

        // Sonhos (ADR-010, fase 2): only a dream with text, written for that day, concludes the dream ciclo, whoever asks.
        if (targetHabit.sourceModule === 'modulo_sonhos' && !temSonhoNoDia(state.sleepEntries, chaveDoDia(completionAt))) {
          return 0;
        }

        // Caldeirão (ADR-011): only a recorded day concludes the food ciclo, whoever asks.
        if (targetHabit.sourceModule === 'modulo_alimentacao' && !diaRegistrado(state.foodEntries, refeicoesDe(lerAlimentacao(state.user.alimentacao)), chaveDoDia(completionAt))) {
          return 0;
        }

        // Two or three areas share the same total (02-Motor §3); with one area nothing is added.
        const allAreas = [...AREAS, ...state.customAreas];
        const sharesOf = (habit: Habit, total: number) => {
          const xpShares = xpSharesFor(habit, total, (areaId) => allAreas.find((area) => area.id === areaId)?.elementId);
          return xpShares ? { xpShares } : {};
        };

        const voltaDe = (bookId: string) => { const volta = state.books.find(item => item.id === bookId)?.volta; return volta ? { volta } : {}; };
        // Ofício (ADR-008): the day pays minutes ÷ 60 × 10 × the job's effort, by the module's own account; the
        // time ruler, the presence bonus and the ceiling of the ciclos do not apply, and `calculateTaskScore` is untouched.
        const oficio = targetHabit.sourceModule === 'modulo_oficio' ? get().prepararConclusaoDoOficio(targetHabit, completionAt) : null;
        if (oficio) timeSpentMinutes = oficio.conclusao.minutos;
        // Luz da manhã (ADR-020): always 5, once a day; the time spent in the sun is neither kept nor paid.
        const luz = ehLuzDaManha(targetHabit);
        if (luz && (state.habits.some((habit) => ehLuzDaManha(habit) && isHabitCompletedOnDate(habit, completionAt))
          || preservadosDe(state.user).some(({ evento }) => evento?.subjectId === habitId && evento.day === completionDateKey(completionAt)))) return 0;
        if (luz) timeSpentMinutes = 0;
        const targetPlannedScore = luz ? PONTOS_DA_LUZ : oficio ? pontosDoOficio(oficio.previstoMinutos, oficio.conclusao.esforco) : calculateHabitPlannedScore(targetHabit);
        const targetExecutedScore = luz ? PONTOS_DA_LUZ : oficio ? pontosDoOficio(oficio.conclusao.minutos, oficio.conclusao.esforco) : calculateHabitExecutedScore(targetHabit, timeSpentMinutes);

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
          // The bill's due date gives the id: two devices that mark it end up with one completion.
          id: contaPeriodo ? `${habitId}:${contaPeriodo}` : luz ? `${habitId}:${completionDateKey(completionAt)}` : crypto.randomUUID(),
          habitId,
          ...(contaPeriodo ? { contaPeriodo } : {}),
          completionDate: completionAt,
          dateKey: completionDateKey(completionAt),
          timeSpentMinutes,
          // Score ledger fields: used to keep cross-device/user progress deterministic.
          scoreEarned: targetExecutedScore,
          plannedScoreAtCompletion: targetPlannedScore,
          executedScore: targetExecutedScore,
          actualEffortLevel: oficio ? oficio.conclusao.esforco : 1,
          formulaVersion: oficio ? REGRA_DO_OFICIO : 'habit-v1',
          xpAwarded: Number.isFinite(targetExecutedScore) ? targetExecutedScore : 0,
          xpElementId: targetHabit.elementId,
          xpRuleset: oficio ? REGRA_DO_OFICIO : 'cycle-xp-v1',
          // Sem área, no element: the points wait until the ciclo gets an area (Matheus, 10/12/2026).
          ...(semArea(targetHabit.areaId) ? { xpGuardado: true } : {}),
          ...(oficio ? { oficio: oficio.conclusao } : {}),
          ...sharesOf(targetHabit, targetExecutedScore),
          ...(targetHabit.sourceModule === 'modulo_leitura' && targetHabit.sourceRefId ? { leitura: { bookId: targetHabit.sourceRefId, ...voltaDe(targetHabit.sourceRefId) } } : {}),
          ...(targetHabit.sourceModule === 'modulo_idiomas' && targetHabit.sourceRefId ? { estudo: { idiomaId: targetHabit.sourceRefId } } : {}),
          // Faísca de Fogo (02-Motor §8.1; Matheus, 01/12/2026): every completion also lights Fogo.
          ...(Number.isFinite(targetExecutedScore) && targetExecutedScore > 0 ? { fireSpark: fireSparkOf(targetExecutedScore) } : {}),
          startedAtCycleSeconds: metadata?.startedAtCycleSeconds,
          endedAtCycleSeconds: metadata?.endedAtCycleSeconds,
          ...(metadata?.timedSeconds && !luz ? { timedSeconds: metadata.timedSeconds } : {}),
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
                    ...(semArea(habit.areaId) ? { xpGuardado: true } : {}),
                    ...(shouldAutoCompleteDescendant ? sharesOf(habit, calculateHabitExecutedScore(habit, 0)) : {}),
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
          if (sequence && sequence.status === 'ACTIVE') {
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

        if (targetHabit.sourceModule === 'modulo_idiomas') get().acertarVezDoEstudo();
        if (conta) get().registrarPagamentoDoCiclo(conta.id, contaPeriodo!, completionAt, metadata?.contaValor);
        get().recomputeUserProgress();
        const updatedTotalScore = get().user.totalScore;
        const awardedScore = Math.max(0, updatedTotalScore - previousTotalScore);

        return awardedScore;
      },

      uncompleteHabitChild: (habitId, completionDate, contaPeriodo) => {
        const targetDate = new Date(completionDate).toDateString();
        // Cofre: only the due date asked for leaves; its payment goes with it.
        const alvo = (c: HabitCompletion) => completionDay(c).toDateString() === targetDate && (!contaPeriodo || !c.contaPeriodo || c.contaPeriodo === contaPeriodo);
        const cicloDeConta = get().habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_cofre' && item.sourceRefId !== REVISAO);
        const conta = cicloDeConta && get().cofreItens.find((item) => item.id === cicloDeConta.sourceRefId);
        const periodosPagos = conta ? cicloDeConta!.completions.filter(alvo).map((c) => c.contaPeriodo ?? periodoDoCiclo(conta, completionDay(c))) : [];
        const doLiceu = get().habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_liceu');
        if (doLiceu) { get().desfazerCicloDoLiceu(doLiceu, new Date(completionDate)); return; }
        const doAtelie = get().habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_atelie');
        if (doAtelie) { get().desfazerCicloDoAtelie(doAtelie, new Date(completionDate)); return; }
        if (get().habits.some((item) => item.id === habitId && item.sourceModule === 'modulo_jardim')) { get().conferirCicloDoJardim(new Date(completionDate)); return; }
        const doAltar = get().habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_altar');
        if (doAltar) { get().desfazerCicloDoAltar(doAltar, new Date(completionDate)); return; }
        // Bestiário: while the records say the day is done, the completion stays; it leaves when an item is unmarked there.
        if (ehCicloDaRotina(get().habits.find((item) => item.id === habitId)) && get().rotinaDosBichosPaga(new Date(completionDate))) return;
        const deLista = get().habits.find((item) => item.id === habitId && ehCicloDeLista(get().moradaItens, item));
        if (deLista) { get().desfazerCicloDaMorada(deLista, new Date(completionDate)); return; }
        // Ofício: the day that was credited from the planned journey leaves with the completion (what came from the ponto stays).
        const oficioHabit = get().habits.find((item) => item.id === habitId && item.sourceModule === 'modulo_oficio');
        if (oficioHabit) get().soltarPrevistosDoOficio(oficioHabit, new Date(completionDate));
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
            alvo
          );
          const remainingCompletions = habit.completions.filter(
            (c) => !alvo(c)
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

        if (didUncomplete && conta) get().removerPagamentosDoCiclo(conta.id, periodosPagos);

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

        if (didUncomplete) get().acertarVezDoEstudo();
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
                subareaId: hasChildren ? null : h.subareaId,
                isAggregator: hasChildren,
              };
            };

            return updateRecursively(habit);
          }),
        }));
      },
      
}) satisfies Partial<AppState>;
