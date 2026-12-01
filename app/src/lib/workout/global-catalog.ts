/**
 * The exercise catalog belongs to the app, not to each person (item 15; Matheus, 01/12/2026):
 * everyone reads the same 235 exercises from the code, and an account keeps only the exercises
 * the person created.
 *
 * Until now every profile carried its own copy of the catalog, twice (the legacy list and the
 * native one), and the native copy gave each exercise a random id per profile. Plans and
 * sessions point at those ids. Here each catalog exercise gets one stable id, the same on every
 * device and account, computed from its catalog id; `moveCatalogOutOfAccount` drops the copies
 * from a profile and points its plans and sessions at the stable ids. It is idempotent.
 *
 * Pure: no stores, storage or network.
 */
type Data = Record<string, unknown>;
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);

/** 128-bit string hash (cyrb128): deterministic, fast, and plenty for a few hundred ids. */
function hash128(text: string): [number, number, number, number] {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < text.length; i++) {
    const k = text.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4; h2 ^= h1; h3 ^= h1; h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/** The stable id of a catalog exercise: UUID v4-shaped (the native module requires it), from its catalog id. */
export function stableExerciseId(catalogId: string): `${string}-${string}-${string}-${string}-${string}` {
  const hex = hash128(`conselho-elemental/exercise/${catalogId}`).map(part => part.toString(16).padStart(8, '0')).join('').split('');
  hex[12] = '4';
  hex[16] = '89ab'[parseInt(hex[16], 16) & 3];
  const s = hex.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

/** Points every exercise reference of a plan or session at its new id. */
function remapExercises(items: unknown, key: 'exercises' | 'exerciseResults', ids: ReadonlyMap<string, string>): { value: unknown; changed: boolean } {
  if (!record(items) || !Array.isArray(items[key])) return { value: items, changed: false };
  let changed = false;
  const list = (items[key] as unknown[]).map(item => {
    if (!record(item) || typeof item.exerciseId !== 'string' || !ids.has(item.exerciseId)) return item;
    changed = true;
    return { ...item, exerciseId: ids.get(item.exerciseId) };
  });
  return changed ? { value: { ...items, [key]: list }, changed } : { value: items, changed: false };
}

/**
 * A profile's native workout data without the copies of the catalog: entries that copy a catalog
 * exercise leave, and plans, the session in progress, daily check-ins and history point at the
 * stable ids. Exercises the person created stay as they are. Returns the same object when there
 * was nothing to move.
 */
export function moveCatalogOutOfAccount<T extends Data>(data: T, catalogIds: ReadonlySet<string>): T {
  if (!Array.isArray(data.nativeCatalog)) return data;
  const ids = new Map<string, string>();
  const own: unknown[] = [];
  for (const entry of data.nativeCatalog) {
    if (record(entry) && typeof entry.id === 'string' && typeof entry.legacyId === 'string' && catalogIds.has(entry.legacyId)) ids.set(entry.id, stableExerciseId(entry.legacyId));
    else own.push(entry);
  }
  if (!ids.size) return data;
  const out: Data = { ...data, nativeCatalog: own };
  if (Array.isArray(data.templates)) out.templates = data.templates.map(template => remapExercises(template, 'exercises', ids).value);
  if (Array.isArray(data.nativeHistory)) out.nativeHistory = data.nativeHistory.map(session => remapExercises(session, 'exerciseResults', ids).value);
  if (record(data.activeNativeSession)) out.activeNativeSession = remapExercises(data.activeNativeSession, 'exerciseResults', ids).value;
  if (record(data.nativeCheckins)) out.nativeCheckins = Object.fromEntries(Object.entries(data.nativeCheckins).map(([key, session]) => [key, remapExercises(session, 'exerciseResults', ids).value]));
  return out as T;
}

/** A profile's legacy catalog without the catalog's own exercises (they come from the code). */
export function ownLegacyExercises<T extends { id: string }>(catalog: readonly T[], catalogIds: ReadonlySet<string>): T[] {
  return catalog.filter(exercise => !catalogIds.has(exercise.id));
}
