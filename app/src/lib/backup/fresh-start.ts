/**
 * The fresh start (Matheus, 02/12/2026): the progress saved before it (other format, profiles, the
 * old training system) is not carried over. A device that still holds anything from before is
 * cleared once, as after an account deletion, and the person signs in again; the account itself
 * starts empty on the server. A device marks that it has started fresh, so this runs only once.
 *
 * Pure decision plus the storage marker; clearing uses `wipeThisDevice`.
 */
import { STORE_KEYS } from './progress-backup';

export const FRESH_START_KEY = 'conselho-elemental-fresh-start-v1';
export const FRESH_START_NOTICE_KEY = 'conselho-elemental-fresh-start-notice';

type Read = Pick<Storage, 'getItem' | 'length' | 'key'>;

/** Anything this app kept on the device before the fresh start (progress, account links, access). */
function heldAnything(storage: Read): boolean {
  if (storage.getItem(STORE_KEYS.core) !== null || storage.getItem(STORE_KEYS.fitness) !== null) return true;
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key && (key.startsWith('conselho-elemental-') || key.startsWith('dominio-do-mago-') || key.startsWith('sb-'))) return true;
  }
  return false;
}

/**
 * What opening the app must do first: `'clear'` when this device holds something from before the
 * fresh start, `'mark'` when it is new (only the marker is written), `'none'` when already marked.
 */
export function freshStartStep(storage: Read): 'clear' | 'mark' | 'none' {
  if (storage.getItem(FRESH_START_KEY) === 'done') return 'none';
  return heldAnything(storage) ? 'clear' : 'mark';
}

/** The notice the sign-in screen shows once, after this device was cleared for the fresh start. */
export function takeFreshStartNotice(storage: Pick<Storage, 'getItem' | 'removeItem'> | undefined): boolean {
  try {
    if (storage?.getItem(FRESH_START_NOTICE_KEY) !== '1') return false;
    storage.removeItem(FRESH_START_NOTICE_KEY);
    return true;
  } catch {
    return false;
  }
}
