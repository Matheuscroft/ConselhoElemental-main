import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createAccountDatabase, userQuery } from './load-account-db.mjs';
import ts from 'typescript';

const migration = readFileSync('supabase/migrations/20261130180000_account_delete_self.sql', 'utf8').replace(/\r\n/g, '\n');
const PHRASE = 'EXCLUIR MINHA CONTA';
let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

/** A person with progress in the account: their character and a draft, as rows (ADR-005). */
async function person() {
  const id = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [id]);
  const changes = [{ table: 'profile', id: 'profile', baseRev: null, kind: null, parentId: null, position: 0, data: { user: {}, onboarding: {} } },
    { table: 'drafts', id: 'd1', baseRev: null, kind: null, parentId: null, position: 0, data: { id: 'd1', title: 'Ideia' } }];
  await userQuery(db, id, 'select public.sync_push($1,$2,$3::jsonb)', [id, randomUUID(), JSON.stringify(changes)]);
  return id;
}
async function rows(id) {
  const count = async (sql) => Number((await db.query(sql, [id])).rows[0].n);
  return {
    user: await count('select count(*) n from auth.users where id=$1'),
    rows: await count('select (select count(*) from progress_sync.profile where user_id=$1) + (select count(*) from progress_sync.drafts where user_id=$1) as n'),
    revisions: await count('select count(*) n from progress_sync.accounts where user_id=$1'),
  };
}
const call = (as, expected, phrase = PHRASE, role) => userQuery(db, as, 'select public.account_delete_self($1,$2) as value', [expected, phrase], role);

test('the signed-in person deletes their own login and everything stored for it, and nobody else\'s', async () => {
  const me = await person(), other = await person();
  const result = await call(me, me);
  assert.deepEqual(result.rows[0].value, { deleted: true });
  assert.deepEqual(await rows(me), { user: 0, rows: 0, revisions: 0 });
  assert.deepEqual(await rows(other), { user: 1, rows: 2, revisions: 1 });
});

test('another id, a missing confirmation or no session deletes nothing', async () => {
  const me = await person(), other = await person();
  await assert.rejects(call(me, other), /account_delete_identity_mismatch/);
  await assert.rejects(call(me, me, 'excluir'), /account_delete_not_confirmed/);
  await assert.rejects(call(me, me, null), /account_delete_not_confirmed/);
  await assert.rejects(userQuery(db, null, 'select public.account_delete_self($1,$2) as value', [me, PHRASE], 'anon'), /permission denied|account_delete_unauthenticated/);
  assert.deepEqual(await rows(me), { user: 1, rows: 2, revisions: 1 });
  assert.deepEqual(await rows(other), { user: 1, rows: 2, revisions: 1 });
});

test('only signed-in people may call it, and installing twice is refused', async () => {
  const grants = (await db.query("select grantee from information_schema.routine_privileges where routine_name='account_delete_self' order by 1")).rows.map(r => r.grantee);
  assert.ok(grants.includes('authenticated'));
  assert.ok(!grants.includes('anon') && !grants.includes('PUBLIC'));
  await assert.rejects(db.exec(migration), /account_delete_(already_installed|protocol_missing)/, 'installing again is refused');
});

// ── The button: two steps, a ticked box, the server first, then this device ──
const transpile = file => ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
function section(sync) {
  const slots = [], calls = []; let si = 0, tree;
  const react = { useState(initial) { const i = si++; if (!(i in slots)) slots[i] = initial; return [slots[i], next => { slots[i] = next; }]; } };
  const jsx = { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'window', transpile('src/components/backup/AccountDeleteSection.tsx'))(id => id === 'react' ? react : id === 'react/jsx-runtime' ? jsx : id === 'lucide-react' ? { Trash2: () => null } : id.endsWith('.css') ? {} : id.endsWith('/account-delete') ? { wipeThisDevice: async () => calls.push('default wipe') } : null, mod, mod.exports, {});
  const flat = n => !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(flat) : [n, ...flat(n.props?.children)];
  const text = n => Array.isArray(n) ? n.map(text).join('') : typeof n === 'object' ? text(n?.props?.children) : String(n ?? '');
  const render = () => { si = 0; tree = mod.exports.AccountDeleteSection({ sync, wipe: async () => { calls.push('wipe'); }, leave: () => calls.push('leave') }); };
  render();
  const nodes = () => flat(tree);
  return { calls, render, content: () => text(tree), button: label => nodes().find(n => n.type === 'button' && text(n.props.children).includes(label)), tick() { nodes().find(n => n.type === 'input').props.onChange({ target: { checked: true } }); render(); } };
}

