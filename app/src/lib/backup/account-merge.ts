import { savedStores, type ProgressSnapshot } from './progress-backup';
import { completionIds, completionsByHabit, settleMergedProfile } from './merge-completions';

/**
 * Three-way merge of two progress archives against the last version both sides
 * agreed on (the "base", i.e. the archive of the last confirmed revision).
 *
 * It is what makes the account sync automatic: a phone and a notebook can both
 * create, edit and delete while offline and still converge, without a screen
 * asking which copy wins. Rules, from most to least specific:
 *
 * - Lists whose items all carry a unique `id` are merged item by item, so two
 *   devices adding different things keep both. An item removed on one side and
 *   left untouched on the other is removed; removed on one side and edited on
 *   the other, the edit is kept (never lose what someone just typed).
 * - XP balances (`xp_fire`, `xp_earth`, `xp_water`, `xp_air`, `totalScore`, and the
 *   workout strength points) are
 *   counters: each side's gain is added to the base, so XP earned on both
 *   devices is never overwritten by the other. No formula changes here.
 * - Lists of plain values (ids, days) behave like sets: additions and removals
 *   from both sides are applied.
 * - Anything else changed on both sides to different values goes to the side
 *   whose enclosing record has the newest `updatedAt`, or to this device.
 *
 * Profiles: the active profile lives in the top-level lists and the others in
 * `accountDataById`, so two devices on different profiles would otherwise look
 * like they rewrote everything. Each side is lifted to one map of profiles,
 * merged by profile, then projected back with this device's active profile.
 *
 * Without a base (a device that synced before this existed) the same rules run
 * as a union: nothing is deleted and nothing is lost, at the cost of a removal
 * made on the other device coming back once.
 *
 * Pure: no storage, network or store access.
 */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Data = Record<string, unknown>;
