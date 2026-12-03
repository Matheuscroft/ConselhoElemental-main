/**
 * Spaced positions for the per-record sync (ADR-005, stage 6).
 *
 * The adapter (`records.ts`) numbers each list 0, 1, 2…: a new item at the top would renumber,
 * and resend, every item after it. Here each row keeps the position it already had on the
 * account whenever the order still allows it, and only new or moved rows get a new one, in the
 * gap between their neighbours.
 *
 * Positions only order rows among themselves (`fromRecords` sorts by position, then id). Within
 * each table they are kept strictly increasing in the order the adapter lists the rows, so every
 * list read back from any subset of a table (by kind, by parent, or the whole table) keeps its
 * order. Pure.
 */
import type { SyncRow } from './records';

const GAP = 1024;
const LIMIT = 2_000_000_000; // the account refuses positions beyond ±2e9

/** Indexes of a longest strictly increasing run of `values` (skipping `undefined`). */
function longestRising(values: readonly (number | undefined)[]): Set<number> {
  const tails: number[] = []; // index in `values` of the smallest tail of each length
  const before = new Map<number, number>();
  values.forEach((value, index) => {
    if (value === undefined) return;
    let low = 0, high = tails.length;
    while (low < high) { const mid = (low + high) >> 1; if ((values[tails[mid]] as number) < value) low = mid + 1; else high = mid; }
    if (low > 0) before.set(index, tails[low - 1]);
    tails[low] = index;
  });
  const kept = new Set<number>();
  for (let at: number | undefined = tails[tails.length - 1]; at !== undefined; at = before.get(at)) kept.add(at);
  return kept;
}

function placeTable(rows: readonly SyncRow[], previous: (row: SyncRow) => number | undefined): number[] {
  const had = rows.map(row => {
    const value = previous(row);
    return value !== undefined && Number.isInteger(value) && Math.abs(value) <= LIMIT ? value : undefined;
  });
  const kept = longestRising(had);
  const out = rows.map((_, index) => kept.has(index) ? had[index] as number : NaN);
  for (let start = 0; start < rows.length;) {
    if (kept.has(start)) { start++; continue; }
    let end = start;
    while (end < rows.length && !kept.has(end)) end++;
    const count = end - start;
    const low = start > 0 ? out[start - 1] : (end < rows.length ? out[end] - GAP * (count + 1) : 0);
    const high = end < rows.length ? out[end] : low + GAP * (count + 1);
    const step = Math.floor((high - low) / (count + 1));
    if (step < 1 || low < -LIMIT || high > LIMIT) return rows.map((_, index) => (index + 1) * GAP); // no room: number the table again
    for (let n = 0; n < count; n++) out[start + n] = low + step * (n + 1);
    start = end;
  }
  return out;
}

/**
 * The rows with spaced positions. `previous` gives the position a row had on the account (the
 * base, or the rows just merged), `undefined` for a row new here. The rows' order is kept.
 */
export function placeRows(rows: readonly SyncRow[], previous: (row: SyncRow) => number | undefined): SyncRow[] {
  const byTable = new Map<string, number[]>();
  rows.forEach((row, index) => { const list = byTable.get(row.table); if (list) list.push(index); else byTable.set(row.table, [index]); });
  const out = rows.map(row => ({ ...row }));
  for (const indexes of byTable.values()) {
    const placed = placeTable(indexes.map(index => rows[index]), previous);
    indexes.forEach((index, n) => { out[index].position = placed[n]; });
  }
  return out;
}
