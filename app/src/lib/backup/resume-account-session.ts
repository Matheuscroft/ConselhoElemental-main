import { ACCOUNT_TRANSFER_WRITES_RELEASED } from './account-release';
import { ACCOUNT_TAB_ACCESS_KEY } from './account-resume-entry';
import { inspectTabAccess, persistRestoredAccess, withAccountAuthLock } from './account-tab-access';
import { AccountAuthError, accountAuthMessage, accountSessionEnded } from './account-auth-messages';
import { ACCOUNT_BINDING_KEY, inspectAccountBinding } from './account-binding';
import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { RESTORE_JOURNAL_KEY, type RestoreStorage } from './restore-journal';
import { createAccountReviewSession } from './account-session';
import { prepareLiveAccountAccess } from './account-live-access';
import type { LiveAccountSession } from './account-live-sync';

type Config = { url?: string; key?: string };

/**
 * Offline check of what this device already holds: a saved access and a binding
 * to the same account. Enough to open the app on local data; the network is only
 * needed later, to sync. An explicit restore or version review still blocks.
 */
export async function inspectSavedAccountAccess(options: { config: Config; origin: string; storage: RestoreStorage; accessStorage: RestoreStorage; isExclusive: () => boolean }) {
  if (!ACCOUNT_TRANSFER_WRITES_RELEASED || !options.isExclusive()) throw new Error('Confira o acesso antes de retomar a sincronização.');
  const raw = options.accessStorage.getItem(ACCOUNT_TAB_ACCESS_KEY);
  if (!raw || !options.config.url) throw new Error('Entre novamente para retomar o acesso.');
  const saved = inspectTabAccess(raw, options.origin, options.config.url);
  const bindingRaw = options.storage.getItem(ACCOUNT_BINDING_KEY);
  if (!bindingRaw || options.storage.getItem(ACCOUNT_RESOLUTION_KEY) !== null || options.storage.getItem(RESTORE_JOURNAL_KEY) !== null) {
    throw new Error('Há uma conferência pendente neste aparelho.');
  }
  const binding = await inspectAccountBinding(bindingRaw, options.origin);
  if (binding.userId !== saved.userId) throw new Error('O acesso salvo não corresponde à conta vinculada.');
  return { userId: saved.userId, bindingRaw };
}

/**
 * Validates the saved access online and returns a live session. Token rotation
 * is serialized across tabs; the freshest record is re-read inside the lock and
 * the rotated pair is written back before it is released. A dead record is
 * dropped; a network failure keeps it for the next attempt.
 * Never reads, merges or writes progress: the live sync does that.
 */
export async function connectSavedAccountAccess(options: {
  config: Config; origin: string; accessStorage: RestoreStorage; userId: string; bindingRaw: () => string;
  isCurrent: () => boolean; locks?: Pick<LockManager, 'request'>;
}): Promise<LiveAccountSession> {
  const { accessStorage, origin, config } = options;
  if (!config.url) throw new Error('Entre novamente para retomar o acesso.');
  const project = config.url;
  return withAccountAuthLock(async () => {
    const raw = accessStorage.getItem(ACCOUNT_TAB_ACCESS_KEY);
    if (!raw) throw new AccountAuthError({ message: 'Entre novamente para retomar o acesso.', code: 'session_ended' });
    const saved = inspectTabAccess(raw, origin, project);
    if (saved.userId !== options.userId) throw new AccountAuthError({ message: 'O acesso salvo não corresponde à conta vinculada.', code: 'account_mismatch' });
    const dead = () => { if (accessStorage.getItem(ACCOUNT_TAB_ACCESS_KEY) === raw) accessStorage.removeItem(ACCOUNT_TAB_ACCESS_KEY); };
    const check = () => { if (!options.isCurrent()) throw new Error('A sessão mudou durante a conexão.'); };
    const owned = createAccountReviewSession(config);
    try {
      const restored = await owned.client.auth.setSession({ access_token: saved.accessToken, refresh_token: saved.refreshToken }); check();
      if (restored.error) { if (accountSessionEnded(restored.error)) dead(); throw new AccountAuthError(accountAuthMessage(restored.error, 'resume', 'O acesso expirou. Entre novamente.')); }
      if (restored.data.session?.user.id !== saved.userId) { dead(); throw new AccountAuthError({ message: 'O acesso expirou. Entre novamente.', code: 'session_ended' }); }
      const identity = await owned.client.auth.getUser(); check();
      if (identity.error) { if (accountSessionEnded(identity.error)) dead(); throw new AccountAuthError(accountAuthMessage(identity.error, 'resume', 'Não foi possível validar a conta salva.')); }
      if (identity.data.user?.id !== saved.userId) throw new AccountAuthError({ message: 'Não foi possível validar a conta salva.', code: 'account_mismatch' });
      const rotated = persistRestoredAccess({ storage: accessStorage, origin, project, userId: saved.userId, session: restored.data.session, previous: { raw, consentedAt: saved.consentedAt } }); check();
      return await prepareLiveAccountAccess(owned, { userId: saved.userId, bindingRaw: options.bindingRaw(), origin, project, storage: accessStorage, remember: true,
        email: identity.data.user.email, previous: { raw: rotated, consentedAt: saved.consentedAt } });
    } catch (error) { owned.dispose(); throw error; }
  }, options.locks);
}

/** Online resume in one step (saved access + binding check + connection). The live sync merges afterwards. */
export async function resumeAccountSession(options: {
  config: Config; origin: string; storage: RestoreStorage; accessStorage: RestoreStorage;
  isExclusive: () => boolean; locks?: Pick<LockManager, 'request'>;
}) {
  const saved = await inspectSavedAccountAccess(options);
  return connectSavedAccountAccess({ config: options.config, origin: options.origin, accessStorage: options.accessStorage, userId: saved.userId,
    bindingRaw: () => options.storage.getItem(ACCOUNT_BINDING_KEY) ?? saved.bindingRaw, isCurrent: options.isExclusive, locks: options.locks });
}
