import { apagandoSemPerder } from './preservando';
/** Grandes obras, missões e jornadas. */
import { achievementPlan, achievementXpKeys } from '@/lib/achievement-completion';
import { collectLedger, goalResonanceBasis, roundXp, RESONANCE } from '@/lib/domain/ledger';
import type { Project, Quest, Mission } from '@/types';
import { AREAS } from '@/constants';
import type { AppState, StoreGet, StoreSet } from './types';

export const createGoalsSlice = (set: StoreSet, get: StoreGet) => ({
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
      
      setAchievementCompleted: (kind, id, completed, signature) => {
        const state = get();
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
        const basis = completed && !claimed ? goalResonanceBasis(collectLedger({ core: state as unknown as Record<string, unknown> }),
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
        apagandoSemPerder(set, projectId, (state) => ({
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
        apagandoSemPerder(set, questId, (state) => ({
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
      
}) satisfies Partial<AppState>;
