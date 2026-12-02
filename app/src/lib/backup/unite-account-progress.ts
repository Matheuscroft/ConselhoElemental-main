import { ACCOUNT_BINDING_KEY, sealAccountBinding } from './account-binding';
import { ACCOUNT_INTENT_KEY, accountBaselineDigest, accountDigest } from './account-intent';
import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import type { createAccountTransport } from './account-transport';
import { emptyProgressSnapshot } from './new-account-progress';
import { STORE_KEYS, type ProgressSnapshot } from './progress-backup';
import { LOCAL_PROGRESS_MODE_KEY, localProgressMode } from './progress-mode';
import { PROGRESS_SESSION_LOCK } from './progress-startup';
import { RESTORE_JOURNAL_KEY, type RestoreStorage } from './restore-journal';
import { validateStoredProgress } from './stored-progress';
import { progressOfRows, readWholeAccount, type SyncTransport } from '@/lib/sync/record-sync';
import { pairOfStates } from '@/lib/sync/saved-progress';

interface Context { origin: string; storage: () => RestoreStorage; locks?: Pick<LockManager, 'request'>; isCurrent: () => boolean }
type Transport = ReturnType<typeof createAccountTransport>;
type Pair = { core: string; fitness: string };

const envelope = (archive: ProgressSnapshot['stores']['core']) => JSON.stringify({ state: archive.state, version: archive.version });
const pairOf = (snapshot: ProgressSnapshot): Pair => ({ core: envelope(snapshot.stores.core), fitness: envelope(snapshot.stores.fitness) });
function write(storage: RestoreStorage, key: string, value: string | null) {
  if (value === null) storage.removeItem(key); else storage.setItem(key, value);
  if (storage.getItem(key) !== value) throw new Error('O navegador não confirmou a gravação. Seu progresso continua neste aparelho e na conta.');
}

/**
 * Links a device that is not linked yet to the account it signed in with (Matheus, 30/11/2026:
 * "o primeiro login junta tudo sozinho"). Nothing is written on the account here: the live sync's
 * first round does that (ADR-005).
 *
 * - The account holds rows: a device with no progress of its own takes them as they are; a device
 *   with progress keeps it, and the first sync unites both, record by record.
 * - Nothing in the account and nothing here: a new journey starts on this device.
 *
 * A send of the former single archive left halfway on this device is dropped: its edits are in the progress here.
 */
export async function uniteAccountProgress(context: Context, input: { userId: string; keepLocal?: boolean }, transport: Transport, records: SyncTransport): Promise<{ bindingRaw: string }> {
  if (!context.locks) throw new Error('Este navegador não oferece a coordenação necessária.');
  return context.locks.request(PROGRESS_SESSION_LOCK, { mode: 'exclusive', ifAvailable: true }, async lock => {
    if (!lock) throw new Error('O app está aberto em outra aba. Feche-a e entre de novo.');
    const storage = context.storage();
    const changed = () => new Error('O progresso mudou enquanto era juntado. Entre de novo para continuar.');
    if ([ACCOUNT_BINDING_KEY, ACCOUNT_RESOLUTION_KEY, RESTORE_JOURNAL_KEY].some(key => storage.getItem(key) !== null)) {
      throw new Error('Há uma conexão pela metade neste aparelho. Entre de novo para concluí-la.');
    }
    if ((await transport.verifyIdentity()).userId !== input.userId) throw new Error('Entre na conta deste progresso.');
    const before = { core: storage.getItem(STORE_KEYS.core), fitness: storage.getItem(STORE_KEYS.fitness) };
    const keepLocal = input.keepLocal !== false;
    const local = keepLocal ? validateStoredProgress(before, context.origin) : null;
    if (keepLocal && !local) throw new Error('O progresso deste aparelho está incompleto. Nada foi alterado.');

    let next: Pair | null = null;
    const revision = crypto.randomUUID(), archiveSha256 = await accountDigest('');
    const account = await readWholeAccount(records);
    if (account.rows.length) {
      if (!local) {
        const states = progressOfRows(account.rows);
        if (!states) throw changed();
        next = pairOfStates(states);
      }
    } else if (!local) next = pairOf(emptyProgressSnapshot(context.origin));

    if (!context.isCurrent() || storage.getItem(STORE_KEYS.core) !== before.core || storage.getItem(STORE_KEYS.fitness) !== before.fitness) throw changed();
    // Interrupted between these writes, the device is still unlinked: the next sign-in links it
    // again, and uniting what was already united loses nothing.
    if (next) { write(storage, STORE_KEYS.core, next.core); write(storage, STORE_KEYS.fitness, next.fitness); }
    write(storage, LOCAL_PROGRESS_MODE_KEY, storage.getItem(LOCAL_PROGRESS_MODE_KEY) ?? localProgressMode(context.origin));
    if (storage.getItem(ACCOUNT_INTENT_KEY) !== null) write(storage, ACCOUNT_INTENT_KEY, null);
    // The link names the account; its revision fields are kept only for the link's format (no archive any more).
    const bindingRaw = await sealAccountBinding({ format: 'conselho-elemental-account-binding', version: 1, origin: context.origin, userId: input.userId,
      operationId: crypto.randomUUID(), revision, expectedRevision: revision, archiveSha256,
      createdAt: new Date().toISOString(), baselineDigest: await accountBaselineDigest(storage) });
    write(storage, ACCOUNT_BINDING_KEY, bindingRaw);
    return { bindingRaw };
  });
}
