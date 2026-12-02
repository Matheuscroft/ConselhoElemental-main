/**
 * The bridge between what the browser keeps (the two store envelopes, in the app's memory shape)
 * and what the per-record sync works on (format 2, `records.ts`). Pure.
 */
import { FITNESS_STORE_VERSION } from '@/lib/backup/progress-backup';
import { validateStoredProgress } from '@/lib/backup/stored-progress';
import { decodeCore, encodeCoreFaithfully } from '@/lib/domain/format2';
import type { SavedStates } from './records';

export interface StoredPair { core: string | null; fitness: string | null }

/** The progress kept here, as saved (format 2); `null` when there is none or it cannot be saved exactly. */
export function readSavedStates(pair: StoredPair, origin: string): SavedStates | null {
  const snapshot = validateStoredProgress(pair, origin);
  if (!snapshot) return null;
  const core = encodeCoreFaithfully(snapshot.stores.core.state);
  if (!core) return null;
  return JSON.parse(JSON.stringify({ core, fitness: snapshot.stores.fitness.state })) as SavedStates;
}

/** The two envelopes the stores read, from saved progress. */
export function pairOfStates(states: SavedStates): { core: string; fitness: string } {
  return {
    core: JSON.stringify({ state: decodeCore(states.core), version: 0 }),
    fitness: JSON.stringify({ state: states.fitness, version: FITNESS_STORE_VERSION }),
  };
}
