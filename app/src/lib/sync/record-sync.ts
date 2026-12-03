/**
 * The per-record sync (ADR-005): the engine. The account live sync runs it (`account-live-sync.ts`).
 *
 * A device keeps, per record, the last version both it and the account agreed on (the "base",
 * with the account's revision of it) and a cursor: the last revision it read. A sync round:
 *
 * 1. Reads what other devices wrote since the cursor (`pull`, page by page).
 * 2. Compares this device's progress (as rows, `records.ts`) with the base and with what came:
 *    a record only one side changed takes that side; a record both sides changed is merged
 *    field by field against its base (`mergeValues`, the rules the account already uses);
 *    deleted on one side and edited on the other, the edit stays.
 * 3. Writes the result into this device (only when something came from the other devices and
 *    the progress did not change meanwhile).
 * 4. Sends what this device changed, only that, each change from the revision it started from.
 *    A record another device wrote in between comes back as a conflict and the round runs again.
 *    A second completion of the same ciclo for the same day is refused by the account: this
 *    device drops its own and keeps the one already saved (one ciclo, one day, one completion).
 *
 * A send that was cut before its answer needs no journal: the next round finds the account
 * already holding the same content (a conflict whose current version equals this device's)
 * and settles it as agreed. Pure apart from the given transport, base store and progress access.
 */
import { canonicalJson } from '@/lib/domain/format2';
import { mergeValues } from '@/lib/backup/account-merge';
import { placeRows } from './positions';
import { fromRecords, toRecords, type SavedStates, type SyncRow, type SyncTable } from './records';

/** A row as the account returns it. `deletedAt` set: the record was deleted (its data is empty). */
export interface RemoteRow extends SyncRow { rev: number; deletedAt: string | null; updatedAt?: string }
export interface SyncChange {
  table: SyncTable; id: string; baseRev: number | null;
  kind: string | null; parentId: string | null; position: number;
  /** `null` deletes the record. */
  data: Record<string, unknown> | null;
}
export interface PushResult {
  rev: number;
  applied: { table: SyncTable; id: string; rev: number | null }[];
  conflicts: { table: SyncTable; id: string; current: RemoteRow | null }[];
  rejected: { table: SyncTable; id: string; reason: string }[];
}
export interface PullResult { rows: RemoteRow[]; next: number; more: boolean }
export interface SyncTransport {
  push(operationId: string, changes: SyncChange[]): Promise<PushResult>;
  pull(since: number, limit: number): Promise<PullResult>;
}
/** Per record: the account's revision and the agreed row (`null` once deleted, so it can come back from that revision). */
export interface BaseEntry { rev: number; row: SyncRow | null }
export interface SyncBase { cursor: number; entries: Record<string, BaseEntry> }
export interface BaseStore {
  load(): Promise<SyncBase | null>;
  save(base: SyncBase): Promise<void>;
}
export interface RecordSyncOptions {
  transport: SyncTransport;
  base: BaseStore;
  /** This device's saved progress now (format 2), or `null` when it cannot be read faithfully. */
  readSaved: () => SavedStates | null;
  /** Puts the merged progress into this device. */
  writeSaved: (states: SavedStates) => void | Promise<void>;
  newOperationId?: () => string;
  pageSize?: number;
  /** Told when this device starts sending its changes (for the status line). */
  onSend?: () => void;
  /**
   * The progress as this device would read it back after saving it: the app keeps some lists in its
   * own order (a ciclo's completions follow the ciclos), so a merge is put in that order before it is
   * sent, and the other device does not receive a reordering one round later.
   */
  normalize?: (states: SavedStates) => SavedStates;
}
export interface SyncReport { rounds: number; pulled: number; pushed: number; merged: number; dropped: number }

export class RecordSyncBlocked extends Error {
  constructor(message: string) { super(message); this.name = 'RecordSyncBlocked'; }
}
/** The account kept changing for several rounds: it passes by itself, so it is retried like a lost connection. */
export class RecordSyncBusy extends Error {
  constructor() { super('A conta está mudando agora; tentando de novo em instantes.'); this.name = 'AccountTransientError'; }
}
const MAX_ROUNDS = 5;
const BATCH = 500;
const keyOf = (row: { table: string; id: string }) => `${row.table}|${row.id}`;
const content = (row: SyncRow | null | undefined) => row ? canonicalJson({ kind: row.kind, parentId: row.parentId, position: row.position, data: row.data }) : null;
const same = (a: SyncRow | null | undefined, b: SyncRow | null | undefined) => content(a) === content(b);
/** The progress as rows, each keeping the position it had (spaced positions, `positions.ts`). */
const rowsOf = (states: SavedStates, had: (key: string) => SyncRow | null | undefined) =>
  placeRows(toRecords(states), row => had(keyOf(row))?.position);
