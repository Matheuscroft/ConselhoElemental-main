import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { ACCOUNT_TRANSFER_WRITES_RELEASED } from './account-release';
import { ACCOUNT_BINDING_KEY, inspectAccountBinding, sealAccountBinding } from './account-binding';
import { ACCOUNT_INTENT_KEY, accountBaselineDigest, accountDigest, inspectAccountIntent, sealAccountIntent } from './account-intent';
import { createAccountTransport, isAccountRevisionConflict, isTransientAccountError, type AccountRpcClient } from './account-transport';
import { createProgressBackup, inspectProgressBackup, SAVED_FORMAT, STORE_KEYS, type ProgressSnapshot } from './progress-backup';
import { validateStoredProgress } from './stored-progress';
import { auditCriticalProgress } from './critical-progress';
import { RESTORE_JOURNAL_KEY, type RestoreStorage } from './restore-journal';
import { LOCAL_PROGRESS_MODE_KEY, localProgressMode, validateLocalProgressMode } from './progress-mode';
import { mergeProgressSnapshots, sameProgressContent } from './account-merge';
import { hasSyncBase, loadSyncBase, saveSyncBase } from './account-sync-base';
import { deleteAccountOnServer } from './account-delete';
import { changeAccountPassword, type PasswordClient } from './account-password';

export interface LiveAccountSession {
  client: AccountRpcClient;
  dispose: () => void;
  userId: string;
  email?: string;
  bindingRaw: string;
  allProfilesConfirmed: true;
  startRefresh?: (onFailure: () => void) => () => void;
  watchIdentity?: (invalidate: () => void) => () => void;
  activateResume?: () => void;
  forgetResume?: () => void;
}
export type AccountSyncStatus = 'idle' | 'offline' | 'checking' | 'saving' | 'saved' | 'retrying' | 'pending' | 'blocked' | 'stopped' | 'following';
export interface AccountSyncView { status: AccountSyncStatus; message: string; lastSavedAt?: string; email?: string }
export interface StorePair { core: string; fitness: string }
interface Options {
  origin: string;
  storage: RestoreStorage;
  /** Connected session. Absent when the app opened without a connection: then `connect` is required. */
  session?: LiveAccountSession;
  /** Who this device is bound to, for an app opened before the session could be validated. */
  identity?: { userId: string; bindingRaw: string; email?: string };
  /** Validates the saved access once the connection returns. Never asks the user for anything. */
  connect?: () => Promise<LiveAccountSession>;
  /** Called with each newly connected session (identity watch, token refresh). */
  onSession?: (session: LiveAccountSession) => void;
  /** Loads freshly written projections into the running stores (rehydrate). */
  apply?: (pair: StorePair) => void | Promise<void>;
  /** Must remain true only during this document's exclusive progress lease. */
  isExclusive: () => boolean;
  isOnline?: () => boolean;
  /**
   * Asks the server whether this account was deleted on another device (only a clear yes counts).
   * When it was, `onAccountDeleted` erases this device's copy (Matheus, 01/12/2026).
   */
  accountDeleted?: () => Promise<boolean>;
  onAccountDeleted?: () => void | Promise<void>;
  /** Timer seam for tests. */
  schedule?: (task: () => void, ms: number) => () => void;
}

const RETRY_STEPS_MS = [5_000, 15_000, 30_000, 60_000, 120_000, 300_000];
const MAX_ROUNDS = 4;
class SyncBlocked extends Error { constructor(message: string) { super(message); this.name = 'SyncBlocked'; } }
const blocked = (message: string): never => { throw new SyncBlocked(message); };

/**
 * One in-memory coordinator per document, under the exclusive progress lease.
 *
 * Automatic two-way sync of the full progress archive:
 * 1. A send interrupted before its receipt is settled by asking the account for
 *    that receipt: adopted if it arrived, dropped if not (this device still has
 *    every edit it carried, so nothing is resent blindly and nothing is lost).
 * 2. The account's revision is read. Same as ours: local edits, if any, are sent
 *    with a CAS on that revision.
 * 3. Another device moved it: the account's version is merged with this device's
 *    against their common base (`account-merge.ts`), written here, loaded into
 *    the running stores, and the result is sent back with a CAS. A CAS refusal
 *    means a third save landed meanwhile; the round simply runs again.
 * Network failures retry with backoff; no connection waits for `online`. Only an
 * identity mismatch, an emptied or legacy account, or data that fails the audit
 * stop the sync (`blocked`) and send the person to the review screen.
 */
