/** Rascunhos da Forja. */
import { RESONANCE } from '@/lib/domain/ledger';
import type { Draft } from '@/types';
import { AREAS, DEFAULT_SCORES } from '@/constants';
import type { AppState, StoreGet, StoreSet } from './types';

export const createDraftsSlice = (set: StoreSet, get: StoreGet) => ({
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
      
      convertDraft: (draftId, type, proposta) => {
        const { drafts } = get();
        const draft = drafts.find((d) => d.id === draftId);
        if (!draft) return null;
        // The proposed area, only when it exists; its element is the item's (no area: no category, as before).
        const area = proposta?.areaId ? [...AREAS, ...get().customAreas].find((item) => item.id === proposta.areaId) : undefined;
        const subareaId = area && proposta?.subareaId ? proposta.subareaId : null;
        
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
              areaId: area?.id ?? null, // Sem área: os pontos ficam guardados até escolher uma
              ...(subareaId ? { subareaId } : {}),
              elementId: area?.elementId ?? 'terra',
              ...(proposta?.dueDate ? { dueDate: proposta.dueDate, ...(proposta.dueScope ? { dueScope: proposta.dueScope } : {}) } : {}),
            });
            newId = task.id;
            break;
          }
          case 'HABIT': {
            const habit = get().addHabit({
              title: draft.title,
              description: draft.notes || '',
              areaId: area?.id ?? 'sem-categoria',
              ...(subareaId ? { subareaId } : {}),
              elementId: area?.elementId ?? 'terra',
              plannedTimeMinutes: DEFAULT_SCORES.CICLO.plannedTimeMinutes,
              plannedPoints: DEFAULT_SCORES.CICLO.plannedPoints,
              recurrenceType: proposta?.recurrenceType ?? 'DAILY',
              ...(proposta?.recurrenceType && proposta.recurrenceConfig ? { recurrenceConfig: proposta.recurrenceConfig } : {}),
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
      
}) satisfies Partial<AppState>;
