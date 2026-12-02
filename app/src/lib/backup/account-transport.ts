import type { SupabaseClient } from '@supabase/supabase-js';

type RpcResult = { data: unknown; error: unknown };
type RpcRequest = PromiseLike<RpcResult> & { abortSignal?: (signal: AbortSignal) => PromiseLike<RpcResult> };
/** Compatible with an explicitly supplied Supabase client. No global client,
 * session, credentials, timers or network work is constructed by this module. */
export interface AccountRpcClient {
  auth: { getUser: () => Promise<{ data: { user: { id: string } | null }; error: unknown }> };
  rpc: (name: string, args: Record<string, unknown>) => RpcRequest;
}
export interface AccountTransportGuard {
  expectedUserId: string;
  currentUserId: () => string | null;
  /** Must bind the reviewed local fingerprint/profile AND a monotonic generation. */
  isCurrent: () => boolean;
}
/** What the link to an account (`account-binding.ts`) records about it. */
export interface AccountCommitReceipt {
  userId: string; operationId: string; revision: string; expectedRevision: string;
  archiveSha256: string; createdAt: string;
}
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
function fail(message: string): never { throw new Error(message); }
/** A failure that may pass by itself (no connection, server hiccup): the automatic sync retries it. */
export const ACCOUNT_TRANSIENT_ERROR = 'AccountTransientError';
function failAs(name: string, message: string): never { const error = new Error(message); error.name = name; throw error; }
export const isTransientAccountError = (error: unknown) => error instanceof Error && error.name === ACCOUNT_TRANSIENT_ERROR;

/**
 * Confirms, with the server, who is signed in. The progress itself goes record by record
 * (`src/lib/sync/sync-transport.ts`, ADR-005); the single archive and its functions are gone (stage 5).
 */
export function createAccountTransport(client: AccountRpcClient, input: AccountTransportGuard) {
  const guard = { ...input };
  const check = (signal?: AbortSignal) => {
    if (signal?.aborted || !guard.isCurrent() || !uuid(guard.expectedUserId) || guard.currentUserId() !== guard.expectedUserId) fail('A conta, o perfil ou o progresso mudou. Refaça a conferência.');
  };
  const verifyIdentity = async (signal?: AbortSignal) => {
    check(signal);
    let result;
    try { result = await client.auth.getUser(); } catch { check(signal); return failAs(ACCOUNT_TRANSIENT_ERROR, 'Não foi possível validar a conta no servidor. Nenhum envio foi iniciado.'); }
    check(signal);
    if (result.error && !result.data?.user) {
      const name = object(result.error) ? result.error.name : undefined, status = object(result.error) ? result.error.status : undefined;
      if (name === 'AuthRetryableFetchError' || status === 0 || (typeof status === 'number' && status >= 500)) failAs(ACCOUNT_TRANSIENT_ERROR, 'Sem conexão estável com o servidor da conta.');
    }
    if (result.error || result.data?.user?.id !== guard.expectedUserId) fail('A identidade validada não corresponde à conta conferida.');
    return { userId: guard.expectedUserId };
  };
  return { verifyIdentity };
}

/** Compile-checked bridge to the installed SDK. Caller supplies a quarantined
 * client explicitly; importing this module never creates one or starts auth. */
export function createSupabaseAccountTransport(client: SupabaseClient, guard: AccountTransportGuard) {
  return createAccountTransport(client, guard);
}