const plain = (row: RemoteRow): SyncRow | null => row.deletedAt ? null
  : { table: row.table, id: row.id, kind: row.kind, parentId: row.parentId, position: row.position, data: row.data };

/**
 * One record seen from three sides. `undefined` on a side: that side does not have it (never had,
 * or deleted it). Returns what this device should hold.
 */
export function mergeRecord(base: SyncRow | null | undefined, local: SyncRow | null | undefined, remote: SyncRow | null | undefined): SyncRow | null {
  if (same(local, base)) return remote ?? null;
  if (same(remote, base)) return local ?? null;
  // Both sides changed it. Deleted on one side and edited on the other: the edit stays.
  if (!local) return remote ?? null;
  if (!remote) return local;
  const fields = (row: SyncRow) => ({ kind: row.kind, parentId: row.parentId, position: row.position, data: row.data });
  const merged = mergeValues(base ? fields(base) : undefined, fields(local), fields(remote)) as ReturnType<typeof fields>;
  return { table: local.table, id: local.id, ...merged };
}

export function createRecordSync(options: RecordSyncOptions) {
  const { transport, base: store } = options;
  const pageSize = options.pageSize ?? 1000;
  const newOperationId = options.newOperationId ?? (() => crypto.randomUUID());
  const normalize = options.normalize ?? ((states: SavedStates) => states);
  let job: Promise<SyncReport> | null = null;

  async function pullAll(cursor: number): Promise<{ rows: Map<string, RemoteRow>; next: number }> {
    const rows = new Map<string, RemoteRow>();
    let next = cursor;
    for (;;) {
      const page = await transport.pull(next, pageSize);
      for (const row of page.rows) rows.set(keyOf(row), row);
      if (page.next <= next && page.rows.length) throw new RecordSyncBlocked('A conta devolveu uma leitura fora de ordem.');
      next = page.next;
      if (!page.more) return { rows, next };
    }
  }

  /**
   * One round on a copy of the base; the copy is kept only when the round finished its writes.
   * `carried`: versions the account answered with in a conflict. They are merged like anything
   * read (against the old base), never taken as the base directly, so neither side's edits are lost.
   */
  async function round(agreed: SyncBase, carried: Map<string, RemoteRow | null>, report: SyncReport): Promise<{ status: 'done' | 'again'; base: SyncBase }> {
    const base: SyncBase = structuredClone(agreed);
    const saved = options.readSaved();
    if (!saved) throw new RecordSyncBlocked('O progresso deste aparelho não pôde ser lido por inteiro. Nada foi enviado.');
    const local = new Map(rowsOf(saved, key => base.entries[key]?.row).map(row => [keyOf(row), row]));

    // 1–2. What came from the other devices (and the versions a conflict answered with), merged with this device.
    const { rows: pulled, next } = await pullAll(base.cursor);
    const incoming = new Map<string, RemoteRow | null>(carried);
    for (const [key, row] of pulled) {
      // This device's own sends come back on the next read with the revision it already holds: nothing new.
      if (base.entries[key]?.rev === row.rev) continue;
      report.pulled++;
      const held = incoming.get(key);
      if (!held || held.rev <= row.rev) incoming.set(key, row);
    }
    const target = new Map(local);
    for (const [key, remote] of incoming) {
      const result = mergeRecord(base.entries[key]?.row, local.get(key), remote ? plain(remote) : null);
      if (!same(result, local.get(key))) report.merged++;
      if (result) target.set(key, result); else target.delete(key);
      if (remote) base.entries[key] = { rev: remote.rev, row: plain(remote) };
      else delete base.entries[key];
    }
    base.cursor = next;

    // 3. Into this device, unless it changed while the round ran (then the round starts over, nothing kept).
    const merged = normalize(fromRecords([...target.values()]));
    // The progress holds its lists in order; as rows again, each keeps the position it had where the
    // order allows, and only the rows the merge moved get a new one (sent in this same round).
    const had = new Map(target);
    target.clear();
    for (const row of rowsOf(merged, key => had.get(key))) target.set(keyOf(row), row);
    if (canonicalJson(merged) !== canonicalJson(saved)) {
      const now = options.readSaved();
      if (!now || canonicalJson(now) !== canonicalJson(saved)) return { status: 'again', base: agreed };
      await options.writeSaved(merged);
    }
    carried.clear();
    await store.save(base);

    // 4. What this device changed, each from the revision it started from.
    const changes: SyncChange[] = [];
    for (const [key, row] of target) {
      const entry = base.entries[key];
      if (entry && same(entry.row, row)) continue;
      changes.push({ table: row.table, id: row.id, baseRev: entry?.rev ?? null, kind: row.kind, parentId: row.parentId, position: row.position, data: row.data });
    }
    for (const [key, entry] of Object.entries(base.entries)) {
      if (entry.row && !target.has(key)) {
        changes.push({ table: entry.row.table, id: entry.row.id, baseRev: entry.rev, kind: entry.row.kind, parentId: entry.row.parentId, position: entry.row.position, data: null });
      }
    }
    if (!changes.length) return { status: 'done', base };
    options.onSend?.();

    let again = false;
    const dropped = new Set<string>();
    for (let at = 0; at < changes.length; at += BATCH) {
      const batch = changes.slice(at, at + BATCH);
      const sent = new Map(batch.map(change => [keyOf(change), change]));
      const result = await transport.push(newOperationId(), batch);
      for (const item of result.applied) {
        const change = sent.get(keyOf(item));
        if (!change) continue;
        if (item.rev === null) delete base.entries[keyOf(item)];
        else base.entries[keyOf(item)] = { rev: item.rev, row: change.data ? target.get(keyOf(item)) ?? null : null };
        report.pushed++;
      }
      for (const conflict of result.conflicts) { carried.set(keyOf(conflict), conflict.current); again = true; }
      for (const refused of result.rejected) {
        if (refused.reason === 'duplicate_completion') dropped.add(keyOf(refused));
        else throw new RecordSyncBlocked('A conta recusou uma alteração deste aparelho.');
      }
      await store.save(base);
    }
    if (dropped.size) {
      // The account already holds a completion of that ciclo for that day: this device lets its own go.
      const now = options.readSaved();
      if (!now) throw new RecordSyncBlocked('O progresso deste aparelho não pôde ser lido por inteiro.');
      await options.writeSaved(fromRecords(toRecords(now).filter(row => !dropped.has(keyOf(row)))));
      report.dropped += dropped.size;
      again = true;
    }
    return { status: again ? 'again' : 'done', base };
  }

  async function run(): Promise<SyncReport> {
    const report: SyncReport = { rounds: 0, pulled: 0, pushed: 0, merged: 0, dropped: 0 };
    let base = (await store.load()) ?? { cursor: 0, entries: {} };
    const carried = new Map<string, RemoteRow | null>();
    for (let n = 0; n < MAX_ROUNDS; n++) {
      report.rounds++;
      const result = await round(base, carried, report);
      base = result.base;
      if (result.status === 'done') return report;
    }
    throw new RecordSyncBusy();
  }

  return {
    /** One sync: everything that came in is merged here, everything changed here is sent. One at a time. */
    sync(): Promise<SyncReport> {
      if (!job) job = run().finally(() => { job = null; });
      return job;
    },
  };
}
export type RecordSync = ReturnType<typeof createRecordSync>;

