import type { AccountSyncView, LiveAccountSync } from './account-live-sync';

const FOLLOWING: Readonly<AccountSyncView> = Object.freeze({
  status: 'following',
  message: 'O app também está aberto em outra aba; ela salva tudo na conta e esta aba acompanha.',
});
const elsewhere = () => Promise.reject(new Error('Use a outra aba aberta do app para isso, ou feche-a e tente de novo aqui.'));

/**
 * The sync seen by a follower tab (Matheus, 30/11/2026: the second tab opens and
 * follows the first). It reports "following" and saves nothing itself: its edits
 * reach localStorage and the leading tab sends them. When this tab inherits the
 * lease, `promote` hands every call and subscriber over to a real live sync.
 */
export function createFollowingSync() {
  let target: LiveAccountSync | null = null;
  const listeners = new Set<() => void>();
  const notify = () => { for (const listener of listeners) listener(); };
  const sync: LiveAccountSync = {
    getSnapshot: () => target ? target.getSnapshot() : FOLLOWING,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    flush: () => target ? target.flush() : Promise.resolve(),
    pull: () => { target?.pull(); },
    invalidate: () => { target?.invalidate(); },
    forgetAccess: () => target ? target.forgetAccess() : false,
    deleteAccount: () => target ? target.deleteAccount() : elsewhere(),
    changePassword: (password: string, nonce?: string) => target ? target.changePassword(password, nonce) : elsewhere(),
    account: () => target ? target.account() : elsewhere(),
    stop: () => { target?.stop(); },
  };
  return {
    sync,
    promote(next: LiveAccountSync) {
      if (target) return;
      target = next;
      next.subscribe(notify);
      notify();
    },
  };
}
