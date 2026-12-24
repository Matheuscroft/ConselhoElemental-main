import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Oráculo (ADR-014), fase 4: meus baralhos (Matheus, 14/12/2026: os físicos da pessoa, sem arte nova).
// No sync, o mesmo tipo `baralho` do cuidado, separado pelo prefixo do id: sem migração.
const out = await build({ stdin: { contents: ['lib/oraculo/meus-baralhos', 'lib/oraculo/leitura', 'lib/oraculo/cuidado', 'lib/sync/record-sync', 'lib/sync/sync-transport'].map(m => `export * from './src/${m}';`).join('\n')
  + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { canonicalJson, createRecordSync, createSyncTransport, fromRecords, toRecords, memoryBase,
  montarBaralho, lerBaralhos, baralhoUsado, nomeDoBaralho, filtrarPorBaralho, abrirLeitura, trocarBaralho, lerLeituras, registroDeCuidado, lerCuidados } = mod.exports;

const AGORA = new Date('2026-12-14T15:00:00.000Z');
const novo = (nome, id = `meu-baralho-${nome.trim().toLowerCase().replace(/\W+/g, '-')}`, anteriores = []) => montarBaralho({ nome }, { id, anteriores, agora: AGORA });
const leitura = (modo, extra = {}) => abrirLeitura({ modo, tiragem: 'uma-carta', ...extra }, { id: randomUUID(), dia: '2026-12-14', registradaEm: AGORA.toISOString() });

test('montar: nome obrigatório e sem repetir, espaços limpos, guardado e datas', () => {
  const rider = novo('  Rider   de bolso ');
  assert.deepEqual(rider, { id: 'meu-baralho-rider-de-bolso', nome: 'Rider de bolso', criadoEm: AGORA.toISOString(), atualizadoEm: AGORA.toISOString() });
  assert.throws(() => novo(' '), /nome/);
  assert.throws(() => novo('rider DE bolso', 'meu-baralho-outro', [rider]), /Já existe/);
  assert.throws(() => montarBaralho({ nome: 'x' }, { id: 'cuidado-1', anteriores: [], agora: AGORA }), /inválido/);
  const guardado = montarBaralho({ nome: 'Rider de bolso', guardado: true }, { id: rider.id, anteriores: [rider], agora: new Date('2026-12-20T00:00:00Z'), antes: rider });
  assert.equal(guardado.guardado, true); assert.equal(guardado.criadoEm, rider.criadoEm);
});

test('ler da conta: só válidos, um por id (o mais novo), em ordem de nome com os guardados por último', () => {
  const a = novo('Marselha'), b = novo('Antigo'), c = { ...novo('Zebra'), guardado: true };
  const b2 = { ...b, nome: 'Antigo renomeado', atualizadoEm: '2026-12-15T00:00:00.000Z' };
  assert.deepEqual(lerBaralhos([c, a, b, b2, { ...a, id: 'cuidado-x' }, { ...a, id: 'meu-baralho-y', nome: '' }, null]).map(x => x.nome), ['Antigo renomeado', 'Marselha', 'Zebra']);
});

test('a leitura física guarda o baralho com o nome; a virtual recusa; trocar e tirar', () => {
  const rider = novo('Rider de bolso');
  const l = leitura('fisica', { baralho: baralhoUsado(rider) });
  assert.deepEqual(l.baralho, { id: rider.id, nome: 'Rider de bolso' });
  assert.throws(() => leitura('virtual', { baralho: baralhoUsado(rider) }), /física/);
  assert.equal('baralho' in trocarBaralho(l), false);
  assert.equal(trocarBaralho(leitura('fisica'), baralhoUsado(rider)).baralho.id, rider.id);
  assert.throws(() => trocarBaralho(leitura('virtual'), baralhoUsado(rider)));
  assert.equal(lerLeituras([l, { ...l, id: 'x', baralho: { id: 'nao-e-baralho', nome: 'x' } }]).length, 1);
  assert.equal(nomeDoBaralho(l.baralho, [{ ...rider, nome: 'Rider novo' }]), 'Rider novo', 'renomeado aparece com o nome novo');
  assert.equal(nomeDoBaralho(l.baralho, []), 'Rider de bolso', 'apagado segue com o nome que tinha');
});

test('o filtro do diário: todos, o do app, sem nome e um baralho', () => {
  const rider = novo('Rider'), com = leitura('fisica', { baralho: baralhoUsado(rider) }), sem = leitura('fisica'), app = leitura('virtual');
  const todas = [com, sem, app];
  assert.equal(filtrarPorBaralho(todas, 'todos').length, 3);
  assert.deepEqual(filtrarPorBaralho(todas, 'app'), [app]);
  assert.deepEqual(filtrarPorBaralho(todas, 'sem-nome'), [sem]);
  assert.deepEqual(filtrarPorBaralho(todas, rider.id), [com]);
});

test('o cuidado diz de qual baralho, e o antigo sem baralho continua válido', () => {
  const rider = novo('Rider');
  const c = registroDeCuidado({ tipo: 'limpeza', dia: '2026-12-14', baralho: baralhoUsado(rider) }, { id: 'cuidado-1', hoje: '2026-12-14', agora: AGORA });
  const antigo = registroDeCuidado({ tipo: 'descanso', dia: '2026-12-13' }, { id: 'cuidado-2', hoje: '2026-12-14', agora: AGORA });
  assert.deepEqual(c.baralho, { id: rider.id, nome: 'Rider' });
  assert.equal(lerCuidados([c, antigo, { ...c, id: 'cuidado-3', baralho: 'x' }]).length, 2);
});

test('a store cria, troca e apaga, sem pontos e sem hábito; as leituras não mudam ao apagar', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs, ciclos: s().cycleSequences });
  const rider = novo('Rider');
  s().salvarBaralho(rider); s().salvarBaralho({ ...rider, nome: 'Rider 2' }); s().salvarBaralho(novo('Marselha'));
  assert.deepEqual(s().baralhosDoOraculo.map(b => b.nome).sort(), ['Marselha', 'Rider 2']);
  s().guardarLeitura(leitura('fisica', { baralho: baralhoUsado(rider) }));
  s().apagarBaralho(rider.id);
  assert.deepEqual(s().baralhosDoOraculo.map(b => b.nome), ['Marselha']);
  assert.equal(s().leiturasDoOraculo[0].baralho.nome, 'Rider');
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

test('cópia: baralho e cuidado vão como `baralho` e voltam cada um para a sua lista; sem baralhos, fica como antes', async () => {
  assert.equal('baralhosDoOraculo' in (await copiaCom(() => {})).core, false);
  const rider = novo('Rider');
  const com = await copiaCom(s => {
    s().salvarBaralho(rider);
    s().registrarCuidado(registroDeCuidado({ tipo: 'limpeza', dia: '2026-12-14', baralho: baralhoUsado(rider) }, { id: 'cuidado-1', hoje: '2026-12-14', agora: AGORA }));
  });
  assert.deepEqual(toRecords(com).filter(row => row.table === 'oracle_entries').map(row => [row.kind, row.id]).sort(), [['baralho', 'cuidado-1'], ['baralho', rider.id]]);
  const volta = fromRecords(toRecords(com)).core;
  assert.deepEqual(volta.baralhosDoOraculo.map(b => b.id), [rider.id]);
  assert.deepEqual(volta.cuidadosDoBaralho.map(c => c.id), ['cuidado-1']);
  assert.equal(canonicalJson(volta), canonicalJson(com.core));
});

test('os baralhos chegam ao outro aparelho, sem migração, e não se misturam com os cuidados', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const rider = novo('Rider');
  celular.edit(core => { core.baralhosDoOraculo = [rider]; });
  notebook.edit(core => { core.cuidadosDoBaralho = [registroDeCuidado({ tipo: 'descanso', dia: '2026-12-14' }, { id: 'cuidado-9', hoje: '2026-12-14', agora: AGORA })]; });
  await celular.sync(); await notebook.sync(); await celular.sync();
  for (const lado of [celular, notebook]) {
    assert.deepEqual(lado.state.core.baralhosDoOraculo.map(b => b.id), [rider.id]);
    assert.deepEqual(lado.state.core.cuidadosDoBaralho.map(c => c.id), ['cuidado-9']);
  }
});

test('outras artes: a consulta vai como `consulta`, chega ao outro aparelho e não se mistura com as leituras', async () => {
  assert.equal('consultasDoOraculo' in (await copiaCom(() => {})).core, false);
  const runa = { id: 'consulta-1', arte: 'runas', dia: '2026-12-14', registradaEm: AGORA.toISOString(), runas: [{ runa: 'fehu', invertida: true }], noApp: true };
  const com = await copiaCom(s => { s().guardarConsulta(runa); });
  assert.deepEqual(toRecords(com).filter(row => row.table === 'oracle_entries').map(row => [row.kind, row.id]), [['consulta', 'consulta-1']]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {}), celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.consultasDoOraculo = [runa]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.consultasDoOraculo, [runa]);
  assert.equal((notebook.state.core.leiturasDoOraculo ?? []).length, 0);
  notebook.edit(core => { core.consultasDoOraculo = []; });
  await notebook.sync(); await celular.sync();
  assert.equal((celular.state.core.consultasDoOraculo ?? []).length, 0, 'apagada em um, some no outro');
});
