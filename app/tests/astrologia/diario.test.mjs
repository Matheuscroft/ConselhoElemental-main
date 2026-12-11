import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// ADR-013, fase 4b: diário do céu (store, cópia de segurança, sincronização) e humor da Maré pelo signo da Lua (dados fictícios).
const out = await build({
  stdin: {
    contents: ['lib/astrologia/diario', 'lib/astrologia/zodiaco', 'lib/sync/record-sync', 'lib/sync/sync-transport']
      .map(m => `export * from './src/${m}';`).join('\n') + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { canonicalJson, createRecordSync, createSyncTransport, fromRecords, lerNota, mareECeu, memoryBase, notaDoDia, NOTA_MAXIMO, toRecords } = mod.exports;


const AGORA = new Date('2027-03-10T15:00:00Z');
/** Um registro de Maré fictício: um por dia, com o valor da régua. */
const mare = (dia, valor) => ({ id: `m-${dia}`, registradoEm: `${dia}T15:00:00.000Z`, dia, tipo: 'dia', valor, energia: null, emocoes: [], motivos: [] });
const dias = (de, quantos) => Array.from({ length: quantos }, (_, i) => new Date(Date.UTC(2027, 0, 1 + de + i, 12)).toISOString().slice(0, 10));

test('a nota é do dia, tem o dia por id, é aparada e vazia não existe', () => {
  const nota = notaDoDia('2027-03-10', '  Dia calmo.  ', AGORA);
  assert.deepEqual(nota, { id: '2027-03-10', dia: '2027-03-10', texto: 'Dia calmo.', atualizadoEm: AGORA.toISOString() });
  assert.equal(notaDoDia('2027-03-10', '   ', AGORA), null);
  assert.equal(lerNota({ dia: '10/03/2027', texto: 'x' }), null);
  assert.equal(lerNota(null), null);
  assert.equal(lerNota({ dia: '2027-03-10', texto: 'a'.repeat(NOTA_MAXIMO + 50) }).texto.length, NOTA_MAXIMO);
});

test('o humor pela Lua só aparece com dias suficientes, e cada grupo precisa de 3 dias', () => {
  assert.equal(mareECeu([]), null);
  assert.equal(mareECeu(dias(0, 5).map(d => mare(d, 1))), null, 'poucos dias');
  const muitos = dias(0, 120).map((d, i) => mare(d, (i % 7) - 3));
  const r = mareECeu(muitos);
  assert.ok(r && r.dias === 120);
  for (const g of [...r.porSigno, ...r.porElemento]) assert.ok(g.dias >= 3 && g.media >= -3 && g.media <= 3);
  assert.equal(r.porSigno.reduce((s, g) => s + g.dias, 0), 120, 'com 120 dias todos os signos passam do mínimo');
  assert.equal(r.porElemento.reduce((s, g) => s + g.dias, 0), 120);
  assert.deepEqual(r.porSigno.map(g => g.signo), [...r.porSigno.map(g => g.signo)].sort((a, b) => a - b));
});

test('a store guarda uma nota por dia, troca a do mesmo dia, apaga por texto vazio e não toca em pontos', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs });
  s().salvarNotaDoCeu('2027-03-09', 'Ontem', AGORA);
  s().salvarNotaDoCeu('2027-03-10', 'Hoje', AGORA);
  s().salvarNotaDoCeu('2027-03-10', 'Hoje, de novo', AGORA);
  assert.deepEqual(s().diarioDoCeu.map(n => [n.dia, n.texto]), [['2027-03-10', 'Hoje, de novo'], ['2027-03-09', 'Ontem']], 'a mais nova primeiro, sem repetir o dia');
  s().salvarNotaDoCeu('2027-03-10', '  ', AGORA);
  assert.deepEqual(s().diarioDoCeu.map(n => n.dia), ['2027-03-09']);
  s().apagarNotaDoCeu('2027-03-09');
  assert.deepEqual(s().diarioDoCeu, []);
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


test('a cópia de segurança leva uma linha por nota e volta igual; sem notas, fica como antes', async () => {
  assert.equal('diarioDoCeu' in (await copiaCom(() => {})).core, false);
  const com = await copiaCom(s => { s().salvarNotaDoCeu('2027-03-10', 'Hoje', AGORA); s().salvarNotaDoCeu('2027-03-09', 'Ontem', AGORA); });
  const linhas = toRecords(com).filter(row => row.table === 'astro_entries');
  assert.deepEqual(linhas.map(row => [row.kind, row.id]).sort(), [['diario', '2027-03-09'], ['diario', '2027-03-10']]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('a nota chega ao outro aparelho; apagar vale nos dois', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const nota = notaDoDia('2027-03-10', 'Escrita no celular', AGORA);
  celular.edit(core => { core.diarioDoCeu = [nota]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.diarioDoCeu, JSON.parse(JSON.stringify([nota])));
  notebook.edit(core => { delete core.diarioDoCeu; });
  await notebook.sync(); await celular.sync();
  assert.equal(celular.state.core.diarioDoCeu?.length ?? 0, 0);
});