/** True when this device holds something the account has not confirmed yet (compared with the base). */
export function hasUnsentChanges(base: SyncBase | null, states: SavedStates): boolean {
  if (!base) return true;
  const rows = new Map(rowsOf(states, key => base.entries[key]?.row).map(row => [keyOf(row), row]));
  for (const [key, row] of rows) if (!same(base.entries[key]?.row, row)) return true;
  return Object.entries(base.entries).some(([key, entry]) => entry.row && !rows.has(key));
}

/** Everything the account holds now, and the revision it was read at. */
export async function readWholeAccount(transport: SyncTransport, pageSize = 1000): Promise<{ rows: RemoteRow[]; cursor: number }> {
  const rows = new Map<string, RemoteRow>();
  let cursor = 0;
  for (;;) {
    const page = await transport.pull(cursor, pageSize);
    for (const row of page.rows) rows.set(keyOf(row), row);
    if (page.next <= cursor && page.rows.length) throw new RecordSyncBlocked('A conta devolveu uma leitura fora de ordem.');
    cursor = page.next;
    if (!page.more) return { rows: [...rows.values()], cursor };
  }
}
/** The progress the account holds, from its rows (`null` when it holds none). */
export function progressOfRows(rows: readonly RemoteRow[]): SavedStates | null {
  const live = rows.map(plain).filter((row): row is SyncRow => row !== null);
  return live.length ? fromRecords(live) : null;
}

/** A base kept in memory (tests, and until stage 4 adds the IndexedDB one). */
export function memoryBase(initial: SyncBase | null = null): BaseStore & { current: () => SyncBase | null } {
  let saved = initial ? structuredClone(initial) : null;
  return {
    load: async () => saved ? structuredClone(saved) : null,
    save: async base => { saved = structuredClone(base); },
    current: () => saved,
  };
}
