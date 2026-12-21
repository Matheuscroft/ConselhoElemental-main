import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Chakras (ADR-017), fase 1, ligado ao app: store, cópia de segurança, sincronização e a tabela fechada no banco de teste.
const out = await build({ stdin: { contents: ['chakras/frases', 'chakras/leitura', 'sync/record-sync', 'sync/sync-transport'].map(m => `export * from './src/lib/${m}';`).join('\n')
  + `export { toRecords, fromRecords, SYNC_TABLES } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { FRASES, SYNC_TABLES, canonicalJson, concluirLeitura, createRecordSync, createSyncTransport, fromRecords, lerLeiturasDosChakras, memoryBase, toRecords } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const leitura = (valor = 4, feitaEm = '2026-12-16T12:00:00.000Z') => concluirLeitura({ respostas: Object.fromEntries(FRASES.map(f => [f.id, valor])), nota: 'só minha' }, { id: randomUUID(), dia: feitaEm.slice(0, 10), feitaEm });

test('concluir, refazer, trocar o foco e apagar não mudam XP, Prana nem ciclos', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs, tasks: s().tasks });
  const primeira = leitura(), segunda = leitura(0, '2026-12-17T12:00:00.000Z');
  s().guardarLeituraDosChakras(primeira); s().guardarLeituraDosChakras(segunda);
  s().definirFocoDosChakras(primeira.id, 'coronario');
  assert.equal(s().leiturasDosChakras[0].foco, 'coronario');
  s().definirFocoDosChakras(primeira.id, null);
  assert.equal('foco' in s().leiturasDosChakras[0], false);
  s().apagarLeituraDosChakras(primeira.id);
  assert.deepEqual(s().leiturasDosChakras.map(l => l.id), [segunda.id]);
  s().apagarLeiturasDosChakras();
  assert.deepEqual(s().leiturasDosChakras, []);
  assert.equal(canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs, tasks: s().tasks }), antes);
});

test('apagar todas não leva o que não é leitura', () => {
  const { core } = fixture(), s = () => core.getState();
  core.setState({ leiturasDosChakras: [leitura(), { id: 'p1', tipo: 'pratica' }] });
  s().apagarLeiturasDosChakras();
  assert.deepEqual(s().leiturasDosChakras, [{ id: 'p1', tipo: 'pratica' }]);
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const archive = JSON.parse(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  return { core: archive.stores.core.state, fitness: archive.stores.fitness.state };
}
const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: async (name, args) => {
    const { sql, params } = rpcSql(name, args);
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; }
    catch (error) { return { data: null, error: { message: error.message } }; }
  },
});
function aparelho(userId, start) {
  let state = structuredClone(start);
  const rec = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => rec.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('a cópia de segurança leva uma linha por leitura e volta igual; sem leitura, fica como antes', async () => {
  assert.equal('leiturasDosChakras' in (await copiaCom(() => {})).core, false);
  const com = await copiaCom(s => s().guardarLeituraDosChakras(leitura()));
  const linhas = toRecords(com).filter(row => row.table === 'chakra_entries');
  assert.deepEqual(linhas.map(row => [row.kind, row.parentId, row.id]), [['leitura', null, com.core.leiturasDosChakras[0].id]]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('sincroniza entre aparelhos; o que não é leitura fica guardado; apagar vale nos dois; excluir a conta leva tudo', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const feita = leitura(), outra = { id: 'pratica-1', tipo: 'pratica' };
  celular.edit(core => { core.leiturasDosChakras = [feita, outra]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(lerLeiturasDosChakras(notebook.state.core.leiturasDosChakras), [JSON.parse(JSON.stringify(feita))]);
  assert.equal(notebook.state.core.leiturasDosChakras.length, 2);
  await notebook.sync(); await celular.sync();
  const linhas = () => db.query(`select kind, count(*)::int as n from progress_sync.chakra_entries where user_id = $1 and deleted_at is null group by kind order by kind`, [userId]);
  assert.deepEqual((await linhas()).rows, [{ kind: 'leitura', n: 1 }, { kind: 'pratica', n: 1 }]);
  notebook.edit(core => { core.leiturasDosChakras = core.leiturasDosChakras.filter(item => item.id !== feita.id); });
  await notebook.sync(); await celular.sync();
  assert.deepEqual(lerLeiturasDosChakras(celular.state.core.leiturasDosChakras), []);
  await db.query('delete from auth.users where id = $1', [userId]);
  assert.deepEqual((await linhas()).rows, []);
});

test('a tabela fica fechada, com RLS, entra na lista em vigor sem derrubar as outras', async () => {
  const tabela = await db.query(`select has_table_privilege('authenticated', 'progress_sync.chakra_entries', 'select') as ler, has_table_privilege('anon', 'progress_sync.chakra_entries', 'select') as anonimo, relrowsecurity as rls from pg_class where oid = 'progress_sync.chakra_entries'::regclass`);
  assert.deepEqual(tabela.rows[0], { ler: false, anonimo: false, rls: true });
  const lista = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.deepEqual([...lista].sort(), [...SYNC_TABLES].sort());
});

test('respostas, estados e notas ficam fora de notificação, Santuário e IA', () => {
  const usos = readdirSync('src', { recursive: true }).map(nome => nome.replaceAll('\\', '/')).filter(nome => /\.tsx?$/.test(nome) && /leiturasDosChakras|lib\/chakras/.test(readFileSync(`src/${nome}`, 'utf8')));
  assert.ok(usos.includes('pages/Chakras.tsx'));
  // O cartão do Santuário (fase 3) só recebe o texto pronto de `noSantuario`; os recados (ADR-023), só o dia da última prática.
  assert.deepEqual(usos.filter(nome => /santuario|sanctuary|reminder|push|assistant|forja|notific/i.test(nome)).sort(), ['components/santuario/CartaoChakras.tsx', 'components/santuario/Recados.tsx']);
  for (const arquivo of ['src/components/santuario/CartaoChakras.tsx', 'src/components/santuario/Recados.tsx']) {
    assert.doesNotMatch(readFileSync(arquivo, 'utf8'), /\.(estados|respostas|nota|foco)\b|lib\/chakras\/(leitura|chakras|frases|praticas)/, arquivo);
  }
  assert.match(readFileSync('src/components/santuario/Recados.tsx', 'utf8'), /diaDaUltimaPratica\(s\.leiturasDosChakras\)/);
  assert.doesNotMatch(readFileSync('src/lib/recados/fontes/chakras.ts', 'utf8'), /lib\/chakras/, 'a fonte dos recados não lê o módulo');
});
