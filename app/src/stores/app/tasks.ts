/** Encargos (rituais) e seus passos. */
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { withTaskXpUpdate } from '@/lib/task-rewards';
import type { Task, Habit, ElementId, Action, TaskItem, SemanticType } from '@/types';
import { AREAS, DEFAULT_SCORES, EFFORT_MULTIPLIERS, calculateTaskScore } from '@/constants';
import { getDefaultAreaIdForElement } from './helpers';
import type { AppState, StoreGet, StoreSet } from './types';

export const createTasksSlice = (set: StoreSet, get: StoreGet) => ({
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
      
}) satisfies Partial<AppState>;
