import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Leitura (ADR-006), fase 1: a estante na loja, na cópia de segurança e na sincronização.
const out = await build({ stdin: { contents: `export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const livro = (extra = {}) => ({ titulo: '1984', paginas: 416, genero: 'ficcao', ...extra });

test('a loja confere o livro: lido começa no fim, ISBN não repete, corrigir o total puxa a página', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const lido = s().addBook(livro({ estado: 'lido', isbn: '9788535914849' }));
  assert.deepEqual([lido.paginaInicial, lido.paginaAtual], [416, 416]);
  assert.throws(() => s().addBook(livro({ isbn: '978-85-359-1484-9' })), /já está na estante/);
  assert.throws(() => s().addBook(livro({ titulo: ' ' })), /título/);
  const outro = s().addBook(livro({ titulo: 'Duna', paginaInicial: 300 }));
  assert.equal(s().updateBook(outro.id, { paginas: 200 }).paginaAtual, 200);
  assert.equal(s().updateBook(outro.id, { estado: 'lido' }).paginaAtual, 200, 'marcar como lido não mexe na página');
  s().removeBook(outro.id);
  assert.deepEqual(s().books.map(item => item.id), [lido.id]);
});

async function savedCopy(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { f, text, states: { core: archive.stores.core.state, fitness: archive.stores.fitness.state } };
}

test('a cópia de segurança leva os livros; sem livro, fica como antes', async () => {
  const sem = await savedCopy(() => {});
  assert.equal('books' in sem.states.core, false);
  assert.equal(toRecords(sem.states).some(row => row.table === 'books'), false);
  const com = await savedCopy(s => { s().addBook(livro()); });
  assert.equal(com.states.core.books.length, 1);
  assert.deepEqual(toRecords(com.states).filter(row => row.table === 'books').map(row => row.data.titulo), ['1984']);
});

const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: async (name, args) => {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; }
    catch (error) { return { data: null, error: { message: error.message } }; }
  },
});
function device(userId, start) {
  let state = structuredClone(start);
  const sync = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => sync.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('dois aparelhos: o livro vai, a edição de cada lado fica e a remoção chega', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const { states } = await savedCopy(() => {});
  const phone = device(userId, states), notebook = device(userId, states);
  await phone.sync(); await notebook.sync();
  phone.edit(core => { core.books = [{ id: 'l1', titulo: 'Duna', paginas: 600, estado: 'quero-ler' }]; });
  await phone.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.books.map(item => item.titulo), ['Duna']);
  phone.edit(core => { core.books[0].estado = 'lendo'; });
  notebook.edit(core => { core.books[0].paginas = 612; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.equal(canonicalJson(phone.state), canonicalJson(notebook.state));
  assert.deepEqual([phone.state.core.books[0].estado, phone.state.core.books[0].paginas], ['lendo', 612]);
  phone.edit(core => { delete core.books; });
  await phone.sync(); await notebook.sync();
  assert.equal(notebook.state.core.books?.length ?? 0, 0);
  assert.deepEqual(await notebook.sync(), { rounds: 1, pulled: 0, pushed: 0, merged: 0, dropped: 0 });
});
