/**
 * One name per field in encargos, ciclos and their steps (PENDENCIAS D.3, part 1; Matheus,
 * 03/12/2026: "Sim, comece"). Rules in docs/01-Domain-Core/00-Entidades.md §1: of each pair of
 * synonyms, the first stays.
 *
 * Progress saved before keeps the old fields; it is put in the single name once, when the store
 * loads it (and when a sync brings an old record). Values are never changed, only where they sit:
 * measured on 03/12/2026, no record on the account held different values in a pair.
 *
 * Pure. An item that needs nothing comes back as the same object, so callers can tell.
 */
type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);

/** Old field → the field that stays. The old one is dropped; the kept one wins when both exist. */
export const FIELD_SYNONYMS: ReadonlyArray<readonly [old: string, kept: string]> = [
  ['name', 'title'],
  ['areaPrimaryId', 'areaId'],
  ['subareaPrimaryId', 'subareaId'],
  // Part 4 (04/12/2026): one order field, as `sort_order` in the model.
  ['displayOrder', 'sortOrder'],
];
/** Fields that only repeated what the structure says (part 4): `children` was an always-empty list of ids. */
const DROPPED_FIELDS = ['children'] as const;
/** Where an encargo's steps sit, and a ciclo's. */
export type StepList = 'childItems' | 'childHabits';

/**
 * Part 2: a step names its parent in `parentId` (a first-level step of an encargo used to keep
 * `null` and point back by `taskId`), and every item carries its step list, empty when it has
 * none. A root keeps its own `parentId` (the journey or mission it was created in).
 */
function canonicalItem<T>(item: T, steps: StepList, parentId: string | undefined): T {
  if (!record(item)) return item;
  let out: Data | null = null;
  const edit = () => (out ??= { ...item });
  for (const [old, kept] of FIELD_SYNONYMS) {
    if (!Object.hasOwn(item, old)) continue;
    const target = edit();
    const keptValue = item[kept];
    if (keptValue === undefined || keptValue === null || keptValue === '') target[kept] = item[old];
    delete target[old];
  }
  for (const field of DROPPED_FIELDS) if (Object.hasOwn(item, field)) delete edit()[field];
  if (parentId !== undefined && item.parentId !== parentId) edit().parentId = parentId;
  const children = item[steps];
  if (children === undefined) edit()[steps] = [];
  else if (Array.isArray(children)) {
    const next = canonicalList(children, steps, typeof item.id === 'string' ? item.id : undefined);
    if (next !== children) edit()[steps] = next;
  }
  return (out ?? item) as T;
}

/**
 * A list of encargos (`childItems`) or ciclos (`childHabits`), with their steps, in single names;
 * the same array when nothing changed. `parentId` is given for a list of steps.
 */
export function canonicalList<T>(items: readonly T[], steps: StepList, parentId?: string): T[] {
  let changed = false;
  const next = items.map(item => { const done = canonicalItem(item, steps, parentId); if (done !== item) changed = true; return done; });
  return changed ? next : items as T[];
}
