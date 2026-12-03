import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { fixture } from '../backup/load-progress.mjs';

// ADR-005, stage 2: the per-record tables and the two functions, on the same migrations as the server.
const out = await build({ stdin: { contents: `export * from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { toRecords, fromRecords, canonicalJson } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

async function account() {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const call = async (sql, args) => (await userQuery(db, userId, sql, args)).rows[0].value;
  return {
    userId,
    push: (changes, operation = randomUUID(), target = userId) => call('select public.sync_push($1,$2,$3::jsonb) as value', [target, operation, JSON.stringify(changes)]),
    pull: (since = 0, limit = 1000, target = userId) => call('select public.sync_pull($1,$2,$3) as value', [target, since, limit]),
  };
}
const change = (table, id, data, { baseRev = null, kind = null, parentId = null, position = 0 } = {}) => ({ table, id, baseRev, kind, parentId, position, data });
const asChange = row => change(row.table, row.id, row.data, { kind: row.kind, parentId: row.parentId, position: row.position });
const asRecord = row => ({ table: row.table, id: row.id, kind: row.kind, parentId: row.parentId, position: row.position, data: row.data });
const completion = (id, habitId, dateKey) => change('events', `cycle_completion:${id}`, { id, habitId, completionDate: `${dateKey}T12:00:00.000Z`, dateKey }, { kind: 'cycle_completion', parentId: habitId });

test('real progress goes up as rows and comes back as the same progress', async () => {
  const f = fixture(), s = () => f.core.getState();
  const task = s().addTask({ title: 'Limpar a casa', elementId: 'terra' });
  s().addTaskItem(task.id, { title: 'Banheiro' });
  const habit = s().addHabit({ title: 'Ler', elementId: 'ar', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(habit.id, 20);
  const quest = s().addQuest({ title: 'Correio' }); s().addTaskToQuest(quest.id, { title: 'Imprimir' });
  s().addDraft('Ideia', ''); f.fitness.getState().addBodyMeasurement({ weightKg: 80 });
  const archive = JSON.parse(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  const states = { core: archive.stores.core.state, fitness: archive.stores.fitness.state };

  const a = await account(), rows = toRecords(states);
  const result = await a.push(rows.map(asChange));
  assert.equal(result.applied.length, rows.length);
  assert.deepEqual([result.conflicts, result.rejected], [[], []]);
  assert.equal(result.rev, rows.length, 'one revision per written row');
  const pulled = await a.pull(0);
  assert.equal(pulled.rows.length, rows.length);
  assert.equal(pulled.next, rows.length);
  assert.equal(canonicalJson(fromRecords(pulled.rows.map(asRecord))), canonicalJson(states), 'the same progress, rebuilt from the server rows');
});

test('only the owner reads or writes; no direct access to the tables', async () => {
  const a = await account(), b = await account();
  await a.push([change('drafts', 'd1', { id: 'd1', title: 'Meu' })]);
  await assert.rejects(b.push([change('drafts', 'd2', { id: 'd2' })], randomUUID(), a.userId), /progress_auth_required/);
  await assert.rejects(b.pull(0, 1000, a.userId), /progress_auth_required/);
  assert.deepEqual((await b.pull(0)).rows, [], 'another account sees nothing');
  await assert.rejects(userQuery(db, null, 'select public.sync_pull($1,0,10)', [a.userId], 'anon'), /permission denied/);
  await assert.rejects(userQuery(db, a.userId, 'select * from progress_sync.drafts'), /permission denied/);
  await assert.rejects(userQuery(db, a.userId, 'delete from progress_sync.drafts'), /permission denied/);
});

test('repeating an operation returns the same result and writes nothing; reusing it for other changes is refused', async () => {
  const a = await account(), operation = randomUUID(), changes = [change('drafts', 'd1', { id: 'd1', title: 'Um' })];
  const first = await a.push(changes, operation);
  assert.deepEqual(await a.push(changes, operation), first);
  assert.equal((await a.pull(0)).rows.length, 1);
  await assert.rejects(a.push([change('drafts', 'd2', { id: 'd2' })], operation), /sync_operation_reused/);
});

test('a change made on an old version of a record comes back as a conflict with the current one; the rest of the batch is written', async () => {
  const a = await account();
  const created = await a.push([change('actions', 'h1', { id: 'h1', name: 'Ler' }, { kind: 'habit' })]);
  const rev = created.applied[0].rev;
  // Phone: edits from the version it has.
  const phone = await a.push([change('actions', 'h1', { id: 'h1', name: 'Ler 20 min' }, { kind: 'habit', baseRev: rev })]);
  assert.equal(phone.applied.length, 1);
  // Notebook: edited the same version, and also created a draft.
  const notebook = await a.push([
    change('actions', 'h1', { id: 'h1', name: 'Ler 30 min' }, { kind: 'habit', baseRev: rev }),
    change('drafts', 'd1', { id: 'd1', title: 'Novo' }),
  ]);
  assert.equal(notebook.conflicts.length, 1);
  assert.equal(notebook.conflicts[0].current.data.name, 'Ler 20 min', 'the conflict carries what is in the account now');
  assert.equal(notebook.conflicts[0].current.rev, phone.applied[0].rev);
  assert.deepEqual(notebook.applied.map(item => item.id), ['d1']);
  // After merging, the notebook sends again from the current version.
  const merged = await a.push([change('actions', 'h1', { id: 'h1', name: 'Ler 30 min' }, { kind: 'habit', baseRev: phone.applied[0].rev })]);
  assert.equal(merged.applied.length, 1);
  assert.equal((await a.pull(0)).rows.find(row => row.id === 'h1').data.name, 'Ler 30 min');
});

test('a deletion reaches other devices as a mark, and the same id can come back from that mark', async () => {
  const a = await account();
  const created = await a.push([change('workout_sessions', 'active', { id: 's1' }, { kind: 'active' })]);
  const deleted = await a.push([change('workout_sessions', 'active', null, { kind: 'active', baseRev: created.applied[0].rev })]);
  const mark = (await a.pull(created.rev)).rows[0];
  assert.equal(mark.id, 'active'); assert.ok(mark.deletedAt); assert.deepEqual(mark.data, {}, 'the content leaves with the deletion');
  assert.equal(mark.rev, deleted.applied[0].rev);
  const again = await a.push([change('workout_sessions', 'active', { id: 's2' }, { kind: 'active', baseRev: mark.rev })]);
  assert.equal(again.applied.length, 1);
  const back = (await a.pull(deleted.rev)).rows[0];
  assert.equal(back.deletedAt, null); assert.equal(back.data.id, 's2');
  const nothing = await a.push([change('drafts', 'never-existed', null)]);
  assert.deepEqual(nothing.applied, [{ table: 'drafts', id: 'never-existed', rev: null }], 'deleting what the account never had writes nothing');
  assert.equal(nothing.rev, again.rev);
});

test('one ciclo, one day, one completion: a second completion for the same day is refused, another day is not', async () => {
  const a = await account();
  const phone = await a.push([completion('c-phone', 'h1', '2026-12-02')]);
  assert.equal(phone.applied.length, 1);
  const notebook = await a.push([completion('c-note', 'h1', '2026-12-02'), completion('c-next', 'h1', '2026-12-03'), completion('c-other', 'h2', '2026-12-02')]);
  assert.deepEqual(notebook.rejected, [{ table: 'events', id: 'cycle_completion:c-note', reason: 'duplicate_completion' }]);
  assert.deepEqual(notebook.applied.map(item => item.id).sort(), ['cycle_completion:c-next', 'cycle_completion:c-other']);
  assert.equal(notebook.rev, phone.rev + 2, 'a refused row takes no revision');
  // Undoing the completion frees the day.
  await a.push([change('events', 'cycle_completion:c-phone', null, { kind: 'cycle_completion', parentId: 'h1', baseRev: phone.applied[0].rev })]);
  assert.equal((await a.push([completion('c-note', 'h1', '2026-12-02')])).applied.length, 1);
});

test('reading by cursor: only what came after, in order, in pages', async () => {
  const a = await account();
  await a.push(Array.from({ length: 5 }, (_, i) => change('drafts', `d${i}`, { id: `d${i}` }, { position: i })));
  const page = await a.pull(0, 2);
  assert.deepEqual(page.rows.map(row => row.id), ['d0', 'd1']);
  assert.equal(page.more, true); assert.equal(page.next, 2);
  const rest = await a.pull(page.next, 10);
  assert.deepEqual(rest.rows.map(row => row.id), ['d2', 'd3', 'd4']);
  assert.equal(rest.more, false);
  const none = await a.pull(rest.next, 10);
  assert.deepEqual([none.rows, none.next, none.more], [[], rest.next, false]);
});

test('a malformed batch writes nothing', async () => {
  const a = await account();
  await a.push([change('drafts', 'ok', { id: 'ok' })]);
  const bad = [
    [change('nope', 'x', {})],
    [change('actions', 'x', {}, { kind: 'quest' })],
    [change('profile', 'other', {})],
    [{ ...change('drafts', 'x', {}), position: 1.5 }],
    [{ ...change('drafts', 'x', {}), position: '1' }],
    [{ ...change('drafts', 'x', {}), baseRev: 0 }],
    [{ ...change('drafts', 'x', {}), data: [] }],
    [change('drafts', '', {})],
    [change('drafts', 'fine', { id: 'fine' }), change('goal_items', 'g|tasks|t', { itemId: 't' }, { kind: 'tasks' })],
    Array.from({ length: 501 }, (_, i) => change('drafts', `m${i}`, {})),
  ];
  for (const changes of bad) await assert.rejects(a.push(changes), /sync_invalid_request/, JSON.stringify(changes).slice(0, 120));
  assert.deepEqual((await a.pull(0)).rows.map(row => row.id), ['ok'], 'nothing from the refused batches');
});

test('deleting the account deletes its rows', async () => {
  const a = await account();
  await a.push([change('drafts', 'd1', { id: 'd1' }), change('profile', 'profile', { user: {}, onboarding: {} })]);
  await userQuery(db, a.userId, "select public.account_delete_self($1,'EXCLUIR MINHA CONTA')", [a.userId]);
  const left = await db.query('select (select count(*) from progress_sync.drafts where user_id=$1) + (select count(*) from progress_sync.profile where user_id=$1) + (select count(*) from progress_sync.accounts where user_id=$1) as n', [a.userId]);
  assert.equal(Number(left.rows[0].n), 0);
});

test('with writes closed on the server, nothing is written', async () => {
  const closed = await createAccountDatabase({ release: false });
  try {
    const userId = randomUUID();
    await closed.query('insert into auth.users(id) values($1)', [userId]);
    await assert.rejects(userQuery(closed, userId, 'select public.sync_push($1,$2,$3::jsonb)', [userId, randomUUID(), JSON.stringify([change('drafts', 'd', {})])]), /progress_release_closed/);
  } finally { await closed.close(); }
});

// Stage 6: the real-time notice. The test database has no Supabase Realtime, so a stand-in
// `realtime.send` records what the server would broadcast.
test('a send that wrote something notifies the account\'s own channel with the revision only; nothing else is notified; a broken notice never fails the send', async () => {
  const a = await account();
  assert.ok((await a.push([change('drafts', 'sem-aviso', { title: 'antes' })])).applied.length, 'without Realtime the send works as before');
  await db.exec(`create schema realtime; create table realtime.sent(payload jsonb, event text, topic text, private boolean);
    create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as $$ insert into realtime.sent values (payload, event, topic, private) $$;`);
  try {
    const written = await a.push([change('drafts', 'com-aviso', { title: 'Rascunho secreto' })]);
    const sent = (await db.query('select payload, event, topic, private from realtime.sent')).rows;
    assert.deepEqual(sent, [{ payload: { rev: written.rev }, event: 'changed', topic: `sync:${a.userId}`, private: true }]);
    assert.doesNotMatch(JSON.stringify(sent), /secreto/, 'no progress in the notice');
    // A conflict only (nothing written) notifies no one.
    await db.exec('delete from realtime.sent');
    const conflict = await a.push([change('drafts', 'com-aviso', { title: 'velho' }, { baseRev: 1 })]);
    assert.equal(conflict.applied.length, 0); assert.equal(conflict.conflicts.length, 1);
    assert.equal((await db.query('select count(*)::int n from realtime.sent')).rows[0].n, 0);
    // Realtime failing: the send still lands.
    await db.exec(`create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language plpgsql as $$ begin raise exception 'realtime down'; end $$;`);
    const still = await a.push([change('drafts', 'sem-realtime', { title: 'ainda vai' })]);
    assert.equal(still.applied.length, 1);
    assert.ok((await a.pull()).rows.some(row => row.id === 'sem-realtime'));
  } finally {
    await db.exec('drop schema realtime cascade');
  }
});

test('the notice function is not callable by the app directly', async () => {
  const a = await account();
  await assert.rejects(() => userQuery(db, a.userId, 'select progress_sync.notify_change(1)'), /permission denied/);
});
