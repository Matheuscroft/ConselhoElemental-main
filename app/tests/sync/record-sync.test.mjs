import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// ADR-005, stage 3: the engine, with simulated devices, against the same SQL as the server.
const out = await build({ stdin: { contents: `export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { createRecordSync, createSyncTransport, memoryBase, mergeRecord, canonicalJson } = mod.exports;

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
  core: { events: [], customAreas: [], tasks: [], habits: [], cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [], user: { name: 'Mago' }, onboarding: { done: true }, customSubareas: {} },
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
    core.tasks.push({ id: 't1', title: 'Limpar a casa', childItems: [{ id: 's1', title: 'Banheiro', childItems: [{ id: 's2', title: 'Pia' }] }] });
    core.habits.push({ id: 'h1', name: 'Ler', completions: [], dailyEntries: [] });
    core.quests.push({ id: 'q1', title: 'Correio', tasks: ['t1'] });
    core.events.push(completion('c1', 'h1', '2026-12-02'));
  });
  const sent = await phone.sync();
  assert.ok(sent.pushed >= 6);
  await notebook.sync();
  assert.ok(same(phone, notebook), 'the notebook holds exactly what the phone has');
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
  phone.edit(core => core.tasks.push({ id: 't1', title: 'Pagar conta', description: '', elementId: 'fogo' }));
  await phone.sync(); await notebook.sync();
  phone.edit(core => { core.tasks[0].title = 'Pagar a conta de luz'; });
  notebook.edit(core => { core.tasks[0].description = 'vence dia 10'; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.ok(same(phone, notebook));
  assert.equal(phone.state.core.tasks[0].title, 'Pagar a conta de luz');
  assert.equal(phone.state.core.tasks[0].description, 'vence dia 10');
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
  phone.edit(core => core.habits.push({ id: 'h1', name: 'Meditar', completions: [], dailyEntries: [] }));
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
