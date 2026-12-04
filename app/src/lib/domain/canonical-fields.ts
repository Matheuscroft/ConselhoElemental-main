/**
 * The structure of encargos, ciclos and their steps as the store holds them (PENDENCIAS D.3,
 * 03–04/12/2026): a step names its parent in `parentId`, and every item carries its step list,
 * empty when it has none. A root keeps its own `parentId` (the journey or mission it was created
 * in). Format 2 relies on this to save the steps flat and put them back exactly.
 *
 * The one-time conversion of the old field names (listed in PENDENCIAS D.3) left on 04/12/2026,
 * after every device had opened the new version (Matheus: "pode concluir").
 *
 * Pure. An item that needs nothing comes back as the same object, so callers can tell.
 */
type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);

/** Where an encargo's steps sit, and a ciclo's. */
export type StepList = 'childItems' | 'childHabits';

function canonicalItem<T>(item: T, steps: StepList, parentId: string | undefined): T {
  if (!record(item)) return item;
  let out: Data | null = null;
  const edit = () => (out ??= { ...item });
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
 * A list of encargos (`childItems`) or ciclos (`childHabits`), with their steps, in this structure;
 * the same array when nothing changed. `parentId` is given for a list of steps.
 */
export function canonicalList<T>(items: readonly T[], steps: StepList, parentId?: string): T[] {
  let changed = false;
  const next = items.map(item => { const done = canonicalItem(item, steps, parentId); if (done !== item) changed = true; return done; });
  return changed ? next : items as T[];
}

/**
 * A rotation's single state (04/12/2026). A rotation saved before kept `isActive` beside an
 * optional `status`: one made in Treinos and not put in Ciclos is `PLANNING`; otherwise
 * `isActive` decides, as the agenda read it. Same array when nothing changed.
 */
export function canonicalSequences<T>(items: readonly T[]): T[] {
  let changed = false;
  const next = items.map(item => {
    if (!record(item) || !Object.hasOwn(item, 'isActive')) return item;
    changed = true;
    const { isActive, ...rest } = item;
    return { ...rest, status: item.status === 'PLANNING' ? 'PLANNING' : isActive === true ? 'ACTIVE' : 'PAUSED' } as T;
  });
  return changed ? next : items as T[];
}
