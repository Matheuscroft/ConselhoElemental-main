import { createProgressBackup, inspectProgressBackup, type BackupSummary, type ProgressSnapshot } from './progress-backup';
import { auditCriticalProgress } from './critical-progress';
import { progressFingerprint } from './restore-comparison';

export interface LocalAssociationContext {
  origin: string;
  readLocal: () => ProgressSnapshot;
  isCurrent: () => boolean;
  signal?: AbortSignal;
}
export interface LocalAssociationReview {
  readonly profileName: string;
  readonly summary: Readonly<BackupSummary>;
  readonly xp: readonly Readonly<{ element: string; amount: number }>[];
  readonly associationAllowed: false;
}
interface BoundReview { archive: string; fingerprint: string; origin: string; fields: { core: string[]; fitness: string[] } }
// Ephemeral review only: no new persisted state, binding or authorization claim.
const boundReviews = new WeakMap<LocalAssociationReview, BoundReview>();
function active(context: LocalAssociationContext): void {
  if (context.signal?.aborted || !context.isCurrent()) throw new Error('Conferência cancelada ou desatualizada. Confira novamente.');
}
function current(context: LocalAssociationContext, expected: Pick<BoundReview, 'origin' | 'fingerprint'>): void {
  active(context);
  const snapshot = context.readLocal();
  if (context.origin !== expected.origin || snapshot.source.origin !== expected.origin
    || progressFingerprint(snapshot) !== expected.fingerprint) {
    throw new Error('O progresso mudou. Refaça a conferência antes de continuar.');
  }
}
export function assertLocalAssociationReviewCurrent(review: LocalAssociationReview, context: LocalAssociationContext): void {
  const bound = boundReviews.get(review);
  if (!bound) throw new Error('Prepare uma nova conferência neste navegador.');
  current(context, bound);
}
/** No session/client reads or writes. Snapshot serialization starts before awaits. */
export async function prepareLocalAssociationReview(input: LocalAssociationContext): Promise<LocalAssociationReview> {
  const context = { ...input }; active(context);
  const snapshot = context.readLocal();
  if (!context.origin || snapshot.source.origin !== context.origin) throw new Error('A origem do progresso precisa de revisão.');
  const baseline = { origin: context.origin, fingerprint: progressFingerprint(snapshot) };
  const archive = await createProgressBackup(snapshot);
  active(context);
  const { backup, summary } = await inspectProgressBackup(archive);
  const audit = auditCriticalProgress(backup);
  if (audit.issues.length || audit.truncated) throw new Error('O progresso contém registros que precisam de revisão. Guarde sua cópia antes de associar uma conta.');
  current(context, baseline);
  const user = backup.stores.core.state.user as Record<string, unknown>;
  const xp = [['xp_earth', 'Terra'], ['xp_fire', 'Fogo'], ['xp_water', 'Água'], ['xp_air', 'Ar']].map(([key, element]) => Object.freeze({ element, amount: user[key] as number }));
  const review: LocalAssociationReview = Object.freeze({
    profileName: typeof user.name === 'string' && user.name.trim() ? user.name : 'Seu personagem',
    summary: Object.freeze({ ...summary }), xp: Object.freeze(xp), associationAllowed: false,
  });
  boundReviews.set(review, { ...baseline, archive, fields: { core: Object.keys(backup.stores.core.state), fitness: Object.keys(backup.stores.fitness.state) } });
  return review;
}
