import { useSyncExternalStore } from 'react';
import type { AccountSyncView, LiveAccountSync } from '@/lib/backup/account-live-sync';
import './account-sync-dot.css';

/**
 * The only sync signal in normal use (Matheus, 30/11/2026: "só um indicador
 * discreto", no buttons): a small dot on the account button. Saving, bringing
 * changes and retrying all happen on their own; the dot just says where it is.
 */
export interface AccountSyncIndicator { state: 'saved' | 'syncing' | 'offline' | 'attention'; label: string }

export function accountSyncIndicator(view: Pick<AccountSyncView, 'status'> | null): AccountSyncIndicator | null {
  if (!view) return null;
  switch (view.status) {
    case 'saved': return { state: 'saved', label: 'Tudo salvo na conta' };
    case 'following': return { state: 'saved', label: 'A outra aba aberta do app salva na conta' };
    case 'offline': return { state: 'offline', label: 'Sem internet; salvo neste aparelho' };
    case 'pending': case 'blocked': case 'stopped': return { state: 'attention', label: 'Sincronização pausada' };
    default: return { state: 'syncing', label: 'Sincronizando' };
  }
}

const none = () => () => {};
const nothing = () => null;
export function useAccountSyncIndicator(sync: LiveAccountSync | null): AccountSyncIndicator | null {
  const view = useSyncExternalStore(sync?.subscribe ?? none, sync?.getSnapshot ?? nothing, sync?.getSnapshot ?? nothing);
  return accountSyncIndicator(view);
}

export function AccountSyncDot({ indicator }: { indicator: AccountSyncIndicator | null }) {
  return indicator ? <span className="account-sync-dot" data-state={indicator.state} aria-hidden="true" /> : null;
}