type Side = 'local' | 'remote';
const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const COUNTERS = new Set(['xp_fire', 'xp_earth', 'xp_water', 'xp_air', 'totalScore', 'strengthProgressPoints', 'strengthStat']);
const PROFILE_FIELDS = ['executionLogs', 'user', 'onboarding', 'customAreas', 'customSubareas', 'linkedSubareasByAreaId', 'actions', 'tasks', 'habits', 'cycleSequences', 'sequenceMemberships', 'commitments', 'projects', 'quests', 'drafts'] as const;
const ROOT_PROFILE = '__sem-perfil__';

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (record(value)) return `{${Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
const same = (a: unknown, b: unknown) => a === b || canonicalJson(a) === canonicalJson(b);

function keyed(value: unknown): value is Data[] {
  if (!Array.isArray(value) || !value.every(record)) return false;
  const ids = value.map(item => item.id);
  return ids.every(id => typeof id === 'string' && id.length > 0) && new Set(ids).size === ids.length;
}
const primitive = (value: unknown): value is (string | number | boolean | null)[] =>
  Array.isArray(value) && value.every(item => item === null || ['string', 'number', 'boolean'].includes(typeof item));

function stamp(value: unknown): number {
  if (!record(value)) return Number.NaN;
  const raw = value.updatedAt ?? value.lastLoginAt;
  return typeof raw === 'string' ? Date.parse(raw) : Number.NaN;
}

export interface MergeReport {
  /** Fields changed on both sides to different values, decided by the rules above. */
  conflicts: number;
  /** Items removed on one side but edited on the other, kept. */
  keptEdits: number;
  /** True when no common base was available and the union rules ran. */
  withoutBase: boolean;
}

/** A record whose counters moved since the base: equal sides still each add their change. */
function movedCounters(base: Data, side: Data): boolean {
  return Object.keys(side).some(key => COUNTERS.has(key) && typeof side[key] === 'number' && typeof base[key] === 'number' && side[key] !== base[key]);
}

function createMerger(hasBase: boolean, report: MergeReport) {
  function merge(base: unknown, local: unknown, remote: unknown, key: string, prefer: Side): unknown {
    // Counters add each side's change since the base, even when both sides made the
    // same change (two devices each earning 10 XP end at 10 apiece: the account gets 20).
    if (hasBase && COUNTERS.has(key) && typeof base === 'number' && typeof local === 'number' && typeof remote === 'number') {
      return Math.max(0, base + (local - base) + (remote - base));
    }
    if (same(local, remote) && !(hasBase && record(base) && record(local) && record(remote) && !same(base, local) && movedCounters(base, local))) return local;
    if (hasBase) {
      if (same(base, local)) return remote;
      if (same(base, remote)) return local;
    }
    // Both sides moved away from the base (or there is no base to tell).
    if (local === undefined || remote === undefined) {
      if (hasBase && base !== undefined) report.keptEdits++;
      return local ?? remote;
    }
    if (typeof local === 'number' && typeof remote === 'number' && COUNTERS.has(key)) {
      if (hasBase && typeof base === 'number') return Math.max(0, base + (local - base) + (remote - base));
      return Math.max(local, remote);
    }
    // Two different entities in the same slot (e.g. each device started its own
    // active workout): never stitch their fields together, keep one whole. The
    // profile's character is the exception: every new device creates it with a
    // random id, and keeping one whole would drop the other device's XP.
    if (key !== 'user' && record(local) && record(remote) && typeof local.id === 'string' && typeof remote.id === 'string' && local.id !== remote.id) {
      report.conflicts++;
      return prefer === 'local' ? local : remote;
    }
    if (record(local) && record(remote)) return mergeRecord(record(base) ? base : undefined, local, remote, prefer);
    if (keyed(local) && keyed(remote)) return mergeKeyed(keyed(base) ? base : undefined, local, remote, prefer);
    if (primitive(local) && primitive(remote)) return mergeSet(primitive(base) ? base : undefined, local, remote);
    report.conflicts++;
    return prefer === 'local' ? local : remote;
  }
  function mergeRecord(base: Data | undefined, local: Data, remote: Data, inherited: Side): Data {
    const l = stamp(local), r = stamp(remote);
    const prefer: Side = Number.isFinite(l) && Number.isFinite(r) && l !== r ? (l > r ? 'local' : 'remote') : inherited;
    const out: Data = {};
    for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      const value = merge(base?.[key], local[key], remote[key], key, prefer);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  function mergeKeyed(base: Data[] | undefined, local: Data[], remote: Data[], prefer: Side): Data[] {
    const byId = (items: Data[] | undefined) => new Map((items ?? []).map(item => [item.id as string, item]));
    const b = byId(base), l = byId(local), r = byId(remote);
    // This device's order first; items only the other device has go right after
    // the item that precedes them there, so new entries land where they were made.
    const order = local.map(item => item.id as string), placed = new Set(order);
    remote.forEach((item, index) => {
      const id = item.id as string;
      if (placed.has(id)) return;
      let at = 0;
      for (let k = index - 1; k >= 0; k--) {
        const position = order.indexOf(remote[k].id as string);
        if (position >= 0) { at = position + 1; break; }
      }
      order.splice(at, 0, id); placed.add(id);
    });
    const out: Data[] = [];
    for (const id of order) {
      const value = merge(b.get(id), l.get(id), r.get(id), 'id', prefer);
      if (record(value)) out.push(value);
    }
    return out;
  }
  function mergeSet<T>(base: T[] | undefined, local: T[], remote: T[]): T[] {
    const inBase = new Set(base ?? []), inLocal = new Set(local), inRemote = new Set(remote);
    const removedHere = hasBase ? (value: T) => inBase.has(value) && !inLocal.has(value) : () => false;
    const out = remote.filter(value => !removedHere(value));
    for (const value of local) if (!inRemote.has(value) && (!hasBase || !inBase.has(value))) out.push(value);
    return [...new Set(out)];
  }
  return merge;
}

function liftProfiles(state: Data) {
  const active = typeof state.currentAccountId === 'string' ? state.currentAccountId : ROOT_PROFILE;
  const profiles: Data = { ...(record(state.accountDataById) ? state.accountDataById : {}) };
  profiles[active] = Object.fromEntries(PROFILE_FIELDS.map(field => [field, state[field]]));
  const rest: Data = {};
  for (const [key, value] of Object.entries(state)) {
    if (!(PROFILE_FIELDS as readonly string[]).includes(key) && key !== 'accountDataById' && key !== 'currentAccountId') rest[key] = value;
  }
  return { profiles, rest };
}

function mergeCore(base: Data | undefined, local: Data, remote: Data, merge: ReturnType<typeof createMerger>): Data {
  const b = base ? liftProfiles(base) : undefined, l = liftProfiles(local), r = liftProfiles(remote);
  const profiles = merge(b?.profiles, l.profiles, r.profiles, 'profiles', 'local') as Data;
  const rest = merge(b?.rest, l.rest, r.rest, 'core', 'local') as Data;
  // Project back with this device's active profile: switching profiles is a choice made per device.
  const active = typeof local.currentAccountId === 'string' ? local.currentAccountId : ROOT_PROFILE;
  const current = record(profiles[active]) ? profiles[active] as Data : Object.fromEntries(PROFILE_FIELDS.map(field => [field, local[field]]));
  const localStash = record(local.accountDataById) ? local.accountDataById : {};
  const accountDataById: Data = {};
  for (const [id, data] of Object.entries(profiles)) {
    if (id === ROOT_PROFILE) continue;
    // The active profile's stash is a stale copy refreshed on every switch; keep this device's own.
    if (id === active) { if (Object.hasOwn(localStash, id)) accountDataById[id] = localStash[id]; continue; }
    accountDataById[id] = data;
  }
  // One habit, one day, one completion; streaks of the habits the merge changed (merge-completions.ts).
  const sides = { local: completionIds(local), remote: completionIds(remote), base: completionIds(base) };
  const before = completionsByHabit(local);
  const settled = settleMergedProfile(current, sides, before).profile;
  for (const [id, data] of Object.entries(accountDataById)) if (record(data)) accountDataById[id] = settleMergedProfile(data, sides, before).profile;
  const out: Data = {};
  // Keep the archive's own key order so the validator and digests stay stable.
  for (const key of Object.keys(local)) {
    if (key === 'accountDataById') out[key] = accountDataById;
    else if (key === 'currentAccountId') out[key] = local.currentAccountId;
    else if ((PROFILE_FIELDS as readonly string[]).includes(key)) out[key] = settled[key];
    else out[key] = rest[key];
  }
  return out;
}

/** Store states only (`stores.core.state` / `stores.fitness.state`), already validated. */
export function mergeProgressStates(
  base: { core: Data; fitness: Data } | null,
  local: { core: Data; fitness: Data },
  remote: { core: Data; fitness: Data },
): { core: Data; fitness: Data; report: MergeReport } {
  const report: MergeReport = { conflicts: 0, keptEdits: 0, withoutBase: !base };
  const merge = createMerger(!!base, report);
  const core = mergeCore(base?.core, local.core, remote.core, merge);
  const fitnessMerged = merge(base?.fitness, local.fitness, remote.fitness, 'fitness', 'local') as Data;
  // The fitness module follows the core's active profile on this device.
  const fitness: Data = {};
  for (const key of Object.keys(local.fitness)) fitness[key] = key === 'currentAccountId' ? local.fitness.currentAccountId : fitnessMerged[key];
  return { core, fitness, report };
}

/** Snapshot wrapper: keeps this device's envelope metadata and stamps a new date. */
export function mergeProgressSnapshots(base: ProgressSnapshot | null, local: ProgressSnapshot, remote: ProgressSnapshot) {
  const merged = mergeProgressStates(
    base ? { core: base.stores.core.state, fitness: base.stores.fitness.state } : null,
    { core: local.stores.core.state, fitness: local.stores.fitness.state },
    { core: remote.stores.core.state, fitness: remote.stores.fitness.state },
  );
  const snapshot: ProgressSnapshot = {
    ...local,
    createdAt: new Date().toISOString(),
    stores: {
      core: { ...local.stores.core, state: merged.core },
      fitness: { ...local.stores.fitness, state: merged.fitness },
    },
  };
  return { snapshot, report: merged.report };
}

/**
 * True when two archives carry the same domain content, ignoring envelope dates. Compared as
 * saved (format 2): derived values and the stale copy of the active profile do not count.
 */
export function sameProgressContent(a: ProgressSnapshot, b: ProgressSnapshot): boolean {
  return canonicalJson(savedStores(a)) === canonicalJson(savedStores(b));
}
export type { Json as MergeJson };
