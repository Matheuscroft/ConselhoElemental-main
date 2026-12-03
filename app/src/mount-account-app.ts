import { progressStorage } from './lib/storage/progress-storage';
import { createLiveAccountSync, type LiveAccountSession } from './lib/backup/account-live-sync';
import { hasExclusiveProgressSession } from './lib/backup/progress-startup';
import { isRestoredLocalDocument, markLiveAccountDocument } from './lib/backup/progress-mode';
import { ACCOUNT_DELETED_NOTICE_KEY, accountWasDeletedHere } from './lib/backup/account-deleted';
import { wipeThisDevice } from './lib/backup/account-delete';

/** Only imported from the explicit workspace handoff under an exclusive lease. */
const etapa=(p:number)=>{try{(window as unknown as {__abertura?:(p:number)=>void}).__abertura?.(p);}catch{/* the opening scene is only decoration */}};
/** The first sync gets this long to bring the other device's changes before the screen opens; after that it continues behind the app. */
const FIRST_SYNC_WAIT_MS = 4_000;

export type AccountAppConnection =
  | { session: LiveAccountSession }
  | { identity: { userId: string; bindingRaw: string; email?: string }; connect: () => Promise<LiveAccountSession> };

/** Loads what the sync just wrote into the running stores. */
async function applyToStores() {
  const [{ useAppStore }, { useWorkoutStore }] = await Promise.all([import('./stores/appStore'), import('./stores/workoutStore')]);
  await useAppStore.persist.rehydrate();
  await useWorkoutStore.persist.rehydrate();
}

/** The live sync of the tab that holds the progress lease, wired to its session (identity watch, token refresh). */
function startAppSync(connection: LiveAccountSession | AccountAppConnection) {
  const opened: AccountAppConnection = 'connect' in connection || 'session' in connection ? connection as AccountAppConnection : { session: connection };
  const cleanups: (() => void)[] = [];
  const wire = (session: LiveAccountSession) => {
    // Auth callback only invalidates; it never awaits another Auth method.
    const unwatch = session.watchIdentity?.(() => { sync.invalidate(); });
    const stopRefresh = session.startRefresh?.(() => sync.invalidate());
    // Another device wrote: bring it now instead of on the next minute's check.
    const unchanges = session.watchChanges?.(() => sync.pull());
    session.activateResume?.();
    cleanups.push(() => { unwatch?.(); stopRefresh?.(); unchanges?.(); });
  };
  const userId = 'session' in opened ? opened.session.userId : opened.identity.userId;
  const sync = createLiveAccountSync({
    origin:window.location.origin,storage:progressStorage(),isExclusive:hasExclusiveProgressSession,isOnline:()=>globalThis.navigator?.onLine !== false,
    apply:applyToStores,onSession:wire,
    // Deleted on another device: this one erases its copy too and goes to sign-in (Matheus, 01/12/2026).
    accountDeleted:()=>accountWasDeletedHere(userId),
    onAccountDeleted:async()=>{
      await wipeThisDevice({ localStorage: progressStorage(), sessionStorage: window.sessionStorage, indexedDB: window.indexedDB });
      try{window.sessionStorage.setItem(ACCOUNT_DELETED_NOTICE_KEY,'1');}catch{/* the notice is only a courtesy */}
      window.location.replace('/auth');
    },
    ...('session' in opened ? { session: opened.session } : { identity: opened.identity, connect: opened.connect }),
  });
  if ('session' in opened) wire(opened.session);
  const cleanup = () => { for (const end of cleanups.splice(0)) end(); };
  const unstatus = sync.subscribe(()=>{if(sync.getSnapshot().status==='stopped')queueMicrotask(cleanup);});
  return { sync, cleanup: () => { cleanup(); unstatus(); } };
}

export async function mountAccountApp(root: HTMLElement, connection: LiveAccountSession | AccountAppConnection) {
  if (!hasExclusiveProgressSession() || !isRestoredLocalDocument()) throw new Error('Reabra a conferência da conta antes de sincronizar.');
  const { sync, cleanup } = startAppSync(connection);
  let detach: (()=>void) | undefined;
  try {
    // Never hold the app hostage to the network: local data opens offline too.
    if (globalThis.navigator?.onLine !== false) await Promise.race([sync.flush(), new Promise(resolve => setTimeout(resolve, FIRST_SYNC_WAIT_MS))]);
    etapa(76);
    const { mountApp } = await import('./bootstrap-app');
    etapa(92);
    if (!hasExclusiveProgressSession() || sync.getSnapshot().status === 'stopped') throw new Error('A sessão mudou durante a abertura do app. Confira a conta novamente.');
    markLiveAccountDocument();
    mountApp(root,sync);
    const { attachAccountSync } = await import('./lib/backup/attach-account-sync');
    detach = attachAccountSync(sync);
  } catch (error) { detach?.(); cleanup(); sync.forgetAccess(); throw error; }
  return () => { detach?.(); cleanup(); sync.stop(); };
}

/**
 * A follower tab inherited the lease (the leading tab closed): it starts syncing
 * in place, under the app it already shows. Same sync as a first tab's.
 */
export async function promoteToLeader(connection: AccountAppConnection) {
  if (!hasExclusiveProgressSession() || !isRestoredLocalDocument()) throw new Error('Reabra o app para sincronizar.');
  const { sync, cleanup } = startAppSync(connection);
  try {
    markLiveAccountDocument();
    const { attachAccountSync } = await import('./lib/backup/attach-account-sync');
    attachAccountSync(sync);
    return sync;
  } catch (error) { cleanup(); sync.stop(); throw error; }
}
