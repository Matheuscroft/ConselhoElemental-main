import { ACCOUNT_BINDING_KEY, inspectAccountBinding } from './account-binding';
import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import type { createAccountTransport } from './account-transport';
import type { RestoreStorage } from './restore-journal';

interface Context { origin: string; storage: () => RestoreStorage; isCurrent: () => boolean; otherTabsClosed: boolean }
type Transport = ReturnType<typeof createAccountTransport>;

/**
 * Opens a device already linked to this account. Whatever changed on either side since (other
 * devices, an interrupted send) is merged by the live sync, record by record (ADR-005). A device
 * not linked yet goes through `unite-account-progress.ts`.
 */
export async function connectCurrentAccountProgress(context: Context, input: { userId: string; confirmed: boolean }, transport: Transport) {
  const permitted = () => {
    if (input.confirmed !== true || !context.isCurrent() || !context.otherTabsClosed) throw new Error('Confirme a conexão da sua jornada e feche outras abas do app.');
  };
  permitted();
  const storage = context.storage(), bound = storage.getItem(ACCOUNT_BINDING_KEY);
  if (bound === null || storage.getItem(ACCOUNT_RESOLUTION_KEY) !== null) throw new Error('A conexão precisa ser conferida. Seu progresso continua protegido.');
  const binding = await inspectAccountBinding(bound, context.origin);
  if (binding.userId !== input.userId || storage.getItem(ACCOUNT_BINDING_KEY) !== bound) throw new Error('Entre na conta vinculada a esta jornada.');
  await transport.verifyIdentity();
  permitted();
  return { bindingRaw: bound };
}
