import { ACCOUNT_TRANSFER_WRITES_RELEASED } from './account-release';
import { ACCOUNT_BINDING_KEY, inspectAccountBinding } from './account-binding';
import { ACCOUNT_INTENT_KEY } from './account-intent';
import { ACCOUNT_RESOLUTION_KEY } from './account-resolution-key';
import { beginAccountTransfer, finishAccountTransferLocally, reviewAccountTransfer } from './account-transfer';
import { createWorkspaceSafetyCopy, readWorkspaceBaseline } from './workspace-preview';
import { resolveAccountVersions } from './account-resolution';
import { reviewAccountVersions } from './account-conflict';
import type { createAccountTransport } from './account-transport';
import { RESTORE_JOURNAL_KEY } from './restore-journal';
import { accountBaselineDigest, accountDigest } from './account-intent';

type Context = Parameters<typeof beginAccountTransfer>[0];
type Transport = ReturnType<typeof createAccountTransport>;
function permitted(context: Context, confirmed: boolean) {
  if (!ACCOUNT_TRANSFER_WRITES_RELEASED || confirmed !== true || !context.isCurrent() || !context.otherTabsClosed) {
    throw new Error('Confirme a conexão da sua jornada e feche outras abas do app.');
  }
}
function completed(context: Context) {
  const storage = context.storage(), bindingRaw = storage.getItem(ACCOUNT_BINDING_KEY);
  if (!context.isCurrent() || !bindingRaw || storage.getItem(ACCOUNT_INTENT_KEY) !== null || storage.getItem(ACCOUNT_RESOLUTION_KEY) !== null) {
    throw new Error('A conexão precisa ser conferida. Seu progresso e a tentativa continuam protegidos.');
  }
  return { bindingRaw };
}

/** One explicit connection action. Reuses the existing archive, CAS, durable
 * intent, receipt, readback and binding. No external safety-file roundtrip. */
export async function connectCurrentAccountProgress(context: Context, input: { userId: string; confirmed: boolean; legacyReplacementConfirmed?: boolean }, transport: Transport) {
  permitted(context, input.confirmed);
  const storage = context.storage();
  const bound = storage.getItem(ACCOUNT_BINDING_KEY);
  if (bound !== null && storage.getItem(ACCOUNT_RESOLUTION_KEY) === null) {
    // Already linked to this account: open the app. Whatever changed on either
    // side since (other devices, an interrupted send) is merged by the live sync.
    const binding = await inspectAccountBinding(bound, context.origin);
    if (binding.userId !== input.userId || storage.getItem(ACCOUNT_BINDING_KEY) !== bound) throw new Error('Entre na conta vinculada a esta jornada.');
    await transport.verifyIdentity();
    permitted(context, input.confirmed);
    return { bindingRaw: bound };
  }
  if (storage.getItem(ACCOUNT_INTENT_KEY) !== null || storage.getItem(ACCOUNT_RESOLUTION_KEY) !== null) {
    throw new Error('Conclua a tentativa pendente antes de conectar outra jornada.');
  }
  if (!readWorkspaceBaseline(storage, context.origin).snapshot) {
    const { startNewAccountProgress } = await import('./new-account-progress');
    await startNewAccountProgress({ ...context, userId: input.userId, startConfirmed: true }, transport);
  } else {
    const safety = await createWorkspaceSafetyCopy(storage, context.origin);
    permitted(context, input.confirmed);
    const sent = await beginAccountTransfer(context, { baseline: safety.baseline, previousCopy: safety.text, allProfilesConfirmed: true, userId: input.userId, legacyReplacementConfirmed: input.legacyReplacementConfirmed }, transport);
    await finishAccountTransferLocally(context, { raw: sent.raw, localUseConfirmed: true, bindAccountConfirmed: true }, transport);
  }
  return completed(context);
}

/** User chooses the reviewed online version. Internal protected copies replace
 * manual downloads; conflicts still need an explicit choice and a CAS fence. */
export async function receiveReviewedAccountProgress(context: Context, input: { review: Awaited<ReturnType<typeof reviewAccountVersions>>; confirmed: boolean }, transport: Transport) {
  permitted(context, input.confirmed);
  const review = input.review;
  const result = await resolveAccountVersions(context, { review, direction: 'online', copies: {
    local: review.localArchive, online: review.remoteArchive, pending: review.pendingArchive,
  }, allProfilesConfirmed: true, replacementConfirmed: true }, transport);
  if (result.outcome !== 'resolved') throw new Error('Confira o recibo da tentativa antes de abrir sua jornada.');
  return completed(context);
}

/** Advance a device to the latest online archive only when its local domain is
 * byte-for-byte unchanged from the last confirmed binding. Conflicts, pending
 * writes and local edits stay in the explicit review flow. */
export async function fastForwardUnchangedAccount(context: Context, input: { userId: string; bindingRaw?: string | null }, transport: Transport) {
  permitted(context, true);
  const storage=context.storage(),raw=input.bindingRaw??storage.getItem(ACCOUNT_BINDING_KEY);
  if(!raw||storage.getItem(ACCOUNT_BINDING_KEY)!==raw)return null;
  if(storage.getItem(ACCOUNT_INTENT_KEY)!==null||storage.getItem(ACCOUNT_RESOLUTION_KEY)!==null||storage.getItem(RESTORE_JOURNAL_KEY)!==null)return null;
  const binding=await inspectAccountBinding(raw,context.origin);
  if(binding.userId!==input.userId)throw new Error('O acesso não corresponde à conta deste progresso.');
  if(await accountBaselineDigest(storage)!==binding.baselineDigest)return null;
  const review=await reviewAccountVersions({origin:context.origin,expectedUserId:input.userId,storage,isCurrent:context.isCurrent,transport});
  if(storage.getItem(ACCOUNT_BINDING_KEY)!==raw)return null;
  if(review.revision===binding.revision){
    if(await accountDigest(review.remoteArchive)===binding.archiveSha256)return null;
    throw new Error('A conta mudou sem uma nova revisão válida. Preserve as versões para conferir.');
  }
  const result=await resolveAccountVersions(context,{review,direction:'online',copies:{local:review.localArchive,online:review.remoteArchive,pending:review.pendingArchive},allProfilesConfirmed:true,replacementConfirmed:true},transport);
  if(result.outcome!=='resolved')throw new Error('O recibo do progresso online ainda precisa ser conferido.');
  return completed(context);
}

/** Recover only the receipt of the existing operation; never blindly retry it. */
export async function resumeAccountConnection(context: Context, input: { raw: string; confirmed: boolean }, transport: Transport) {
  permitted(context, input.confirmed);
  const review = await reviewAccountTransfer(context, { raw: input.raw }, transport);
  if (!review.receipt) throw new Error('O envio ainda não foi confirmado. Abra as opções de recuperação para conferir antes de repetir.');
  await finishAccountTransferLocally(context, { raw: input.raw, localUseConfirmed: true, bindAccountConfirmed: true }, transport);
  return completed(context);
}
