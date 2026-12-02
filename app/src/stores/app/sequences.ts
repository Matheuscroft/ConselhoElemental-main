/** Compromissos e sequências de ciclos. */
import { completionDay } from '@/lib/cycles/completion-day';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
import type { Habit, CycleSequence, Commitment, SequenceMembership } from '@/types';
import { isSameDay, findHabitByIdDeep, updateHabitByIdDeep, syncWorkoutSequenceOrder } from './helpers';
import type { AppState, StoreGet, StoreSet } from './types';

export const createSequencesSlice = (set: StoreSet, get: StoreGet) => ({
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
      
}) satisfies Partial<AppState>;
