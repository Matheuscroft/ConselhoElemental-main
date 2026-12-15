import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Oráculo (ADR-014), fase 4: o modo estudo, com revisão espaçada. Regras, store, cópia e sincronização.
const out = await build({ stdin: { contents: ['lib/oraculo/estudo', 'lib/sync/record-sync', 'lib/sync/sync-transport'].map(m => `export * from './src/${m}';`).join('\n')
  + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { canonicalJson, createRecordSync, createSyncTransport, fromRecords, toRecords, memoryBase, INTERVALOS_DO_ESTUDO, CARTAS_POR_RODADA, GRUPOS_DO_ESTUDO,
  cartasDoGrupo, lerEstudo, responder, rodadaDeEstudo, resumoDoEstudo } = mod.exports;

const HOJE = '2026-12-14', AGORA = new Date('2026-12-14T15:00:00.000Z');
const fixo = () => 7;

test('os grupos: todas, maiores e os quatro naipes, com 78, 22 e 14 cartas', () => {
  assert.deepEqual(GRUPOS_DO_ESTUDO.map(g => g.id), ['todas', 'maiores', 'paus', 'copas', 'espadas', 'ouros']);
  assert.deepEqual(GRUPOS_DO_ESTUDO.map(g => cartasDoGrupo(g.id).length), [78, 22, 14, 14, 14, 14]);
});

test('lembrou sobe uma caixa e espaça como no Idiomas; não lembrou volta ao começo e reaparece amanhã', () => {
  assert.deepEqual([...INTERVALOS_DO_ESTUDO], [1, 3, 7, 14, 30, 60]);
  let e = responder(undefined, 'maior-lua', true, HOJE, AGORA);
  assert.deepEqual(e, { id: 'estudo-maior-lua', carta: 'maior-lua', caixa: 1, proxima: '2026-12-15', acertos: 1, erros: 0, revisadaEm: AGORA.toISOString() });
  e = responder(e, 'maior-lua', true, '2026-12-15', AGORA);
  assert.equal(e.caixa, 2); assert.equal(e.proxima, '2026-12-18');
  for (let i = 0; i < 10; i++) e = responder(e, 'maior-lua', true, HOJE, AGORA);
  assert.equal(e.caixa, 6, 'a caixa para na sexta'); assert.equal(e.proxima, '2027-02-12', '60 dias');
  e = responder(e, 'maior-lua', false, HOJE, AGORA);
  assert.equal(e.caixa, 0); assert.equal(e.proxima, '2026-12-15'); assert.equal(e.erros, 1); assert.equal(e.acertos, 12);
  assert.throws(() => responder(undefined, 'maior-nada', true, HOJE, AGORA), /inválida/);
});

test('a rodada: primeiro as vencidas, das mais atrasadas, depois as novas, até dez; as futuras ficam de fora', () => {
  const atrasada = responder(undefined, 'maior-sol', false, '2026-12-01', AGORA);
  const hoje = responder(undefined, 'maior-mago', false, '2026-12-13', AGORA);
  const futura = responder(undefined, 'maior-louco', true, HOJE, AGORA);
  const rodada = rodadaDeEstudo([hoje, atrasada, futura], 'maiores', HOJE, fixo);
  assert.equal(rodada.length, CARTAS_POR_RODADA);
  assert.deepEqual(rodada.slice(0, 2).map(c => c.id), ['maior-sol', 'maior-mago']);
  assert.ok(!rodada.some(c => c.id === 'maior-louco'), 'a de amanhã não entra');
  assert.ok(rodada.slice(2).every(c => c.tipo === 'maior'));
  assert.equal(rodadaDeEstudo([], 'paus', HOJE, fixo, 50).length, 14);
});

test('o resumo do grupo: estudadas, firmes, para revisar, novas e o próximo dia', () => {
  const firme = { ...responder(undefined, 'paus-02', true, HOJE, AGORA), caixa: 4, proxima: '2026-12-28' };
  const amanha = responder(undefined, 'paus-03', false, HOJE, AGORA);
  assert.deepEqual(resumoDoEstudo([firme, amanha, responder(undefined, 'maior-lua', true, HOJE, AGORA)], 'paus', HOJE),
    { total: 14, estudadas: 2, firmes: 1, paraRevisar: 0, novas: 12, proxima: '2026-12-15' });
  assert.equal(resumoDoEstudo([amanha], 'paus', '2026-12-15').paraRevisar, 1);
  assert.equal(resumoDoEstudo([amanha], 'paus', '2026-12-15').proxima, null);
});

test('ler o que veio da conta: só registros válidos, um por carta, o mais recente', () => {
  const velho = responder(undefined, 'maior-lua', true, HOJE, new Date('2026-12-10T10:00:00Z'));
  const novo = responder(undefined, 'maior-lua', false, HOJE, new Date('2026-12-12T10:00:00Z'));
  const lidos = lerEstudo([novo, velho, { ...novo, id: 'outro' }, { ...novo, carta: 'x', id: 'estudo-x' }, { ...novo, caixa: 9 }, null, 'x']);
  assert.deepEqual(lidos, [novo]);
  assert.deepEqual(lerEstudo('nada'), []);
});

test('a store guarda um por carta, sem pontos e sem criar hábito', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs, ciclos: s().cycleSequences });
  s().guardarEstudo(responder(undefined, 'maior-lua', true, HOJE, AGORA));
  s().guardarEstudo(responder(s().estudoDoOraculo[0], 'maior-lua', true, HOJE, AGORA));
  s().guardarEstudo(responder(undefined, 'paus-02', false, HOJE, AGORA));
  assert.deepEqual(s().estudoDoOraculo.map(e => [e.carta, e.caixa]).sort(), [['maior-lua', 2], ['paus-02', 0]]);
  assert.equal(canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs, ciclos: s().cycleSequences }), antes);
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

test('a cópia de segurança leva uma linha `estudo` por carta e volta igual; sem estudo, fica como antes', async () => {
  assert.equal('estudoDoOraculo' in (await copiaCom(() => {})).core, false);
  const e = responder(undefined, 'maior-lua', true, HOJE, AGORA);
  const com = await copiaCom(s => { s().guardarEstudo(e); });
  assert.deepEqual(toRecords(com).filter(row => row.table === 'oracle_entries').map(row => [row.kind, row.id]), [['estudo', 'estudo-maior-lua']]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('o estudo chega ao outro aparelho e os dois lados somam (com a migração do tipo `estudo`)', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.estudoDoOraculo = [responder(undefined, 'maior-lua', true, HOJE, AGORA)]; });
  notebook.edit(core => { core.estudoDoOraculo = [responder(undefined, 'paus-02', false, HOJE, AGORA)]; });
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.deepEqual(celular.state.core.estudoDoOraculo.map(e => e.carta).sort(), ['maior-lua', 'paus-02']);
  assert.deepEqual(notebook.state.core.estudoDoOraculo.map(e => e.carta).sort(), ['maior-lua', 'paus-02']);
});
