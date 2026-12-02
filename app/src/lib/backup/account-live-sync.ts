import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { ACCOUNT_BINDING_KEY, inspectAccountBinding } from './account-binding';
import { ACCOUNT_INTENT_KEY } from './account-intent';
import { createAccountTransport, isTransientAccountError, type AccountRpcClient } from './account-transport';
import { inspectProgressBackup, STORE_KEYS, type ProgressSnapshot } from './progress-backup';
import { validateStoredProgress } from './stored-progress';
import { auditCriticalProgress } from './critical-progress';
import { RESTORE_JOURNAL_KEY, type RestoreStorage } from './restore-journal';
import { mergeProgressSnapshots } from './account-merge';
import { loadSyncBase } from './account-sync-base';
import { deleteAccountOnServer } from './account-delete';
import { changeAccountPassword, type PasswordClient } from './account-password';
import { createRecordSync, type BaseStore, type SyncTransport } from '@/lib/sync/record-sync';
import { createSyncTransport } from '@/lib/sync/sync-transport';
import { recordBaseStore } from '@/lib/sync/record-base-store';
import { pairOfStates, readSavedStates } from '@/lib/sync/saved-progress';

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
  /** Seams for tests: how the rows reach the account and where this device keeps its base. */
  records?: { transport?: (client: AccountRpcClient, userId: string) => SyncTransport; base?: (userId: string) => BaseStore };
}

const RETRY_STEPS_MS = [5_000, 15_000, 30_000, 60_000, 120_000, 300_000];
class SyncBlocked extends Error { constructor(message: string) { super(message); this.name = 'SyncBlocked'; } }
const blocked = (message: string): never => { throw new SyncBlocked(message); };
const transient = (message: string): never => { const error = new Error(message); error.name = 'AccountTransientError'; throw error; };

/**
 * One in-memory coordinator per document, under the exclusive progress lease.
 *
 * Automatic two-way sync, one record at a time (ADR-005): each sync reads what other devices
 * wrote since the last one, merges it here record by record, and sends only what changed on this
 * device (`src/lib/sync/record-sync.ts`). This file keeps what surrounds it: the session, the
 * checks that this document still owns the progress and the link, the status line, the retries.
 *
 * The cutover (stage 4): a device's first sync by records, while the account holds no rows yet,
 * first brings in what other devices saved in the old single archive since this device last
 * agreed with it, so the first upload carries everything. A send of the old archive left halfway
 * is dropped: its edits are still in this device's progress, and the rows carry them now.
 *
 * Network failures retry with backoff; no connection waits for `online`. Only an identity
 * mismatch or data that cannot be read exactly stop the sync (`blocked`).
 */
export function createLiveAccountSync(options: Options) {
  const { origin, storage, isExclusive } = options;
  let session: LiveAccountSession | null = options.session ? { ...options.session } : null;
  if ((session && session.allProfilesConfirmed !== true) || !isExclusive()) throw new Error('Confirme a sessão exclusiva e o envio do progresso deste aparelho.');
  if (!session && (!options.identity || !options.connect)) throw new Error('Confirme a sessão exclusiva e o envio do progresso deste aparelho.');
  const userId = session?.userId ?? options.identity!.userId;
  let active = true, generation = 0;
  // The link to the account is fixed for this sync: the record engine never rewrites it.
  const bindingRaw = session?.bindingRaw ?? options.identity!.bindingRaw;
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

  /**
   * The cutover: while the account holds no rows, what other devices saved in the old single archive
   * since this device last agreed with it is merged here (against that agreed copy) before the first upload.
   */
  async function foldArchive(token: number, live: LiveAccountSession, records: SyncTransport) {
    if ((await records.pull(0, 1)).rows.length) return; // another device already moved the account to rows
    check(token);
    const binding = await inspectAccountBinding(bindingRaw, origin);
    const transport = createAccountTransport(live.client, { expectedUserId: userId, currentUserId: () => active ? userId : null, isCurrent: () => current(token) });
    let remote: { kind?: unknown; archive?: unknown; revision?: unknown } | null;
    try { remote = await transport.readProgress(userId) as typeof remote; }
    catch (error) { if (isTransientAccountError(error) || error instanceof TypeError) throw error; return; }
    check(token);
    if (!remote || remote.kind !== 'snapshot' || typeof remote.archive !== 'string' || remote.revision === binding.revision) return;
    let online: ProgressSnapshot;
    try { online = (await inspectProgressBackup(remote.archive)).backup; } catch { return; }
    const pair = readPair(), local = validateStoredProgress(pair, origin);
    if (!audited(online) || !local) return;
    const agreed = await loadSyncBase(storage, binding.archiveSha256);
    let target = mergeProgressSnapshots(agreed, local, online).snapshot;
    // A removal on one side can leave a link the other side still uses; the union keeps both.
    if (!audited(target) && agreed) target = mergeProgressSnapshots(null, local, online).snapshot;
    if (!audited(target)) return;
    check(token);
    if (!samePair(pair)) transient('O progresso mudou durante a conferência; tentando de novo em instantes.');
    set('checking', 'Trazendo as alterações feitas em outro aparelho…');
    const next = { core: envelope(target.stores.core), fitness: envelope(target.stores.fitness) };
    write(STORE_KEYS.core, next.core); write(STORE_KEYS.fitness, next.fitness);
    await options.apply?.(next);
    check(token);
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
      const binding = await inspectAccountBinding(bindingRaw, origin); check(token);
      if (binding.userId !== userId) blocked('A conta não corresponde ao vínculo desta sessão.');
      if (storage.getItem(ACCOUNT_INTENT_KEY) !== null) write(ACCOUNT_INTENT_KEY, null);
      const records = (options.records?.transport ?? createSyncTransport)(live.client, userId);
      const base = (options.records?.base ?? recordBaseStore)(userId);
      if (await base.load() === null) await foldArchive(token, live, records);
      check(token);
      const engine = createRecordSync({
        transport: records, base,
        readSaved: () => { check(token); return readSavedStates(readPair(), origin); },
        writeSaved: async states => {
          check(token);
          set('checking', 'Trazendo as alterações feitas em outro aparelho…');
          const next = pairOfStates(states);
          write(STORE_KEYS.core, next.core); write(STORE_KEYS.fitness, next.fitness);
          await options.apply?.(next);
          check(token);
        },
        onSend: () => set('saving', 'Salvando na conta…'),
      });
      await engine.sync();
      check(token);
      failures = 0; cancelRetry?.(); cancelRetry = undefined;
      view = Object.freeze({ ...view, lastSavedAt: new Date().toISOString() });
      set('saved', 'Tudo salvo na conta.');
    } catch (error) {
      if (!active || token !== generation) return;
      if (isTransientAccountError(error) || (error instanceof TypeError)) {
        if (options.isOnline?.() === false) set('offline', 'Sem internet. Suas edições ficam neste aparelho e vão para a conta quando a conexão voltar.');
        else set('retrying', error instanceof Error && error.message.startsWith('A conta está mudando') ? error.message : 'Sem resposta da conta agora. Suas edições estão neste aparelho; tentando de novo em instantes.');
        retry();
        return;
      }
      // Access refused or identity gone: an account deleted on another device ends here.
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