export function createLiveAccountSync(options: Options) {
  if (!ACCOUNT_TRANSFER_WRITES_RELEASED) throw new Error('A sincronização ainda não foi liberada.');
  const { origin, storage, isExclusive } = options;
  let session: LiveAccountSession | null = options.session ? { ...options.session } : null;
  if ((session && session.allProfilesConfirmed !== true) || !isExclusive()) throw new Error('Confirme a sessão exclusiva e o envio do progresso deste aparelho.');
  if (!session && (!options.identity || !options.connect)) throw new Error('Confirme a sessão exclusiva e o envio do progresso deste aparelho.');
  const userId = session?.userId ?? options.identity!.userId;
  let active = true, generation = 0, bindingRaw = session?.bindingRaw ?? options.identity!.bindingRaw;
  let job: Promise<void> | null = null, failures = 0, cancelRetry: (() => void) | undefined;
  const later = options.schedule ?? ((task: () => void, ms: number) => { const id = setTimeout(task, ms); return () => clearTimeout(id); });
  let view: Readonly<AccountSyncView> = Object.freeze({ status: 'idle', message: 'Suas alterações são salvas na conta automaticamente.', email: session?.email ?? options.identity?.email });
  const listeners = new Set<() => void>();
  const set = (status: AccountSyncStatus, message: string) => {
    if (view.status === status && view.message === message) return;
    view = Object.freeze({ ...view, status, message }); for (const notify of listeners) notify();
  };
  const current = (token: number) => active && token === generation && isExclusive()
    && storage.getItem(ACCOUNT_RESOLUTION_KEY) === null && storage.getItem(ACCOUNT_BINDING_KEY) === bindingRaw && storage.getItem(RESTORE_JOURNAL_KEY) === null;
  const check = (token: number) => { if (!current(token)) throw new SyncBlocked('A sessão ou o progresso mudou. Confira a conta antes de continuar.'); };
  const write = (key: string, value: string | null) => {
    if (value === null) storage.removeItem(key); else storage.setItem(key, value);
    if (storage.getItem(key) !== value) throw new SyncBlocked('O navegador não confirmou a gravação. Preserve a tentativa e a cópia local.');
  };
  const readPair = () => ({ core: storage.getItem(STORE_KEYS.core), fitness: storage.getItem(STORE_KEYS.fitness) });
  const samePair = (pair: ReturnType<typeof readPair>) => { const now = readPair(); return now.core === pair.core && now.fitness === pair.fitness; };
  const envelope = (archive: ProgressSnapshot['stores']['core']) => JSON.stringify({ state: archive.state, version: archive.version });
  const audited = (snapshot: ProgressSnapshot) => { const audit = auditCriticalProgress(snapshot); return !audit.issues.length && !audit.truncated; };

  function stop() {
    if (!active) return;
    active = false; generation++; cancelRetry?.(); cancelRetry = undefined; session?.dispose();
    set('stopped', 'Sincronização pausada. Suas edições permanecem neste aparelho.');
  }
  function forgetAccess() {
    let forgotten = true;
    try { session?.forgetResume?.(); } catch { forgotten = false; }
    stop();
    return forgotten;
  }

  /**
   * The account stopped answering for this device (access refused, identity gone, progress missing):
   * if the server confirms it was deleted on another device, sync stops for good and the device forgets it.
   */
  async function deletedElsewhere(): Promise<boolean> {
    let deleted = false;
    try { deleted = await options.accountDeleted?.() === true; } catch { deleted = false; }
    if (!deleted) return false;
    active = false; generation++; cancelRetry?.(); cancelRetry = undefined; session?.dispose();
    set('stopped', 'Esta conta foi excluída em outro aparelho. Os dados deste aparelho também serão apagados.');
    await options.onAccountDeleted?.();
    return true;
  }

  async function connected(token: number): Promise<LiveAccountSession> {
    if (session) return session;
    let next: LiveAccountSession;
    try { next = await options.connect!(); }
    catch (error) {
      const name = error instanceof Error ? error.name : '';
      const code = error && typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
      const passing = error instanceof TypeError || isTransientAccountError(error)
        || (name === 'AccountAuthError' && (code === 'network' || /^http_(5\d\d|429)$/.test(code) || code === 'over_request_rate_limit'));
      if (!passing) blocked('Entre novamente na conta para voltar a sincronizar. Suas edições continuam neste aparelho.');
      const transient = new Error('Sem conexão com a conta. Suas edições continuam neste aparelho.'); transient.name = 'AccountTransientError'; throw transient;
    }
    if (!active || token !== generation) { next.dispose(); throw new SyncBlocked('A sessão mudou durante a conexão.'); }
    if (next.userId !== userId || next.allProfilesConfirmed !== true) { next.dispose(); blocked('A conta conectada não corresponde ao progresso deste aparelho.'); }
    session = { ...next, bindingRaw };
    view = Object.freeze({ ...view, email: next.email ?? view.email });
    options.onSession?.(session);
    return session;
  }

  /** An interrupted send: adopt it if the account has its receipt, otherwise drop it. */
  async function settleIntent(token: number, transport: ReturnType<typeof createAccountTransport>) {
    const raw = storage.getItem(ACCOUNT_INTENT_KEY);
    if (raw === null) return;
    const intent = await inspectAccountIntent(raw, origin); check(token);
    if (intent.userId !== userId) blocked('Há um envio pendente de outra conta neste aparelho. Confira as versões.');
    const command = await transport.prepare({ archive: intent.archive, expectedRevision: intent.expectedRevision, operationId: intent.operationId, allProfilesConfirmed: true });
    const receipt = await transport.getReceipt(command); check(token);
    if (storage.getItem(ACCOUNT_INTENT_KEY) !== raw) throw new SyncBlocked('A tentativa mudou durante a conferência.');
    if (receipt) {
      const next = await sealAccountBinding({ format: 'conselho-elemental-account-binding', version: 1, origin, ...receipt, baselineDigest: intent.baselineDigest });
      check(token);
      write(LOCAL_PROGRESS_MODE_KEY, intent.localMode ?? localProgressMode(origin));
      write(ACCOUNT_BINDING_KEY, next); bindingRaw = next;
      await saveSyncBase(storage, intent.archive, receipt.archiveSha256);
    }
    write(ACCOUNT_INTENT_KEY, null);
  }

  async function push(token: number, transport: ReturnType<typeof createAccountTransport>, expectedRevision: string, pair: ReturnType<typeof readPair>, digest: string): Promise<'done' | 'again'> {
    const snapshot = validateStoredProgress(pair, origin);
    if (!snapshot) blocked('Não há progresso integral válido para enviar.');
    const archive = await createProgressBackup(snapshot!, { format: SAVED_FORMAT });
    const command = await transport.prepare({ archive, expectedRevision, allProfilesConfirmed: true });
    const localMode = storage.getItem(LOCAL_PROGRESS_MODE_KEY); validateLocalProgressMode(localMode, origin);
    const raw = await sealAccountIntent({ format: 'conselho-elemental-account-intent', version: 1, phase: 'pending', origin, userId,
      operationId: command.operationId, expectedRevision, archive: command.archive, archiveSha256: command.archiveSha256, baselineDigest: digest, localMode });
    check(token);
    if (!samePair(pair)) return 'again';
    if (storage.getItem(ACCOUNT_INTENT_KEY) !== null || storage.getItem(LOCAL_PROGRESS_MODE_KEY) !== localMode) throw new SyncBlocked('A tentativa ou o modo de uso mudou.');
    write(ACCOUNT_INTENT_KEY, raw); // durable before any remote write
    set('saving', 'Salvando na conta…');
    let receipt;
    try { receipt = await transport.commit(command); }
    catch (error) {
      // A CAS refusal proves the send did not apply: drop it and merge again.
      if (isAccountRevisionConflict(error) && storage.getItem(ACCOUNT_INTENT_KEY) === raw) { write(ACCOUNT_INTENT_KEY, null); return 'again'; }
      throw error; // the intent stays; the next round settles it by its receipt
    }
    check(token);
    if (storage.getItem(ACCOUNT_INTENT_KEY) !== raw) throw new SyncBlocked('A tentativa mudou durante o envio.');
    const next = await sealAccountBinding({ format: 'conselho-elemental-account-binding', version: 1, origin, ...receipt, baselineDigest: digest });
    check(token);
    if (storage.getItem(ACCOUNT_INTENT_KEY) !== raw || storage.getItem(LOCAL_PROGRESS_MODE_KEY) !== localMode) throw new SyncBlocked('A tentativa ou o modo de uso mudou.');
    write(LOCAL_PROGRESS_MODE_KEY, localMode ?? localProgressMode(origin));
    write(ACCOUNT_BINDING_KEY, next);
    bindingRaw = next;
    await saveSyncBase(storage, command.archive, receipt.archiveSha256);
    if (storage.getItem(ACCOUNT_INTENT_KEY) === raw) write(ACCOUNT_INTENT_KEY, null);
    view = Object.freeze({ ...view, lastSavedAt: receipt.createdAt });
    if (samePair(pair)) set('saved', 'Tudo salvo na conta.');
    else set('idle', 'Edições mais recentes serão salvas em instantes.');
    return 'done';
  }

  async function round(token: number, transport: ReturnType<typeof createAccountTransport>): Promise<'done' | 'again'> {
    const binding = await inspectAccountBinding(bindingRaw, origin); check(token);
    if (binding.userId !== userId) blocked('A conta não corresponde ao vínculo desta sessão.');
    const remote = await transport.readProgress(userId) as { kind?: unknown; archive?: unknown; revision?: unknown } | null; check(token);
    if (!remote || remote.kind !== 'snapshot' || typeof remote.archive !== 'string' || typeof remote.revision !== 'string') {
      blocked('A versão online foi esvaziada ou está em um formato anterior. Confira as versões antes de continuar.');
    }
    const remoteArchive = remote!.archive as string, remoteRevision = remote!.revision as string;
    const remoteSha = await accountDigest(remoteArchive);
    const pair = readPair(), digest = await accountBaselineDigest(storage); check(token);
    if (!samePair(pair)) return 'again';
    const localChanged = digest !== binding.baselineDigest;

    if (remoteRevision === binding.revision) {
      if (remoteSha !== binding.archiveSha256) blocked('A versão online não corresponde ao último recibo. Confira as versões.');
      if (!(await hasSyncBase(storage, remoteSha))) await saveSyncBase(storage, remoteArchive, remoteSha);
      if (!localChanged) {
        view = Object.freeze({ ...view, lastSavedAt: binding.createdAt });
        set('saved', 'Tudo salvo na conta.');
        return 'done';
      }
      return push(token, transport, binding.revision, pair, digest);
    }

    // Another device saved first: bring its version here, merged with this device's edits.
    const { backup: remoteSnapshot } = await inspectProgressBackup(remoteArchive);
    if (!audited(remoteSnapshot)) blocked('A versão online precisa de revisão antes de ser trazida.');
    let target: ProgressSnapshot = remoteSnapshot;
    if (localChanged) {
      const local = validateStoredProgress(pair, origin);
      if (!local) blocked('O progresso deste aparelho está incompleto. Confira as versões.');
      const base = await loadSyncBase(storage, binding.archiveSha256);
      target = mergeProgressSnapshots(base, local!, remoteSnapshot).snapshot;
      // A removal on one side can leave a link the other side still uses; the union keeps both.
      if (!audited(target) && base) target = mergeProgressSnapshots(null, local!, remoteSnapshot).snapshot;
      if (!audited(target)) blocked('As alterações dos dois aparelhos não puderam ser combinadas sozinhas. Confira as versões.');
    }
    check(token);
    if (!samePair(pair)) return 'again';
    set('checking', 'Trazendo as alterações feitas em outro aparelho…');
    const next = { core: envelope(target.stores.core), fitness: envelope(target.stores.fitness) };
    write(STORE_KEYS.core, next.core); write(STORE_KEYS.fitness, next.fitness);
    await options.apply?.(next);
    check(token);
    const applied = readPair(), appliedDigest = await accountBaselineDigest(storage); check(token);
    const onlyRemote = sameProgressContent(target, remoteSnapshot);
    // The account's revision is now the common base. When this device added
    // nothing, its current bytes are that base; otherwise the merge is still to send.
    const remoteDigest = await accountDigest(JSON.stringify({ core: envelope(remoteSnapshot.stores.core), fitness: envelope(remoteSnapshot.stores.fitness) }));
    const bound = await sealAccountBinding({ format: 'conselho-elemental-account-binding', version: 1, origin, userId,
      operationId: crypto.randomUUID(), revision: remoteRevision, expectedRevision: binding.revision, archiveSha256: remoteSha,
      createdAt: new Date().toISOString(), baselineDigest: onlyRemote && samePair(applied) ? appliedDigest : remoteDigest });
    check(token);
    write(ACCOUNT_BINDING_KEY, bound); bindingRaw = bound;
    await saveSyncBase(storage, remoteArchive, remoteSha);
    if (onlyRemote) {
      view = Object.freeze({ ...view, lastSavedAt: new Date().toISOString() });
      set('saved', 'Alterações de outro aparelho trazidas. Tudo sincronizado.');
      return 'done';
    }
    if (!samePair(applied)) return 'again';
    return push(token, transport, remoteRevision, applied, appliedDigest);
  }

  function retry() {
    cancelRetry?.();
    const delay = RETRY_STEPS_MS[Math.min(failures, RETRY_STEPS_MS.length - 1)];
    failures++;
    cancelRetry = later(() => { cancelRetry = undefined; void flush(); }, delay);
  }

  async function execute() {
    const token = ++generation;
    try {
      check(token);
      if (options.isOnline?.() === false) { set('offline', 'Sem internet. Suas edições ficam neste aparelho e vão para a conta quando a conexão voltar.'); return; }
      const live = await connected(token); check(token);
      const transport = createAccountTransport(live.client, { expectedUserId: userId, currentUserId: () => active ? userId : null, isCurrent: () => current(token) });
      await settleIntent(token, transport);
      for (let n = 0; n < MAX_ROUNDS; n++) {
        if (await round(token, transport) === 'done') { failures = 0; cancelRetry?.(); cancelRetry = undefined; return; }
        check(token);
      }
      set('retrying', 'A conta está mudando agora; tentando de novo em instantes.');
      retry();
    } catch (error) {
      if (!active || token !== generation) return;
      if (isTransientAccountError(error) || (error instanceof TypeError)) {
        if (options.isOnline?.() === false) set('offline', 'Sem internet. Suas edições ficam neste aparelho e vão para a conta quando a conexão voltar.');
        else set('retrying', 'Sem resposta da conta agora. Suas edições estão neste aparelho; tentando de novo em instantes.');
        retry();
        return;
      }
      // Access refused, identity gone or progress missing: an account deleted on another device ends here.
      if (await deletedElsewhere()) return;
      if (!active || token !== generation) return;
      set('blocked', error instanceof Error ? error.message : 'A sincronização foi pausada para proteger as versões.');
    }
  }
  let deleting = false;
  /**
   * Deletes the account on the server and stops for good. No save starts while it
   * runs; one already in flight is discarded (and, after the deletion, could not
   * land: the account no longer exists). On failure the sync simply continues.
   */
  async function deleteAccount(): Promise<void> {
    if (!active) throw new Error('Entre de novo na conta para excluí-la.');
    deleting = true;
    try {
      const token = ++generation; cancelRetry?.(); cancelRetry = undefined;
      const live = await connected(token);
      await deleteAccountOnServer(live.client, userId);
    } catch (error) {
      deleting = false;
      if (error instanceof SyncBlocked) throw new Error('Entre de novo na conta para excluí-la. Nada foi excluído.');
      if (isTransientAccountError(error) || error instanceof TypeError) throw new Error('Sem conexão com a conta. Nada foi excluído; tente de novo com internet.');
      throw error;
    }
    stop();
  }
  /** Changes the account's password with the connected session (see account-password.ts). */
  async function changePassword(password: string, nonce?: string): Promise<'changed' | 'code-sent'> {
    if (!active) throw new Error('Entre de novo na conta para trocar a senha.');
    let live: LiveAccountSession;
    try { live = await connected(generation); }
    catch { throw new Error('Sem conexão com a conta. A senha não mudou; tente de novo com internet.'); }
    return changeAccountPassword(live.client as unknown as PasswordClient, userId, password, nonce);
  }
  function flush(): Promise<void> {
    if (!active || deleting || view.status === 'blocked') return Promise.resolve();
    if (job) return job;
    job = execute().finally(() => { job = null; }); return job;
  }
  return {
    getSnapshot: () => view,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    flush,
    invalidate() { if (!active) return; forgetAccess(); },
    forgetAccess,
    deleteAccount,
    changePassword,
    stop,
  };
}
export type LiveAccountSync = ReturnType<typeof createLiveAccountSync>;
