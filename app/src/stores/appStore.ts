// ============================================
// CONSELHO ELEMENTAL - STORE ZUSTAND
// ============================================
// One store, its actions split by domain in src/stores/app/ (item 20).
import { carryStepCompletions, deriveActions } from '@/lib/domain/derive-actions';
import { refreshGoalCopies } from '@/lib/domain/goal-copies';
import { canonicalList } from '@/lib/domain/canonical-fields';
import { withHabitStreaks } from '@/lib/domain/derived-progress';
import { xpFromLedger, progressOf } from './app/helpers';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { progressStorage } from '@/lib/storage/progress-storage';
import type { AppState } from './app/types';
import { createCharacterSlice } from './app/character';
import { createTasksSlice } from './app/tasks';
import { createTaskStepsSlice } from './app/task-steps';
import { createHabitsSlice } from './app/habits';
import { createHabitChildrenSlice } from './app/habit-children';
import { createSequencesSlice } from './app/sequences';
import { createGoalsSlice } from './app/goals';
import { createDraftsSlice } from './app/drafts';
import { createReadingSlice } from './app/reading';
import { createTimerSlice } from './app/timer';
import { createHydrationSlice } from './app/hydration';
import { createBoticaSlice } from './app/botica';
import { createMareSlice } from './app/mare';
import { createRepousoSlice } from './app/repouso';
import { createOficioSlice } from './app/oficio';
import { createAlimentacaoSlice } from './app/alimentacao';
import { createIdiomasSlice } from './app/idiomas';
import { createOraculoSlice } from './app/oraculo';
import { createMetasDoCeuSlice } from './app/metas-do-ceu';
import { createAstrologiaSlice } from './app/astrologia';
import { createCofreSlice } from './app/cofre';
import { createLiceuSlice } from './app/liceu';
import { createAtelieSlice } from './app/atelie';
import { createMoradaSlice } from './app/morada';
import { createEspelhoSlice } from './app/espelho';
import { createGuardaRoupaSlice } from './app/guarda-roupa';
import { createProgressoSlice } from './app/progresso';
import { createListasSlice } from './app/listas';
import { createViagensSlice } from './app/viagens';
import { createDocumentosSlice } from './app/documentos';
import { createComprovantesSlice } from './app/comprovantes';
import { createCarreiraSlice } from './app/carreira';
import { createNegocioSlice } from './app/negocio';
import { createMeuDiarioSlice } from './app/meu-diario';
import { createJardimSlice } from './app/jardim';
import { createAltarSlice } from './app/altar';
import { createBestiarioSlice } from './app/bestiario';
import { acertandoChakras, createChakrasSlice } from './app/chakras';
import { createLacosSlice } from './app/lacos';
import { createArcadiaSlice } from './app/arcadia';
import { createEnfermariaSlice } from './app/enfermaria';
import { createBocaSlice } from './app/boca';

