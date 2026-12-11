import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Oráculo (ADR-014), fase 1, ligado ao app: buscas, desenho da mesa, store, cópia de segurança e sincronização.
const out = await build({ stdin: { contents: ['lib/oraculo/leitura', 'lib/oraculo/diario', 'lib/oraculo/tiragens', 'components/oraculo/mesa-geometria', 'lib/sync/record-sync', 'lib/sync/sync-transport'].map(m => `export * from './src/${m}';`).join('\n')
  + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, anotar, buscarCartas, buscarLeituras, canonicalJson, colocar, concluir, createRecordSync, createSyncTransport, desenhoDaMesa, embaralhar, escolher, fromRecords, memoryBase, TIRAGENS, toRecords, virar } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const abrir = (entrada = {}, registro = {}) => abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta', ...entrada }, { id: randomUUID(), dia: '2026-12-10', registradaEm: '2026-12-10T12:00:00.000Z', ...registro });
const primeira = leitura => leitura.tiragem.posicoes[0].id;

test('a busca de cartas ignora acento e maiúscula e aceita o número em algarismo', () => {
  assert.equal(buscarCartas('').length, 78);
  assert.deepEqual(buscarCartas('3 de COPAS').map(c => c.id), ['copas-03']);
  assert.deepEqual(buscarCartas('tres de copas').map(c => c.id), ['copas-03']);
  assert.equal(buscarCartas('rainha').length, 4);
  assert.deepEqual(buscarCartas('dragão'), []);
});

test('o diário vem do dia mais novo ao mais antigo e procura na pergunta e nas cartas abertas, nunca nas fechadas', () => {
  const antiga = colocar(abrir({ pergunta: 'E a mudança de casa?' }, { dia: '2026-12-01' }), 'carta', 'maior-forca');
  const nova = embaralhar(abrir({ modo: 'virtual' }), false), fechada = escolher(nova, 0);
  const nome = fechada.mesa[0].carta;
  assert.deepEqual(buscarLeituras([antiga, fechada], '').map(l => l.id), [fechada.id, antiga.id]);
  assert.deepEqual(buscarLeituras([antiga, fechada], 'MUDANCA').map(l => l.id), [antiga.id]);
  assert.deepEqual(buscarLeituras([antiga, fechada], 'força').map(l => l.id), [antiga.id]);
  const termo = buscarCartas('').find(c => c.id === nome).nome, achou = leitura => buscarLeituras([leitura], termo).length;
  assert.deepEqual([achou(fechada), achou(virar(fechada, primeira(fechada)))], [0, 1]);
});

test('cada posição de cada tiragem tem lugar na mesa, dentro dela e sem cobrir outra; só a carta que atravessa cruza o centro', () => {
  const caixa = ({ x, y, deitada }) => deitada ? { x0: x + .5 - 6 / 7, x1: x + .5 + 6 / 7, y0: y + .5 - 3.5 / 12, y1: y + .5 + 3.5 / 12 } : { x0: x, x1: x + 1, y0: y, y1: y + 1 };
  for (const tiragem of TIRAGENS) for (const versao of tiragem.versoes) {
    const desenho = desenhoDaMesa(tiragem.id, versao.posicoes);
    const caixas = versao.posicoes.map(p => { const lugar = desenho.lugares[p.id]; assert.ok(lugar, `${tiragem.id}/${p.id}`); return { id: p.id, ...caixa(lugar) }; });
    for (const c of caixas) assert.ok(c.x0 >= 0 && c.y0 >= 0 && c.x1 <= desenho.colunas + .001 && c.y1 <= desenho.linhas + .001, `${tiragem.id}/${c.id} sai da mesa`);
    const cobertas = caixas.flatMap((a, i) => caixas.slice(i + 1).filter(b => a.x0 < b.x1 - .001 && b.x0 < a.x1 - .001 && a.y0 < b.y1 - .001 && b.y0 < a.y1 - .001).map(b => `${a.id}+${b.id}`));
    assert.deepEqual(cobertas, tiragem.id === 'cruz-celta' ? ['centro+cruzamento'] : [], tiragem.id);
  }
  assert.equal(desenhoDaMesa('do-futuro', [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }]).linhas, 2);
});

test('a store guarda, aplica o gesto na versão mais recente e apaga; nada disso dá pontos nem mexe nos ciclos', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs });
  const uma = abrir(), outra = abrir();
  s().guardarLeitura(uma); s().guardarLeitura(outra);
  // Guardar e, só depois, chegar a anotação que estava pendente na tela: as duas ficam.
  s().mudarLeitura(uma.id, atual => colocar(atual, 'carta', 'maior-forca'));
  s().mudarLeitura(uma.id, concluir);
  s().mudarLeitura(uma.id, atual => anotar(atual, 'calma'));
  assert.deepEqual([s().leiturasDoOraculo[0].estado, s().leiturasDoOraculo[0].anotacao], ['concluida', 'calma']);
  s().apagarLeitura(uma.id);
  s().mudarLeitura(uma.id, atual => anotar(atual, 'tarde demais'));
  assert.deepEqual(s().leiturasDoOraculo.map(l => l.id), [outra.id]);
  s().apagarLeituras();
  assert.deepEqual(s().leiturasDoOraculo, []);
  assert.equal(canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs }), antes);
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
  assert.equal('leiturasDoOraculo' in (await copiaCom(() => {})).core, false);
  const com = await copiaCom(s => { s().guardarLeitura(escolher(embaralhar(abrir({ modo: 'virtual', tiragem: 'cruz-celta', pergunta: 'O que preciso enxergar?' }), true), 5)); });
  const linhas = toRecords(com).filter(row => row.table === 'oracle_entries');
  assert.deepEqual(linhas.map(row => [row.kind, row.parentId, row.id]), [['leitura', null, com.core.leiturasDoOraculo[0].id]]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('a leitura começada num aparelho continua no outro com o mesmo monte; apagar vale nos dois; a tabela fica fechada', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const leitura = escolher(embaralhar(abrir({ modo: 'virtual', tiragem: 'tres-cartas' }), true), 10);
  celular.edit(core => { core.leiturasDoOraculo = [leitura]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.leiturasDoOraculo, JSON.parse(JSON.stringify([leitura])));
  notebook.edit(core => { core.leiturasDoOraculo[0] = virar(core.leiturasDoOraculo[0], 'situacao'); });
  celular.edit(core => { core.leiturasDoOraculo[0] = anotar(core.leiturasDoOraculo[0], 'calma'); });
  await notebook.sync(); await celular.sync(); await notebook.sync();
  assert.deepEqual([notebook.state.core.leiturasDoOraculo[0].mesa[0].virada, notebook.state.core.leiturasDoOraculo[0].anotacao], [true, 'calma']);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  celular.edit(core => { delete core.leiturasDoOraculo; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.leiturasDoOraculo?.length ?? 0, 0);
  const tabela = await db.query(`select has_table_privilege('authenticated', 'progress_sync.oracle_entries', 'select') as ler, has_table_privilege('anon', 'progress_sync.oracle_entries', 'select') as anonimo, relrowsecurity as rls from pg_class where oid = 'progress_sync.oracle_entries'::regclass`);
  assert.deepEqual(tabela.rows[0], { ler: false, anonimo: false, rls: true });
});