test('deleting needs opening and a ticked box; the server goes first, then this device, then the app leaves', async () => {
  const order = [];
  const ui = section({ deleteAccount: async () => { order.push('server'); } });
  assert.doesNotMatch(ui.content(), /Excluir para sempre/);
  ui.button('Excluir minha conta').props.onClick(); ui.render();
  assert.match(ui.content(), /Não dá para desfazer/);
  assert.equal(ui.button('Excluir para sempre').props.disabled, true);
  ui.tick();
  assert.equal(ui.button('Excluir para sempre').props.disabled, false);
  ui.button('Excluir para sempre').props.onClick(); await new Promise(r => setImmediate(r));
  assert.deepEqual([...order, ...ui.calls], ['server', 'wipe', 'leave']);
});

test('a failed deletion keeps everything here, says so and stays on the screen', async () => {
  const ui = section({ deleteAccount: async () => { throw new Error('Sem conexão com a conta. Nada foi excluído; tente de novo com internet.'); } });
  ui.button('Excluir minha conta').props.onClick(); ui.render(); ui.tick();
  ui.button('Excluir para sempre').props.onClick(); await new Promise(r => setImmediate(r)); ui.render();
  assert.deepEqual(ui.calls, []);
  assert.match(ui.content(), /Nada foi excluído/);
  assert.equal(ui.button('Excluir para sempre').props.disabled, false);
});

test('the client sends the exact phrase the server requires and refuses an unconfirmed answer', async () => {
  const source = transpile('src/lib/backup/account-delete.ts');
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', source)(id => id.endsWith('/device-repair') ? { clearThisDevice() {}, deleteLocalDatabases: async () => {} } : null, mod, mod.exports);
  const { deleteAccountOnServer, ACCOUNT_DELETE_PHRASE } = mod.exports;
  assert.equal(ACCOUNT_DELETE_PHRASE, PHRASE);
  assert.match(migration, new RegExp(`'${PHRASE}'`));
  const seen = [];
  await deleteAccountOnServer({ rpc: async (name, args) => { seen.push([name, args]); return { data: { deleted: true }, error: null }; } }, 'u1');
  assert.deepEqual(seen, [['account_delete_self', { p_expected_user_id: 'u1', p_confirmation: PHRASE }]]);
  await assert.rejects(deleteAccountOnServer({ rpc: async () => ({ data: null, error: { message: 'x' } }) }, 'u1'), /Nada foi excluído/);
  await assert.rejects(deleteAccountOnServer({ rpc: async () => { throw new TypeError('offline'); } }, 'u1'), /Sem conexão/);
});

// Matheus, 01/12/2026: the account's other devices erase their copy too; the server keeps only a marker.
test('a deletion leaves only a marker (a hash of the id), which anyone can check for an id and nothing else', async () => {
  await db.exec('rollback'); // an earlier test leaves its refused installation's transaction open
  const me = await person(), other = await person();
  const was = (id, role = 'anon') => userQuery(db, null, 'select public.account_was_deleted($1) as value', [id], role).then(r => r.rows[0].value);
  assert.equal(await was(me), false);
  await call(me, me);
  assert.equal(await was(me), true, 'anyone (a signed-out device) can ask');
  assert.equal(await was(me, 'authenticated'), true);
  assert.equal(await was(other), false);
  assert.equal(await was(randomUUID()), false);
  const stored = (await db.query('select * from progress_private.deleted_accounts')).rows;
  assert.ok(stored.length >= 1);
  for (const row of stored) {
    assert.deepEqual(Object.keys(row).sort(), ['deleted_at', 'user_hash']);
    assert.match(row.user_hash, /^[a-f0-9]{64}$/);
    assert.notEqual(row.user_hash, me);
  }
  await assert.rejects(userQuery(db, me, 'select * from progress_private.deleted_accounts', [], 'anon'));
  await assert.rejects(userQuery(db, other, 'select * from progress_private.deleted_accounts', [], 'authenticated'));
});
