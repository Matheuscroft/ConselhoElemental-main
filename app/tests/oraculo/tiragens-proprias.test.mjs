import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Oráculo (ADR-014), fase 2: o editor de tiragens. Regras, leitura com tiragem própria, store, cópia e sincronização.
const out = await build({ stdin: { contents: ['lib/oraculo/leitura', 'lib/oraculo/tiragens-proprias', 'lib/sync/record-sync', 'lib/sync/sync-transport'].map(m => `export * from './src/${m}';`).join('\n')
  + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2'; export { desenhoDaMesa } from './src/components/oraculo/mesa-geometria';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, canonicalJson, colocar, comoTiragem, createRecordSync, createSyncTransport, desenhoDaMesa, fromRecords, lerLeituras, lerTiragensProprias, LIMITES_DA_TIRAGEM, memoryBase, montarTiragem, toRecords } = mod.exports;

const AGORA = new Date('2026-12-14T15:00:00.000Z'), DEPOIS = new Date('2026-12-15T15:00:00.000Z');
const ID = 'propria-0b7f9e2c-1111-4c2d-9e2a-000000000001';
const rascunho = (extra = {}) => ({ nome: ' Fim de semana ', descricao: '', posicoes: [{ nome: 'Descanso', pergunta: 'O que me descansa de verdade?' }, { nome: 'Encontro', pergunta: '' }], ...extra });

test('montar confere nome, posições e limites; ids das posições ficam estáveis ao editar', () => {
  const t = montarTiragem(rascunho(), { id: ID, agora: AGORA });
  assert.deepEqual(t, { id: ID, nome: 'Fim de semana', posicoes: [{ id: 'p1', nome: 'Descanso', pergunta: 'O que me descansa de verdade?' }, { id: 'p2', nome: 'Encontro', pergunta: '' }], criadaEm: AGORA.toISOString(), atualizadaEm: AGORA.toISOString() });
  // Editar: troca a ordem, tira uma e põe outra. As que existiam guardam o id; a nova ganha um que não colide.
  const editada = montarTiragem({ nome: 'Fim de semana', posicoes: [t.posicoes[1], { nome: 'Casa', pergunta: 'O que pede cuidado em casa?' }] }, { id: ID, agora: DEPOIS, criadaEm: t.criadaEm });
  assert.deepEqual(editada.posicoes.map(p => p.id), ['p2', 'p1']);
  assert.equal(editada.criadaEm, AGORA.toISOString());
  assert.equal(editada.atualizadaEm, DEPOIS.toISOString());
  assert.throws(() => montarTiragem(rascunho({ nome: '  ' }), { id: ID, agora: AGORA }), /nome à tiragem/);
  assert.throws(() => montarTiragem(rascunho({ posicoes: [] }), { id: ID, agora: AGORA }), /pelo menos uma/);
  assert.throws(() => montarTiragem(rascunho({ posicoes: Array.from({ length: LIMITES_DA_TIRAGEM.posicoes + 1 }, (_, i) => ({ nome: `P${i}`, pergunta: '' })) }), { id: ID, agora: AGORA }), /13 posições/);
  assert.throws(() => montarTiragem(rascunho({ posicoes: [{ nome: ' ', pergunta: 'oi?' }] }), { id: ID, agora: AGORA }), /posição 1/);
  assert.throws(() => montarTiragem(rascunho(), { id: 'tres-cartas', agora: AGORA }), /inválido/, 'nunca toma o id de uma pronta');
});

test('a leitura com tiragem própria guarda a cópia: editar ou apagar a tiragem não muda o diário', () => {
  const t = montarTiragem(rascunho(), { id: ID, agora: AGORA });
  const leitura = colocar(abrirLeitura({ modo: 'fisica', tiragem: comoTiragem(t) }, { id: randomUUID(), dia: '2026-12-14', registradaEm: AGORA.toISOString() }), 'p1', 'maior-sol');
  assert.deepEqual(leitura.tiragem, { id: ID, versao: 'padrao', nome: 'Fim de semana', posicoes: t.posicoes });
  t.posicoes[0].nome = 'mudou depois';
  assert.equal(leitura.tiragem.posicoes[0].nome, 'Descanso');
  assert.equal(lerLeituras([leitura]).length, 1, 'a leitura vale sem a tiragem existir mais');
  assert.deepEqual(Object.keys(desenhoDaMesa(ID, leitura.tiragem.posicoes).lugares), ['p1', 'p2'], 'sem desenho próprio, vira fileira');
  assert.throws(() => abrirLeitura({ modo: 'fisica', tiragem: 'propria-que-nao-existe' }, { id: randomUUID(), dia: '2026-12-14', registradaEm: AGORA.toISOString() }), /desconhecida/);
});

test('o que vem da conta sem a forma de uma tiragem é descartado; a lista sai da mais antiga para a mais nova', () => {
  const a = montarTiragem(rascunho(), { id: ID, agora: DEPOIS }), b = montarTiragem(rascunho({ nome: 'Outra' }), { id: 'propria-2', agora: AGORA });
  const ruins = [{ ...a, id: 'tres-cartas' }, { ...a, nome: '' }, { ...a, posicoes: [] }, { ...a, posicoes: [{ id: 'p1', nome: 'x', pergunta: '' }, { id: 'p1', nome: 'y', pergunta: '' }] }, { ...a, posicoes: [{ id: 'P 1', nome: 'x', pergunta: '' }] }, null, 'tiragem'];
  assert.deepEqual(lerTiragensProprias([a, ...ruins, b]).map(t => t.id), ['propria-2', ID]);
  assert.deepEqual(lerTiragensProprias(undefined), []);
});

test('a store cria, troca pelo id e apaga, sem pontos; apagar não mexe nas leituras', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs });
  const t = montarTiragem(rascunho(), { id: ID, agora: AGORA });
  s().salvarTiragem(t);
  s().salvarTiragem(montarTiragem(rascunho({ nome: 'Renomeada' }), { id: ID, agora: DEPOIS, criadaEm: t.criadaEm }));
  assert.deepEqual(s().tiragensDoOraculo.map(item => item.nome), ['Renomeada']);
  s().guardarLeitura(abrirLeitura({ modo: 'fisica', tiragem: comoTiragem(t) }, { id: randomUUID(), dia: '2026-12-14', registradaEm: AGORA.toISOString() }));
  s().apagarTiragem(ID);
  assert.equal(s().tiragensDoOraculo.length, 0);
  assert.equal(s().leiturasDoOraculo[0].tiragem.nome, 'Fim de semana');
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

test('a cópia de segurança leva uma linha `tiragem` por tiragem e volta igual; sem tiragens, fica como antes', async () => {
  assert.equal('tiragensDoOraculo' in (await copiaCom(() => {})).core, false);
  const com = await copiaCom(s => { s().salvarTiragem(montarTiragem(rascunho(), { id: ID, agora: AGORA })); });
  const linhas = toRecords(com).filter(row => row.table === 'oracle_entries');
  assert.deepEqual(linhas.map(row => [row.kind, row.id]), [['tiragem', ID]]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('a tiragem chega ao outro aparelho, a edição também, e apagar vale nos dois', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const t = montarTiragem(rascunho(), { id: ID, agora: AGORA });
  celular.edit(core => { core.tiragensDoOraculo = [t]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.tiragensDoOraculo.map(item => item.nome), ['Fim de semana']);
  notebook.edit(core => { core.tiragensDoOraculo = [montarTiragem(rascunho({ nome: 'Sábado' }), { id: ID, agora: DEPOIS, criadaEm: t.criadaEm })]; });
  await notebook.sync(); await celular.sync();
  assert.deepEqual(celular.state.core.tiragensDoOraculo.map(item => item.nome), ['Sábado']);
  celular.edit(core => { delete core.tiragensDoOraculo; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.tiragensDoOraculo?.length ?? 0, 0);
});
