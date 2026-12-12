import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Oráculo (ADR-014), fase 2: minha anotação sobre cada carta, as leituras em que ela saiu, store, cópia e sincronização.
const out = await build({ stdin: { contents: ['lib/oraculo/leitura', 'lib/oraculo/notas', 'lib/sync/record-sync', 'lib/sync/sync-transport'].map(m => `export * from './src/${m}';`).join('\n')
  + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, aparicoes, canonicalJson, colocar, createRecordSync, createSyncTransport, embaralhar, escolher, fromRecords, lerNotas, LIMITES, memoryBase, notaDaCarta, toRecords } = mod.exports;

const AGORA = new Date('2026-12-11T15:00:00.000Z');
const abrir = (entrada = {}, registro = {}) => abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta', ...entrada }, { id: randomUUID(), dia: '2026-12-10', registradaEm: '2026-12-10T12:00:00.000Z', ...registro });

test('a anotação é uma por carta, com o id da carta; texto vazio apaga e o limite vale', () => {
  assert.deepEqual(notaDaCarta('maior-lua', '  o que não se vê  ', AGORA), { id: 'nota-maior-lua', carta: 'maior-lua', texto: 'o que não se vê', atualizadaEm: AGORA.toISOString() });
  assert.equal(notaDaCarta('maior-lua', '   ', AGORA), null);
  assert.throws(() => notaDaCarta('maior-lua', 'x'.repeat(LIMITES.anotacao + 1), AGORA), /4000/);
  assert.throws(() => notaDaCarta('carta-inventada', 'oi', AGORA), /desconhecida/);
});

test('o que vem da conta sem a forma de uma nota é descartado', () => {
  const boa = notaDaCarta('copas-03', 'festa', AGORA);
  assert.deepEqual(lerNotas([boa, { ...boa, id: 'outra-coisa' }, { ...boa, carta: 'nao-existe', id: 'nota-nao-existe' }, { ...boa, texto: 3 }, null, 'nota']), [boa]);
  assert.deepEqual(lerNotas(undefined), []);
});

test('as aparições vêm da leitura mais nova à mais antiga e ignoram carta ainda fechada', () => {
  const antiga = colocar(abrir({}, { dia: '2026-11-02' }), 'carta', 'maior-lua', true);
  const nova = colocar(abrir({ tiragem: 'tres-cartas' }, { dia: '2026-12-09' }), 'situacao', 'maior-lua');
  const fechada = escolher(embaralhar(abrir({ modo: 'virtual' }), false), 0);
  const vezes = aparicoes([antiga, fechada, nova], 'maior-lua');
  assert.deepEqual(vezes.map(v => [v.leitura.id, v.invertida]), [[nova.id, false], [antiga.id, true]]);
  assert.ok(vezes[0].posicao.length > 0);
  assert.deepEqual(aparicoes([fechada], fechada.mesa[0].carta), []);
});

test('a store troca a nota da carta, apaga com texto vazio e não dá pontos', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs });
  s().salvarNotaDaCarta('maior-lua', 'primeira', AGORA);
  s().salvarNotaDaCarta('maior-sol', 'clareza', AGORA);
  s().salvarNotaDaCarta('maior-lua', 'segunda', AGORA);
  assert.deepEqual(s().notasDoOraculo.map(n => [n.carta, n.texto]).sort(), [['maior-lua', 'segunda'], ['maior-sol', 'clareza']]);
  s().salvarNotaDaCarta('maior-sol', '', AGORA);
  assert.deepEqual(s().notasDoOraculo.map(n => n.carta), ['maior-lua']);
  s().apagarLeituras();
  assert.equal(s().notasDoOraculo.length, 1, 'apagar as leituras não apaga o que a pessoa escreveu sobre as cartas');
  assert.equal(canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs }), antes);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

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

test('a cópia de segurança leva uma linha `nota` por carta e volta igual; sem notas, fica como antes', async () => {
  assert.equal('notasDoOraculo' in (await copiaCom(() => {})).core, false);
  const com = await copiaCom(s => { s().salvarNotaDaCarta('maior-lua', 'o que não se vê', AGORA); s().guardarLeitura(colocar(abrir(), 'carta', 'maior-lua')); });
  const linhas = toRecords(com).filter(row => row.table === 'oracle_entries');
  assert.deepEqual(linhas.map(row => row.kind).sort(), ['leitura', 'nota']);
  assert.equal(linhas.find(row => row.kind === 'nota').id, 'nota-maior-lua');
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('a nota chega ao outro aparelho; escrita dos dois lados continua uma nota só; apagar vale nos dois', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.notasDoOraculo = [notaDaCarta('maior-lua', 'no celular', AGORA)]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.notasDoOraculo.map(n => n.texto), ['no celular']);
  notebook.edit(core => { core.notasDoOraculo = [notaDaCarta('maior-lua', 'no notebook', AGORA)]; });
  await notebook.sync(); await celular.sync();
  assert.deepEqual(celular.state.core.notasDoOraculo.map(n => n.texto), ['no notebook']);
  const linhas = await db.query(`select count(*)::int as n from progress_sync.oracle_entries where user_id = $1 and kind = 'nota' and deleted_at is null`, [userId]);
  assert.equal(linhas.rows[0].n, 1);
  celular.edit(core => { delete core.notasDoOraculo; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.notasDoOraculo?.length ?? 0, 0);
});
