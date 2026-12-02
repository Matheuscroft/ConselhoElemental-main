import { accountDigest } from './account-intent';
import type { AccountCommitReceipt } from './account-transport';

/** A receipt reference, not an authentication session or a second domain store. */
export const ACCOUNT_BINDING_KEY = 'conselho-elemental-account-binding-v1';
export interface AccountBinding extends AccountCommitReceipt {
  format: 'conselho-elemental-account-binding';
  version: 1;
  origin: string;
  baselineDigest: string;
}
const uuid = (s: unknown): s is string => typeof s === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const hash = (s: unknown): s is string => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
function invalid(): never { throw new Error('O vínculo da conta precisa de revisão. Preserve os dados deste navegador.'); }
export async function inspectAccountBinding(raw: string, origin: string): Promise<Readonly<AccountBinding>> {
  if (raw.length > 4096) invalid();
  let envelope: unknown;
  try { envelope = JSON.parse(raw); } catch { return invalid(); }
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) invalid();
  const e = envelope as Record<string, unknown>;
  if (Object.keys(e).length !== 2 || typeof e.payload !== 'string' || !hash(e.checksum) || await accountDigest(e.payload) !== e.checksum) invalid();
  let value: unknown;
  try { value = JSON.parse(e.payload); } catch { return invalid(); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  const v = value as Record<string, unknown>;
  const fields = ['format','version','origin','userId','operationId','revision','expectedRevision','archiveSha256','createdAt','baselineDigest'];
  if (Object.keys(v).length !== fields.length || fields.some(k => !Object.hasOwn(v,k))
    || v.format !== 'conselho-elemental-account-binding' || v.version !== 1 || !origin || v.origin !== origin
    || !uuid(v.userId) || !uuid(v.operationId) || !uuid(v.revision) || (v.expectedRevision !== 'empty' && !uuid(v.expectedRevision))
    || !hash(v.archiveSha256) || !hash(v.baselineDigest) || typeof v.createdAt !== 'string' || !Number.isFinite(Date.parse(v.createdAt))) invalid();
  return Object.freeze(v as unknown as AccountBinding);
}
export async function sealAccountBinding(value: AccountBinding): Promise<string> {
  const payload = JSON.stringify(value);
  const raw = JSON.stringify({ payload, checksum: await accountDigest(payload) });
  await inspectAccountBinding(raw,value.origin);
  return raw;
}
