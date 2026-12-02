import { ACCOUNT_BINDING_KEY, inspectAccountBinding } from './account-binding';
import { ACCOUNT_INTENT_KEY, accountBaselineDigest } from './account-intent';
import { sameProgressContent } from './account-merge';
import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { ACCOUNT_SYNC_BASE_KEY, clearSyncBase, loadSyncBase } from './account-sync-base';
import { STORE_KEYS } from './progress-backup';
import { LOCAL_PROGRESS_MODE_KEY } from './progress-mode';
import { RESTORE_JOURNAL_KEY, type RestoreStorage } from './restore-journal';
import { validateStoredProgress } from './stored-progress';
import { hasUnsentChanges } from '@/lib/sync/record-sync';
import { clearRecordBases, recordBaseStore } from '@/lib/sync/record-base-store';
import { readSavedStates } from '@/lib/sync/saved-progress';


/**
 * Signing in with another account on a device linked to one (Matheus, 30/11/2026:
 * "logar nas contas que eu quiser no app instalado").
 *
 * The progress here belongs to the previous account. It may only be cleared when
 * that account already holds all of it: no send or choice left halfway, and every
 * record here equal to the last version the account confirmed (compared by content,
 * so a harmless rewrite of the same data does not block). Then only the progress
 * and the link are removed; device settings and photos stay. Otherwise nothing is
 * touched and the person is told to save it first.
 */
export async function releaseDeviceFromPreviousAccount(storage: RestoreStorage, origin: string): Promise<void> {
  if (storage.getItem(RESTORE_JOURNAL_KEY) !== null) throw new Error('Há uma importação pela metade neste aparelho. Conclua-a antes de trocar de conta.');
  if (storage.getItem(ACCOUNT_INTENT_KEY) !== null || storage.getItem(ACCOUNT_RESOLUTION_KEY) !== null) {
    throw new Error('O último envio da outra conta ainda não foi confirmado. Entre nela com internet para concluir e depois troque de conta.');
  }
  const raw = storage.getItem(ACCOUNT_BINDING_KEY);
  if (raw === null) return;
  const binding = await inspectAccountBinding(raw, origin);
  if (!(await allSaved(storage, origin, binding))) {
    throw new Error('Há alterações da outra conta que ainda não foram salvas nela. Entre nela com internet, espere salvar e depois troque de conta.');
  }
  if (storage.getItem(ACCOUNT_BINDING_KEY) !== raw) throw new Error('A conexão deste aparelho mudou. Tente de novo.');
  for (const key of [ACCOUNT_BINDING_KEY, ACCOUNT_SYNC_BASE_KEY, LOCAL_PROGRESS_MODE_KEY, STORE_KEYS.core, STORE_KEYS.fitness]) storage.removeItem(key);
  if ([ACCOUNT_BINDING_KEY, STORE_KEYS.core, STORE_KEYS.fitness].some(key => storage.getItem(key) !== null)) throw new Error('O navegador não confirmou a troca. Nada foi enviado nem apagado da conta.');
  await clearSyncBase(storage);
  await clearRecordBases();
}

async function allSaved(storage: Pick<Storage, 'getItem'>, origin: string, binding: { userId: string; baselineDigest: string; archiveSha256: string }): Promise<boolean> {
  // Synced by records (ADR-005): everything here matches what the account confirmed last.
  const base = await recordBaseStore(binding.userId).load();
  if (base) {
    const states = readSavedStates({ core: storage.getItem(STORE_KEYS.core), fitness: storage.getItem(STORE_KEYS.fitness) }, origin);
    return !!states && !hasUnsentChanges(base, states);
  }
  if (await accountBaselineDigest(storage) === binding.baselineDigest) return true;
  const saved = await loadSyncBase(storage, binding.archiveSha256);
  const here = validateStoredProgress({ core: storage.getItem(STORE_KEYS.core), fitness: storage.getItem(STORE_KEYS.fitness) }, origin);
  return !!saved && !!here && sameProgressContent(here, saved);
}
