import { ACCOUNT_BINDING_KEY } from './lib/backup/account-binding';
import { createFollowingSync } from './lib/backup/following-sync';
import { STORE_KEYS } from './lib/backup/progress-backup';
import { awaitProgressLease } from './lib/backup/progress-startup';

const etapa=(p:number)=>{try{(window as unknown as {__abertura?:(p:number)=>void}).__abertura?.(p);}catch{/* the opening scene is only decoration */}};

/**
 * A second tab of the app (Matheus, 30/11/2026: "segunda aba acompanha a
 * primeira", instead of "Seu progresso está em uso"). It shows the same progress
 * and may edit it: its writes go to localStorage, where the leading tab loads and
 * sends them; the leading tab's writes (its own edits and other devices' changes)
 * are loaded here the same way. Only the leading tab talks to the account. When
 * it closes, this tab inherits the lease and starts syncing in place.
 */
export async function mountFollowerApp(root: HTMLElement, locks: Pick<LockManager, 'request'>) {
  const following = createFollowingSync();
  const [{ useAppStore }, { useWorkoutStore }] = await Promise.all([import('./stores/appStore'), import('./stores/workoutStore')]);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORE_KEYS.core) void useAppStore.persist.rehydrate();
    else if (event.key === STORE_KEYS.fitness) void useWorkoutStore.persist.rehydrate();
    // Signed out, switched or deleted in the other tab: start over like a fresh open.
    else if (event.key === null || event.key === ACCOUNT_BINDING_KEY) window.location.reload();
  };
  window.addEventListener('storage', onStorage);
  etapa(76);
  const { mountApp } = await import('./bootstrap-app');
  etapa(92);
  mountApp(root, following.sync);
  void awaitProgressLease(locks, async () => {
    try {
      const [{ savedAccountConnection }, { promoteToLeader }] = await Promise.all([import('./mount-account-resume'), import('./mount-account-app')]);
      const live = await promoteToLeader(await savedAccountConnection());
      window.removeEventListener('storage', onStorage);// the live sync's own listener takes over
      following.promote(live);
    } catch {
      // Could not take over in place: a fresh open goes through the normal first-tab path.
      window.location.reload();
    }
  });
}
