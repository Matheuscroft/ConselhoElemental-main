import { version } from '../../../package.json';
import { createInitialUser, createInitialOnboarding } from '../initial-character';
import { accountConfirmationRedirect } from './account-access';
import { BACKUP_FORMAT, FITNESS_STORE_VERSION, STORE_KEYS, type ProgressSnapshot } from './progress-backup';

/** Persist's existing empty projections, using the same character defaults as appStore.
 * Fitness catalogs remain the responsibility of its existing hydration path. */
export function createNewProgressSnapshot(origin: string): ProgressSnapshot {
  accountConfirmationRedirect(origin);
  return emptyProgressSnapshot(origin);
}
/** A new journey: the character and nothing else. */
export function emptyProgressSnapshot(origin: string): ProgressSnapshot {
  return {
    format: BACKUP_FORMAT, schemaVersion: 1, appVersion: version, createdAt: new Date().toISOString(),
    source: { origin },
    stores: {
      core: { key: STORE_KEYS.core, version: 0, state: {
        executionLogs: [],
        user: createInitialUser(), onboarding: createInitialOnboarding(),
        customAreas: [], customSubareas: {},
        actions: [], tasks: [], habits: [], cycleSequences: [], sequenceMemberships: [],
        commitments: [], projects: [], quests: [], drafts: [], books: [], mares: [], workJobs: [], workExceptions: [], workShifts: [], sleepEntries: [], foodEntries: [], pantryFoods: [], idiomas: [], leiturasDoOraculo: [], notasDoOraculo: [], tiragensDoOraculo: [], cuidadosDoBaralho: [], estudoDoOraculo: [], baralhosDoOraculo: [], consultasDoOraculo: [], metasDoCeu: [], pessoasDoAstrolabio: [], diarioDoCeu: [], cofreItens: [], cofreLancamentos: [], leiturasDosChakras: [], liceuItens: [], liceuRegistros: [], lacosItens: [], lacosMomentos: [], saudeItens: [], saudeRegistros: [], atelieItens: [], atelieRegistros: [], moradaItens: [], moradaRegistros: [], espelhoItens: [], arcadiaItens: [], arcadiaRegistros: [], listasItens: [], alimentosEmCasa: [], jardimItens: [], jardimRegistros: [], bestiarioItens: [], bestiarioRegistros: [], altarItens: [], altarRegistros: [],
      } },
      fitness: { key: STORE_KEYS.fitness, version: FITNESS_STORE_VERSION, state: {
        customExercises: [], templates: [], activeNativeSession: null, nativeHistory: [], nativeCheckins: {}, bodyMeasurements: [], ratings: [],
      } },
    },
  };
}
