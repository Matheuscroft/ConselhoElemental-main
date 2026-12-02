/** Passos dos encargos (itens filhos), sua conclusão e a soma da árvore. */
import { withTaskXpUpdate } from '@/lib/task-rewards';
import type { Task, Action, TaskItem, SemanticType } from '@/types';
import { AREAS, EFFORT_MULTIPLIERS } from '@/constants';
import type { AppState, StoreGet, StoreSet } from './types';

export const createTaskStepsSlice = (set: StoreSet, get: StoreGet) => ({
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
