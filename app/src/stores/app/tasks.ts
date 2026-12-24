import { planejadosGuardados } from '@/lib/domain/preservados';
import { apagandoSemPerder } from './preservando';
/** Encargos (rituais): criar, concluir, ordenar, duplicar e virar ciclo. Os passos ficam em `task-steps`. */
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { withTaskXpUpdate } from '@/lib/task-rewards';
import { pontosDaAcao } from '@/lib/lacos/comunidade';
import { periodDueDate } from '@/lib/temporal/periodo';
import { planningStampFor } from '@/lib/domain/planejamento';
import type { Task, Habit, ElementId, Action, TaskItem } from '@/types';
import { AREAS, DEFAULT_SCORES, EFFORT_MULTIPLIERS, calculateTaskScore } from '@/constants';
import { getDefaultAreaIdForElement } from './helpers';
import type { AppState, StoreGet, StoreSet } from './types';

export const createTasksSlice = (set: StoreSet, get: StoreGet) => ({
      // ========== TAREFAS ==========
      actions: [],
      tasks: [],
      
      addTask: (taskData) => {
        // An encargo of a period (ADR-009) saves the last day of that week, month or year.
        const dueScope = taskData.dueScope === 'week' || taskData.dueScope === 'month' || taskData.dueScope === 'year' ? taskData.dueScope : null;
        const dueDate = dueScope ? periodDueDate(dueScope, operationalDateKey(taskData.dueDate) ?? new Date()) : operationalDateKey(taskData.dueDate);
        const state = get();
        // Calcular o próximo sortOrder (maior existente + 1)
        const maxOrder = state.tasks.reduce((max, task) => Math.max(max, task.sortOrder || 0), 0);
        
        const newTask: Task = {
          id: crypto.randomUUID(),
          title: taskData.title || 'Novo Encargo',
          dueDate,
          ...(dueScope ? { dueScope } : {}),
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
          areaId: taskData.areaId || null,
          areaSecondaryId1: taskData.areaSecondaryId1 || null,
          areaSecondaryId2: taskData.areaSecondaryId2 || null,
          subareaId: taskData.subareaId || null,
          subareaSecondaryId1: taskData.subareaSecondaryId1 || null,
          subareaSecondaryId2: taskData.subareaSecondaryId2 || null,
          elementId: [...AREAS, ...state.customAreas].find(area => area.id === taskData.areaId)?.elementId ?? taskData.elementId ?? 'terra',
          isCompleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          parentId: taskData.parentId || null,
          isAggregator: false,
          aggregatedScore: 0,
          isInProgress: false,
          elapsedSeconds: 0,
          lastStartedAt: null,
          childItems: [],
          isExpanded: false,
          sortOrder: taskData.sortOrder ?? (maxOrder + 1),
        };
        // Clareza do Planejamento (ADR-009): a root encargo made for a later day or a period. Steps have no agenda of their own.
        const planningBonus = newTask.parentId ? undefined : planningStampFor(newTask, [...state.tasks, ...planejadosGuardados(state.user)], new Date());
        if (planningBonus) newTask.planningBonus = planningBonus;
        const rootAction: Action = { ...newTask, parentId: null, lifecycleType: 'ACTION', semanticType: null, };
        set((state) => ({ actions: [...state.actions, rootAction], tasks: [newTask, ...state.tasks] }));
        return newTask;
      },
      
      updateTask: (taskId, updates) => {
        if ('dueDate' in updates || 'dueScope' in updates) {
          const current = get().tasks.find(task => task.id === taskId);
          const scope = 'dueScope' in updates ? updates.dueScope : current?.dueScope;
          const day = 'dueDate' in updates ? operationalDateKey(updates.dueDate) : operationalDateKey(current?.dueDate);
          const dueScope = scope === 'week' || scope === 'month' || scope === 'year' ? scope : null;
          updates = { ...updates, ...(dueScope || current?.dueScope || 'dueScope' in updates ? { dueScope } : {}), dueDate: dueScope ? periodDueDate(dueScope, day ?? new Date()) : day };
          // Clareza do Planejamento (ADR-009): paid once, the first time the encargo gets a later day or a period.
          if (current && !current.planningBonus) {
            const planningBonus = planningStampFor({ ...current, ...updates } as typeof current, [...get().tasks, ...planejadosGuardados(get().user)], new Date());
            if (planningBonus) updates = { ...updates, planningBonus };
          }
        }
        // An explicitly changed primary area and its element describe the same classification.
        // Keep the chosen element when removing a category; never rewrite historical XP receipts.
        if (updates.areaId) {
          const area = [...AREAS, ...get().customAreas].find(area => area.id === updates.areaId);
          if (area) updates = { ...updates, elementId: area.elementId };
        }
        set((state) => ({
          actions: state.actions.map((action) => action.id === taskId ? { ...action, ...updates, updatedAt: new Date() } : action),
          tasks: state.tasks.map((task) => task.id === taskId ? { ...task, ...updates, updatedAt: new Date() } : task),
        }));
      },
      
      deleteTask: (taskId) => {
        apagandoSemPerder(set, taskId, (state) => ({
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
          // No bonus for leaving the area out any more (Matheus, 10/12/2026): with no area the points wait for one.
          const hasCategory = true;
          
          // Voluntariado (ADR-019) has its own rule; every other encargo keeps the common one.
          const score = pontosDaAcao(task, timeMinutes) ?? calculateTaskScore(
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
              true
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
        const tasks = [...state.tasks].sort((a, b) => a.sortOrder - b.sortOrder);
        const currentIndex = tasks.findIndex(t => t.id === taskId);
        
        if (currentIndex > 0) {
          const current = tasks[currentIndex];
          const previous = tasks[currentIndex - 1];
          
          // Trocar sortOrder
          const tempOrder = current.sortOrder;
          current.sortOrder = previous.sortOrder;
          previous.sortOrder = tempOrder;
          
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
        const tasks = [...state.tasks].sort((a, b) => a.sortOrder - b.sortOrder);
        const currentIndex = tasks.findIndex(t => t.id === taskId);
        
        if (currentIndex < tasks.length - 1 && currentIndex >= 0) {
          const current = tasks[currentIndex];
          const next = tasks[currentIndex + 1];
          
          // Trocar sortOrder
          const tempOrder = current.sortOrder;
          current.sortOrder = next.sortOrder;
          next.sortOrder = tempOrder;
          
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
                ? { ...task, sortOrder: nextOrder }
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
            description: item.description || '',
            type: 'HABIT',
            lifecycleType: 'HABIT',
            areaId: item.areaId || task.areaId || getDefaultAreaIdForElement(parentElementId),
            subareaId: item.subareaId || null,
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
            areaSecondaryId1: null,
            areaSecondaryId2: null,
            subareaSecondaryId1: null,
            subareaSecondaryId2: null,
            lastStartedAt: null,
            sortOrder: item.sortOrder ?? 0,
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
            isAggregator: hasChildren,
            aggregatedScore: 0,
            isCompleted: false,
            childHabits,
            isInProgress: false,
            elapsedSeconds: 0,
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
          description: task.description || '',
          type: 'HABIT',
          lifecycleType: 'HABIT',
          areaId: task.areaId || getDefaultAreaIdForElement(task.elementId),
          subareaId: task.subareaId || null,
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
          areaSecondaryId1: task.areaSecondaryId1 ?? null,
          areaSecondaryId2: task.areaSecondaryId2 ?? null,
          subareaSecondaryId1: task.subareaSecondaryId1 ?? null,
          subareaSecondaryId2: task.subareaSecondaryId2 ?? null,
          lastStartedAt: null,
          sortOrder: Math.max(maxHabitOrder, maxSequenceOrder) + 1,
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
          isAggregator: hasChildren,
          aggregatedScore: 0,
          isCompleted: false,
          childHabits: mappedChildHabits,
          isInProgress: false,
          elapsedSeconds: 0,
          isExpanded: false,
          controlledBySequenceId: null,
        };

        const canonicalHabit: Action = { ...newHabit, parentId: null, lifecycleType: 'HABIT', semanticType: null, };
        set((state) => ({ actions: [...state.actions, canonicalHabit], habits: [...state.habits, newHabit] }));

        if (hasChildren) {
          get().calculateHabitAggregation(newHabit.id);
        }

        return newHabit;
      },

}) satisfies Partial<AppState>;
