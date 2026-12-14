import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Oráculo (ADR-014), fase 2: o cuidado do baralho. Regras, store, cópia e sincronização.
const out = await build({ stdin: { contents: ['lib/oraculo/cuidado', 'lib/sync/record-sync', 'lib/sync/sync-transport'].map(m => `export * from './src/${m}';`).join('\n')
  + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { canonicalJson, createRecordSync, createSyncTransport, fromRecords, lerCuidados, LIMITE_DA_NOTA_DO_CUIDADO, memoryBase, registroDeCuidado, TIPOS_DE_CUIDADO, toRecords, ultimoDeCada } = mod.exports;

const AGORA = new Date('2026-12-14T15:00:00.000Z'), HOJE = '2026-12-14';
const cuidado = (tipo, dia, extra = {}) => registroDeCuidado({ tipo, dia, ...extra }, { id: `cuidado-${randomUUID()}`, hoje: HOJE, agora: AGORA });

test('os três cuidados do ADR, com textos no tom do Oráculo', () => {
  assert.deepEqual(TIPOS_DE_CUIDADO.map(t => t.id), ['limpeza', 'consagracao', 'descanso']);
  const proibido = /\bvocê vai\b|vai acontecer|com certeza|\bsorte\b|\bazar\b|destino|doença|saúde|gravidez|dinheiro|riqueza|trai[çr]|mort[eo]|energia negativa|proteç/i;
  for (const t of TIPOS_DE_CUIDADO) assert.doesNotMatch(t.texto, proibido, t.id);
});

test('registrar confere tipo, dia até hoje e nota; nota vazia some', () => {
  const c = cuidado('limpeza', '2026-12-10', { nota: '  sal grosso  ' });
  assert.deepEqual({ ...c, id: 'x' }, { id: 'x', tipo: 'limpeza', dia: '2026-12-10', nota: 'sal grosso', registradoEm: AGORA.toISOString() });
  assert.equal('nota' in cuidado('descanso', HOJE, { nota: '   ' }), false);
  assert.throws(() => cuidado('banho', HOJE), /limpeza, consagração ou descanso/);
  assert.throws(() => cuidado('limpeza', '2026-12-15'), /até hoje/);
  assert.throws(() => cuidado('limpeza', '14/12/2026'), /até hoje/);
  assert.throws(() => cuidado('limpeza', HOJE, { nota: 'x'.repeat(LIMITE_DA_NOTA_DO_CUIDADO + 1) }), /500/);
  assert.throws(() => registroDeCuidado({ tipo: 'limpeza', dia: HOJE }, { id: 'nota-maior-lua', hoje: HOJE, agora: AGORA }), /inválido/);
});

test('a lista vem do mais novo ao mais antigo e o último de cada tipo aparece; o que não tem forma é descartado', () => {
  const velha = cuidado('limpeza', '2026-11-01'), nova = cuidado('limpeza', '2026-12-10'), consagrou = cuidado('consagracao', '2026-10-31');
  assert.deepEqual(lerCuidados([velha, consagrou, nova, { ...nova, id: 'outro' }, { ...nova, tipo: 'x' }, { ...nova, dia: 'ontem' }, null]).map(c => c.id), [nova.id, velha.id, consagrou.id]);
  const ultimos = ultimoDeCada([velha, consagrou, nova]);
  assert.equal(ultimos.limpeza.id, nova.id);
  assert.equal(ultimos.consagracao.id, consagrou.id);
  assert.equal(ultimos.descanso, undefined);
});

test('a store registra e apaga, sem pontos e sem criar hábito', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs, ciclos: s().cycleSequences });
  const c = cuidado('consagracao', HOJE);
  s().registrarCuidado(c);
  s().registrarCuidado(cuidado('descanso', HOJE));
  assert.equal(s().cuidadosDoBaralho.length, 2);
  s().apagarCuidado(c.id);
  assert.deepEqual(s().cuidadosDoBaralho.map(item => item.tipo), ['descanso']);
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

test('a cópia de segurança leva uma linha `baralho` por cuidado e volta igual; sem cuidados, fica como antes', async () => {
  assert.equal('cuidadosDoBaralho' in (await copiaCom(() => {})).core, false);
  const c = cuidado('limpeza', HOJE, { nota: 'lua cheia' });
  const com = await copiaCom(s => { s().registrarCuidado(c); });
  assert.deepEqual(toRecords(com).filter(row => row.table === 'oracle_entries').map(row => [row.kind, row.id]), [['baralho', c.id]]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('o cuidado chega ao outro aparelho, os dois lados somam, e apagar vale nos dois', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const limpeza = cuidado('limpeza', HOJE), descanso = cuidado('descanso', HOJE);
  celular.edit(core => { core.cuidadosDoBaralho = [limpeza]; });
  notebook.edit(core => { core.cuidadosDoBaralho = [descanso]; });
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.deepEqual(celular.state.core.cuidadosDoBaralho.map(c => c.tipo).sort(), ['descanso', 'limpeza']);
  assert.deepEqual(notebook.state.core.cuidadosDoBaralho.map(c => c.tipo).sort(), ['descanso', 'limpeza']);
  celular.edit(core => { core.cuidadosDoBaralho = core.cuidadosDoBaralho.filter(c => c.id !== limpeza.id); });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.cuidadosDoBaralho.map(c => c.tipo), ['descanso']);
});
