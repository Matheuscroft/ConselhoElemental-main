import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// ADR-005, stage 3: the engine, with simulated devices, against the same SQL as the server.
const out = await build({ stdin: { contents: `export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export * from './src/lib/sync/positions'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { createRecordSync, createSyncTransport, memoryBase, mergeRecord, canonicalJson, placeRows } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

/** A Supabase-like client over the test database, signed in as `userId`. */
const clientFor = (userId, hooks = {}) => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: (name, args) => (async () => {
    try {
      hooks.before?.(name, args);
      const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
      const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
      const data = (await userQuery(db, userId, sql, params)).rows[0].value;
      hooks.after?.(name, data);
      return { data, error: null };
    } catch (error) {
      if (error.name === 'Cut') throw error;
      return { data: null, error: { message: error.message } };
    }
  })(),
});
const empty = () => ({
  core: { events: [], customAreas: [], actions: [], cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [], user: { name: 'Mago' }, onboarding: { done: true }, customSubareas: {} },
  fitness: { customExercises: [], templates: [], activeNativeSession: null, nativeHistory: [], nativeCheckins: {}, bodyMeasurements: [], ratings: [] },
});
async function newAccount() {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  return userId;
}
/** A device of the account: its own saved progress and its own base. */
function device(userId, start = empty(), hooks = {}) {
  let state = structuredClone(start);
  const base = memoryBase();
  const transport = createSyncTransport(clientFor(userId, hooks), userId);
  const sync = createRecordSync({ transport, base, readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => sync.sync(), edit: fn => fn(state.core, state.fitness), get state() { return state; }, base };
}
const same = (a, b) => canonicalJson(a.state) === canonicalJson(b.state);
const titles = list => list.map(item => item.title ?? item.name);
const completion = (id, habitId, dateKey) => ({ id: `cycle_completion:${id}`, kind: 'cycle_completion', subjectId: habitId, data: { id, habitId, completionDate: `${dateKey}T12:00:00.000Z`, dateKey } });

test('the engine depends only on the record adapter, the merge rules and the format: no stores or browser storage', () => {
  assert.deepEqual(Object.keys(out.metafile.inputs).filter(path => /src[\\/]stores|localStorage|indexeddb/i.test(path)), []);
});

test('the first device sends everything; the second receives it whole, steps and links included', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  phone.edit(core => {
    // Format 2 (D.3 parts 2 and 3): one actions list, each step after its parent.
    core.actions.push({ kind: 'task', id: 't1', title: 'Limpar a casa', parentId: null }, { kind: 'task', id: 's1', title: 'Banheiro', parentId: 't1' }, { kind: 'task', id: 's2', title: 'Pia', parentId: 's1' });
    core.actions.push({ kind: 'habit', id: 'h1', title: 'Ler', completions: [], dailyEntries: [] });
    core.quests.push({ id: 'q1', title: 'Correio', tasks: ['t1'] });
    core.events.push(completion('c1', 'h1', '2026-12-02'));
  });
  const sent = await phone.sync();
  assert.ok(sent.pushed >= 6);
  await notebook.sync();
  assert.ok(same(phone, notebook), 'the notebook holds exactly what the phone has');
  assert.deepEqual(notebook.state.core.actions.map(item => [item.id, item.parentId ?? null]), [['t1', null], ['s1', 't1'], ['s2', 's1'], ['h1', null]], 'steps included');
  assert.deepEqual(await phone.sync(), { rounds: 1, pulled: 0, pushed: 0, merged: 0, dropped: 0 }, 'nothing left to send or receive');
});

test('offline on both devices, different records: both edits end up on both', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  await phone.sync(); await notebook.sync();
  phone.edit(core => core.drafts.push({ id: 'd-phone', title: 'Do celular' }));
  notebook.edit(core => core.drafts.push({ id: 'd-note', title: 'Do notebook' }));
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  assert.deepEqual(titles(phone.state.core.drafts).sort(), ['Do celular', 'Do notebook']);
});

test('the same record edited on both: each field keeps the side that changed it', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  phone.edit(core => core.actions.push({ kind: 'task', id: 't1', title: 'Pagar conta', description: '', elementId: 'fogo' }));
  await phone.sync(); await notebook.sync();
  phone.edit(core => { core.actions[0].title = 'Pagar a conta de luz'; });
  notebook.edit(core => { core.actions[0].description = 'vence dia 10'; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  assert.equal(phone.state.core.actions[0].title, 'Pagar a conta de luz');
  assert.equal(phone.state.core.actions[0].description, 'vence dia 10');
});

test('a deletion reaches the other device; deleted on one side and edited on the other, the edit stays', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  phone.edit(core => core.drafts.push({ id: 'd1', title: 'Apagar' }, { id: 'd2', title: 'Disputado' }));
  await phone.sync(); await notebook.sync();
  phone.edit(core => { core.drafts = core.drafts.filter(d => d.id !== 'd1' && d.id !== 'd2'); });
  notebook.edit(core => { core.drafts.find(d => d.id === 'd2').title = 'Editado no notebook'; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  assert.deepEqual(titles(phone.state.core.drafts), ['Editado no notebook']);
});

test('one ciclo, one day, one completion: completed on both devices offline, it counts once on both', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  phone.edit(core => core.actions.push({ kind: 'habit', id: 'h1', title: 'Meditar', completions: [], dailyEntries: [] }));
  await phone.sync(); await notebook.sync();
  phone.edit(core => core.events.push(completion('c-phone', 'h1', '2026-12-02')));
  notebook.edit(core => core.events.push(completion('c-note', 'h1', '2026-12-02'), completion('c-note-2', 'h1', '2026-12-03')));
  await phone.sync();
  const report = await notebook.sync();
  assert.equal(report.dropped, 1, 'the notebook lets its own completion of that day go');
  await phone.sync();
  assert.ok(same(phone, notebook));
  assert.deepEqual(phone.state.core.events.map(e => e.id).sort(), ['cycle_completion:c-note-2', 'cycle_completion:c-phone']);
});

test('areas secundária e terciária: the cycle and the shares of a completion reach the other device whole', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  const areas = { areaId: 'area-leitura', areaSecondaryId1: 'area-emocoes', subareaSecondaryId1: 'sub-x', areaTertiaryId1: 'area-saude', subareaTertiaryId1: null };
  const xpShares = [{ areaId: 'area-leitura', subareaId: null, elementId: 'ar', xp: 9 }, { areaId: 'area-emocoes', subareaId: 'sub-x', elementId: 'agua', xp: 3.75 }, { areaId: 'area-saude', subareaId: null, elementId: 'terra', xp: 2.25 }];
  phone.edit(core => core.actions.push({ kind: 'habit', id: 'h1', title: 'Ler', completions: [], dailyEntries: [] }));
  await phone.sync(); await notebook.sync();
  phone.edit(core => {
    Object.assign(core.actions[0], areas);
    const done = completion('c1', 'h1', '2026-12-08');
    Object.assign(done.data, { xpAwarded: 15, xpElementId: 'ar', xpShares });
    core.events.push(done);
  });
  // The other device renames the same cycle meanwhile: each field keeps the side that changed it.
  notebook.edit(core => { core.actions[0].title = 'Ler um capítulo'; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  const cycle = notebook.state.core.actions[0];
  assert.equal(cycle.title, 'Ler um capítulo');
  // An absent field and an empty (`null`) one are the same thing to the sync.
  assert.deepEqual(Object.fromEntries(Object.keys(areas).map(key => [key, cycle[key] ?? null])), areas);
  assert.deepEqual(notebook.state.core.events[0].data.xpShares, xpShares);
  // Removing the extra areas on one device removes them on the other.
  notebook.edit(core => Object.assign(core.actions[0], { areaSecondaryId1: null, areaTertiaryId1: null }));
  await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  assert.deepEqual([phone.state.core.actions[0].areaSecondaryId1 ?? null, phone.state.core.actions[0].areaTertiaryId1 ?? null], [null, null]);
});

test('a send cut before its answer is settled by the next sync, without duplicates or a stuck loop', async () => {
  const userId = await newAccount();
  let cut = true;
  const phone = device(userId, empty(), { after: name => { if (name === 'sync_push' && cut) { cut = false; const error = new Error('conexão caiu'); error.name = 'Cut'; throw error; } } });
  phone.edit(core => core.drafts.push({ id: 'd1', title: 'Enviado sem resposta' }));
  await assert.rejects(phone.sync(), /Sem conexão/);
  const settled = await phone.sync();
  assert.equal(settled.pushed, 0, 'the account already had it: nothing is sent twice');
  const notebook = device(userId); await notebook.sync();
  assert.ok(same(phone, notebook));
  assert.deepEqual(await phone.sync(), { rounds: 1, pulled: 0, pushed: 0, merged: 0, dropped: 0 });
});

test('an edit made while a sync is running is not lost', async () => {
  const userId = await newAccount(), notebook = device(userId);
  notebook.edit(core => core.drafts.push({ id: 'd-note', title: 'Do notebook' }));
  await notebook.sync();
  let typed = false, phone;
  phone = device(userId, empty(), { after: name => { if (name === 'sync_pull' && !typed) { typed = true; phone.edit(core => core.drafts.push({ id: 'd-typed', title: 'Digitado durante' })); } } });
  await phone.sync(); await notebook.sync();
  assert.deepEqual(titles(phone.state.core.drafts).sort(), ['Digitado durante', 'Do notebook']);
  assert.ok(same(phone, notebook));
});

test('more than one batch of changes goes in several sends', async () => {
  const userId = await newAccount(), phone = device(userId), notebook = device(userId);
  phone.edit(core => { for (let i = 0; i < 620; i++) core.drafts.push({ id: `d${i}`, title: `Rascunho ${i}` }); });
  const report = await phone.sync();
  assert.equal(report.pushed, 621, 'the 620 drafts and the character');
  await notebook.sync();
  assert.ok(same(phone, notebook));
});

test('merging one record: one side changed takes that side; both changed merges the fields; an edit beats a deletion', () => {
  const row = (data, position = 0) => ({ table: 'drafts', id: 'd', kind: null, parentId: null, position, data });
  const base = row({ title: 'A', notes: 'x' });
  assert.deepEqual(mergeRecord(base, base, row({ title: 'B', notes: 'x' })).data, { title: 'B', notes: 'x' });
  assert.deepEqual(mergeRecord(base, row({ title: 'A', notes: 'y' }), base).data, { title: 'A', notes: 'y' });
  assert.deepEqual(mergeRecord(base, row({ title: 'B', notes: 'x' }), row({ title: 'A', notes: 'y' })).data, { title: 'B', notes: 'y' });
  assert.equal(mergeRecord(base, base, null), null, 'deleted there, untouched here: deleted');
  assert.deepEqual(mergeRecord(base, row({ title: 'Editado', notes: 'x' }), null).data.title, 'Editado', 'edited here, deleted there: kept');
  assert.deepEqual(mergeRecord(base, null, row({ title: 'Editado', notes: 'x' })).data.title, 'Editado', 'deleted here, edited there: kept');
  assert.equal(mergeRecord(undefined, undefined, row({ title: 'Novo' })).data.title, 'Novo', 'new there: arrives here');
});

// Stage 6: spaced positions.
const pushedRows = hooks => { const sent = []; hooks.before = (name, args) => { if (name === 'sync_push') sent.push(...args.p_changes); }; return sent; };

test('a new item at the top of a list sends only that item; an item moved sends only itself', async () => {
  const userId = await newAccount();
  const start = empty();
  start.core.drafts = ['a', 'b', 'c', 'd'].map(id => ({ id, title: id }));
  const hooks = {}, phone = device(userId, start, hooks), notebook = device(userId);
  await phone.sync(); await notebook.sync();
  const sent = pushedRows(hooks);
  phone.edit(core => core.drafts.unshift({ id: 'new', title: 'new' }));
  await phone.sync();
  assert.deepEqual(sent.map(change => change.id), ['new']);
  sent.length = 0;
  phone.edit(core => { const [moved] = core.drafts.splice(4, 1); core.drafts.splice(1, 0, moved); });
  await phone.sync();
  assert.deepEqual(sent.map(change => change.id), ['d']);
  await notebook.sync();
  assert.deepEqual(titles(notebook.state.core.drafts), ['new', 'd', 'a', 'b', 'c']);
  assert.ok(same(phone, notebook));
});

test('items added on both devices in the same gap keep one order on both, and stop moving', async () => {
  const userId = await newAccount();
  const start = empty();
  start.core.drafts = [{ id: 'a', title: 'a' }, { id: 'z', title: 'z' }];
  const phone = device(userId, start), hooks = {}, notebook = device(userId, empty(), hooks);
  await phone.sync(); await notebook.sync();
  phone.edit(core => core.drafts.splice(1, 0, { id: 'p', title: 'p' }));
  notebook.edit(core => core.drafts.splice(1, 0, { id: 'n', title: 'n' }));
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  assert.deepEqual(titles(phone.state.core.drafts).filter(t => t === 'a' || t === 'z'), ['a', 'z']);
  const sent = pushedRows(hooks);
  await notebook.sync(); await phone.sync(); await notebook.sync();
  assert.equal(sent.length, 0, 'no ping-pong once both agree');
});

test('spaced positions: kept where the order allows, new ones in the gap, every list of a table in order', () => {
  const row = (id, kind = null, parentId = null) => ({ table: 'actions', id, kind, parentId, position: 0, data: {} });
  const rows = [row('t1', 'task'), row('s1', 'task', 't1'), row('s2', 'task', 't1'), row('t2', 'task'), row('h1', 'habit')];
  const first = placeRows(rows, () => undefined).map(r => r.position);
  assert.deepEqual(first, [1024, 2048, 3072, 4096, 5120]);
  const had = new Map(rows.map((r, i) => [r.id, first[i]]));
  // A step added between s1 and s2, and t2 moved before t1.
  const next = [row('t2', 'task'), row('t1', 'task'), row('s1', 'task', 't1'), row('s3', 'task', 't1'), row('s2', 'task', 't1'), row('h1', 'habit')];
  const placed = placeRows(next, r => had.get(r.id));
  const at = Object.fromEntries(placed.map(r => [r.id, r.position]));
  assert.equal(at.t1, 1024); assert.equal(at.s1, 2048); assert.equal(at.s2, 3072); assert.equal(at.h1, 5120);
  assert.ok(at.t2 < at.t1 && at.s1 < at.s3 && at.s3 < at.s2);
  for (let i = 1; i < placed.length; i++) assert.ok(placed[i - 1].position < placed[i].position, 'increasing within the table');
  // No room left between two neighbours: the table is numbered again, still in order.
  const tight = placeRows([row('x'), row('y'), row('w')], r => ({ x: 1, w: 2 })[r.id]).map(r => r.position);
  assert.ok(tight[0] < tight[1] && tight[1] < tight[2]);
});