export const useAppStore = create<AppState>()(
  persist(
    (rawSet, get) => {
      /**
       * `actions` is derived from `tasks`/`habits` (item 11d, src/lib/domain/derive-actions.ts):
       * every update that touches any of the three rebuilds it, so it can no longer go stale.
       */
      const set = ((partial: unknown, replace?: boolean) => rawSet((state: AppState) => {
        const next = (typeof partial === 'function' ? (partial as (current: AppState) => Partial<AppState>)(state) : partial) as Partial<AppState>;
        if (!next || !('tasks' in next || 'habits' in next || 'actions' in next || 'quests' in next || 'projects' in next || 'executionLogs' in next || 'user' in next || 'sequenceMemberships' in next || 'books' in next)) return next;
        // One name per field (D.3, src/lib/domain/canonical-fields.ts), then the dates stamped only
        // on the old copy (steps completed before 11d) move into the steps.
        const listed = next.tasks ?? state.tasks, tasks = carryStepCompletions(canonicalList(listed, 'childItems'), next.actions ?? state.actions);
        // Each ciclo's streak follows its completions (item 13, src/lib/domain/derived-progress.ts).
        const listedHabits = next.habits ?? state.habits;
        const habits = withHabitStreaks(canonicalList(listedHabits, 'childHabits'), next.sequenceMemberships ?? state.sequenceMemberships);
        const quests = next.quests ?? state.quests, projects = next.projects ?? state.projects;
        // Copies inside journeys, grandes obras and missions follow their originals (item 11d-2).
        const goals = refreshGoalCopies(tasks, habits, quests, projects);
        // XP per element follows the ledger of what was executed (item 12).
        const user = next.user ?? state.user;
        const derivedUser = progressOf(xpFromLedger({ ...state, ...next, tasks, habits, quests: goals.quests, projects: goals.projects } as unknown as Record<string, unknown>, user),
          { tasks, habits, quests: goals.quests, projects: goals.projects });
        return { ...next, ...(tasks !== listed ? { tasks } : {}), ...(habits !== listedHabits ? { habits } : {}), actions: deriveActions(tasks, habits),
          ...(goals.quests !== quests ? { quests: goals.quests } : {}), ...(goals.projects !== projects ? { projects: goals.projects } : {}),
          ...(derivedUser !== user || 'user' in next ? { user: derivedUser } : {}) };
      }, replace as false)) as typeof rawSet;
      return ({
      ...createCharacterSlice(set, get),
      ...createTasksSlice(set, get),
      ...createTaskStepsSlice(set, get),
      ...createHabitsSlice(set, get),
      ...acertandoChakras(get, createHabitChildrenSlice(set, get)),
      ...createSequencesSlice(set, get),
      ...createGoalsSlice(set, get),
      ...createDraftsSlice(set, get),
      ...createReadingSlice(set, get),
      ...createTimerSlice(set, get),
      ...createHydrationSlice(set, get),
      ...createBoticaSlice(set, get),
      ...createMareSlice(set, get),
      ...createRepousoSlice(set, get),
      ...createOficioSlice(set, get),
      ...createAlimentacaoSlice(set, get),
      ...createIdiomasSlice(set, get),
      ...createOraculoSlice(set),
      ...createMetasDoCeuSlice(set, get),
      ...createAstrologiaSlice(set),
      ...createCofreSlice(set, get),
      ...createLiceuSlice(set, get),
      ...createAtelieSlice(set, get),
      ...createMoradaSlice(set, get),
      ...createEspelhoSlice(set, get),
      ...createGuardaRoupaSlice(set, get),
      ...createProgressoSlice(set, get),
      ...createListasSlice(set, get),
      ...createViagensSlice(set, get),
      ...createDocumentosSlice(set, get),
      ...createComprovantesSlice(set, get),
      ...createCarreiraSlice(set, get),
      ...createNegocioSlice(set, get),
      ...createMeuDiarioSlice(set, get),
      ...createJardimSlice(set, get),
      ...createBestiarioSlice(set, get),
      ...createAltarSlice(set, get),
      ...createChakrasSlice(set, get),
      ...createLacosSlice(set, get),
      ...createArcadiaSlice(set, get),
      ...createEnfermariaSlice(set, get),
      ...createBocaSlice(set, get),
    });
    },
    {
      name: 'conselho-elemental-storage',
      // IndexedDB through a copy in memory (src/lib/storage/progress-storage.ts).
      storage: createJSONStorage(() => progressStorage()),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Derived values (actions, goal copies, XP) are rebuilt on load, writing only if something changed.
        const tasks = state.tasks ?? [], carried = carryStepCompletions(tasks, state.actions);
        const goals = refreshGoalCopies(carried, state.habits ?? [], state.quests ?? [], state.projects ?? []);
        if (carried !== tasks || canonicalList(state.habits ?? [], 'childHabits') !== (state.habits ?? []) || canonicalList(tasks, 'childItems') !== tasks || goals.quests !== state.quests || goals.projects !== state.projects
          || xpFromLedger(state as unknown as Record<string, unknown>, state.user) !== state.user
          || JSON.stringify(deriveActions(carried, state.habits ?? [])) !== JSON.stringify(state.actions ?? [])) state.refreshDerived();
        state.renomearCicloDoCaldeirao();
        state.acertarLiceu();
        state.acertarAtelie();
        state.trazerPlantasDaMorada();
        state.acertarMorada();
        state.acertarJardim();
        state.acertarBestiario();
        state.acertarAltar();
      },
      partialize: (state) => ({
        executionLogs: state.executionLogs,
        user: state.user,
        onboarding: state.onboarding,
        customAreas: state.customAreas,
        customSubareas: state.customSubareas,
        actions: state.actions,
        tasks: state.tasks,
        habits: state.habits,
        cycleSequences: state.cycleSequences,
        sequenceMemberships: state.sequenceMemberships,
        commitments: state.commitments,
        projects: state.projects,
        quests: state.quests,
        drafts: state.drafts,
        books: state.books,
        mares: state.mares,
        workJobs: state.workJobs,
        workExceptions: state.workExceptions,
        workShifts: state.workShifts,
        sleepEntries: state.sleepEntries,
        foodEntries: state.foodEntries,
        pantryFoods: state.pantryFoods,
        idiomas: state.idiomas,
        leiturasDoOraculo: state.leiturasDoOraculo,
        notasDoOraculo: state.notasDoOraculo,
        tiragensDoOraculo: state.tiragensDoOraculo,
        cuidadosDoBaralho: state.cuidadosDoBaralho,
        estudoDoOraculo: state.estudoDoOraculo,
        baralhosDoOraculo: state.baralhosDoOraculo,
        consultasDoOraculo: state.consultasDoOraculo,
        metasDoCeu: state.metasDoCeu,
        pessoasDoAstrolabio: state.pessoasDoAstrolabio,
        diarioDoCeu: state.diarioDoCeu,
        cofreItens: state.cofreItens,
        cofreLancamentos: state.cofreLancamentos,
        leiturasDosChakras: state.leiturasDosChakras,
        liceuItens: state.liceuItens,
        liceuRegistros: state.liceuRegistros,
        lacosItens: state.lacosItens,
        lacosMomentos: state.lacosMomentos,
        saudeItens: state.saudeItens,
        saudeRegistros: state.saudeRegistros,
        atelieItens: state.atelieItens,
        atelieRegistros: state.atelieRegistros,
        moradaItens: state.moradaItens,
        moradaRegistros: state.moradaRegistros,
        espelhoItens: state.espelhoItens,
        arcadiaItens: state.arcadiaItens,
        arcadiaRegistros: state.arcadiaRegistros,
        listasItens: state.listasItens,
        alimentosEmCasa: state.alimentosEmCasa,
        jardimItens: state.jardimItens,
        jardimRegistros: state.jardimRegistros,
        bestiarioItens: state.bestiarioItens,
        bestiarioRegistros: state.bestiarioRegistros,
        altarItens: state.altarItens,
        altarRegistros: state.altarRegistros,
      }),
    }
  )
);
