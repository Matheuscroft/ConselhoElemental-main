import { ACCOUNT_BINDING_KEY, sealAccountBinding } from './account-binding';
import { ACCOUNT_INTENT_KEY, accountDigest } from './account-intent';
import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { mergeProgressSnapshots } from './account-merge';
import { saveSyncBase } from './account-sync-base';
import type { createAccountTransport } from './account-transport';
import { auditCriticalProgress } from './critical-progress';
import { inspectProgressBackup, STORE_KEYS, type ProgressSnapshot } from './progress-backup';
import { LOCAL_PROGRESS_MODE_KEY, localProgressMode } from './progress-mode';
import { PROGRESS_SESSION_LOCK } from './progress-startup';
import { RESTORE_JOURNAL_KEY, type RestoreStorage } from './restore-journal';
import { validateStoredProgress } from './stored-progress';

interface Context { origin: string; storage: () => RestoreStorage; locks?: Pick<LockManager, 'request'>; isCurrent: () => boolean }
type Transport = ReturnType<typeof createAccountTransport>;

const envelope = (archive: ProgressSnapshot['stores']['core']) => JSON.stringify({ state: archive.state, version: archive.version });
const audited = (snapshot: ProgressSnapshot) => { const audit = auditCriticalProgress(snapshot); return !audit.issues.length && !audit.truncated; };
function write(storage: RestoreStorage, key: string, value: string | null) {
  if (value === null) storage.removeItem(key); else storage.setItem(key, value);
  if (storage.getItem(key) !== value) throw new Error('O navegador não confirmou a gravação. Seu progresso continua neste aparelho e na conta.');
}

/**
 * First sign-in of a device that has progress, on an account that has progress
 * too (Matheus, 30/11/2026: "o primeiro login junta tudo sozinho").
 *
 * There is no common base, so the two are united (`account-merge.ts` without a
 * base): every record from both sides is kept, a record present on both keeps
 * one version, XP counters keep the larger value. The result is written here and
 * the device is bound to the account's current revision with that revision's
 * digest as baseline, which is exactly the state the live sync leaves after
 * bringing another device's changes: its first round sends the union with a CAS
 * on that revision. Nothing is written on the account here.
 *
 * A device with no progress of its own (`keepLocal: false`) simply takes the
 * account's progress, bound so the live sync sees nothing to send. This replaced
 * the old "choice of versions" journal for that case (item 9b, 30/11/2026).
 */
export async function uniteAccountProgress(context: Context, input: { userId: string; keepLocal?: boolean }, transport: Transport): Promise<{ bindingRaw: string }> {
  if (!context.locks) throw new Error('Este navegador não oferece a coordenação necessária.');
  return context.locks.request(PROGRESS_SESSION_LOCK, { mode: 'exclusive', ifAvailable: true }, async lock => {
    if (!lock) throw new Error('O app está aberto em outra aba. Feche-a e entre de novo.');
    const storage = context.storage();
    const changed = () => new Error('O progresso mudou enquanto era juntado. Entre de novo para continuar.');
    if ([ACCOUNT_BINDING_KEY, ACCOUNT_INTENT_KEY, ACCOUNT_RESOLUTION_KEY, RESTORE_JOURNAL_KEY].some(key => storage.getItem(key) !== null)) {
      throw new Error('Há uma conexão pela metade neste aparelho. Entre de novo para concluí-la.');
    }
    if ((await transport.verifyIdentity()).userId !== input.userId) throw new Error('Entre na conta deste progresso.');
    const remote = await transport.readProgress(input.userId) as { kind?: unknown; archive?: unknown; revision?: unknown } | null;
    if (!remote || remote.kind !== 'snapshot' || typeof remote.archive !== 'string' || typeof remote.revision !== 'string') throw changed();
    const before = { core: storage.getItem(STORE_KEYS.core), fitness: storage.getItem(STORE_KEYS.fitness) };
    const keepLocal = input.keepLocal !== false;
    const local = keepLocal ? validateStoredProgress(before, context.origin) : null;
    if (keepLocal && !local) throw new Error('O progresso deste aparelho está incompleto. Nada foi alterado.');
    const { backup: online } = await inspectProgressBackup(remote.archive);
    if (!audited(online)) throw new Error('O progresso da conta precisa de revisão. Nada foi alterado.');
    const united = local ? mergeProgressSnapshots(null, local, online).snapshot : online;
    if (!audited(united)) throw new Error('O progresso deste aparelho e o da conta não puderam ser juntados sozinhos. Nada foi alterado.');
    const archiveSha256 = await accountDigest(remote.archive);
    const onlineDigest = await accountDigest(JSON.stringify({ core: envelope(online.stores.core), fitness: envelope(online.stores.fitness) }));
    const bindingRaw = await sealAccountBinding({ format: 'conselho-elemental-account-binding', version: 1, origin: context.origin, userId: input.userId,
      operationId: crypto.randomUUID(), revision: remote.revision, expectedRevision: remote.revision, archiveSha256,
      createdAt: new Date().toISOString(), baselineDigest: onlineDigest });
    if (!context.isCurrent() || storage.getItem(STORE_KEYS.core) !== before.core || storage.getItem(STORE_KEYS.fitness) !== before.fitness) throw changed();
    // Interrupted between these writes, the device is still unbound: the next
    // sign-in unites again, and a union of a union loses nothing.
    write(storage, STORE_KEYS.core, envelope(united.stores.core));
    write(storage, STORE_KEYS.fitness, envelope(united.stores.fitness));
    write(storage, LOCAL_PROGRESS_MODE_KEY, storage.getItem(LOCAL_PROGRESS_MODE_KEY) ?? localProgressMode(context.origin));
    await saveSyncBase(storage, remote.archive, archiveSha256);
    write(storage, ACCOUNT_BINDING_KEY, bindingRaw);
    return { bindingRaw };
  });
}
