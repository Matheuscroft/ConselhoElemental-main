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
];
const CHILD_LISTS = ['childItems', 'childHabits'] as const;

function canonicalItem<T>(item: T): T {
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
  for (const list of CHILD_LISTS) {
    const children = item[list];
    if (!Array.isArray(children)) continue;
    const next = canonicalList(children);
    if (next !== children) edit()[list] = next;
  }
  return (out ?? item) as T;
}

/** A list of encargos or ciclos (with their steps) in single names; the same array when nothing changed. */
export function canonicalList<T>(items: readonly T[]): T[] {
  let changed = false;
  const next = items.map(item => { const done = canonicalItem(item); if (done !== item) changed = true; return done; });
  return changed ? next : items as T[];
}
