import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';
import { REFERENCIA } from './referencia.mjs';

// ADR-013, fase 3: comparação de mapas, store, cópia de segurança e sincronização das pessoas (dados fictícios).
const out = await build({
  stdin: {
    contents: ['lib/astrologia/aspectos', 'lib/astrologia/mapa', 'lib/astrologia/relacoes', 'lib/astrologia/zodiaco', 'lib/sync/record-sync', 'lib/sync/sync-transport']
      .map(m => `export * from './src/${m}';`).join('\n') + `export { toRecords, fromRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const {
  ASPECTOS, calcularMapa, canonicalJson, chegadas, compararMapas, createRecordSync, createSyncTransport, diferenca, fromRecords, lerPessoa, memoryBase,
  toleranciaDaRelacao, toRecords,
} = mod.exports;

const pessoaDe = (caso, extra = {}) => ({ id: randomUUID(), apelido: 'Fictícia', nascimento: caso.nascimento, hora: caso.hora, cidade: caso.cidade, ...extra });
const mapaDe = p => calcularMapa(p.nascimento, p);
const meu = mapaDe(pessoaDe(REFERENCIA[0]));
const outro = mapaDe(pessoaDe(REFERENCIA[2]));
const semHora = calcularMapa(REFERENCIA[2].nascimento, { semHora: true });
const longitude = (mapa, ponto) => ponto === 'ascendente' ? mapa.angulos.ascendente : ponto === 'meioDoCeu' ? mapa.angulos.meioDoCeu : [...mapa.astros, ...mapa.pontos].find(a => a.id === ponto).longitude;
const todas = c => [...c.afinidades, ...c.encontros, ...c.tensoes];

test('cada ligação confere com as posições, está no grupo certo e tem ao menos um lado pessoal', () => {
  const comparacao = compararMapas(meu, outro);
  assert.ok(todas(comparacao).length > 10);
  for (const l of todas(comparacao)) {
    const orbe = Math.abs(Math.abs(diferenca(longitude(meu, l.meu), longitude(outro, l.dele))) - ASPECTOS[l.tipo].angulo);
    assert.ok(Math.abs(orbe - l.orbe) < 1e-9 && orbe <= toleranciaDaRelacao(l.tipo, l.meu, l.dele));
    assert.ok([l.meu, l.dele].some(p => ['sol', 'lua', 'mercurio', 'venus', 'marte', 'ascendente'].includes(p)), `${l.meu}-${l.dele}`);
  }
  assert.ok(comparacao.afinidades.every(l => l.tipo === 'trigono' || l.tipo === 'sextil'));
  assert.ok(comparacao.encontros.every(l => l.tipo === 'conjuncao'));
  assert.ok(comparacao.tensoes.every(l => l.tipo === 'quadratura' || l.tipo === 'oposicao'));
  assert.deepEqual(Object.keys(comparacao), ['afinidades', 'encontros', 'tensoes']);
});

test('sem a hora de um lado, a Lua, o Ascendente e o Meio do Céu desse lado não entram', () => {
  const comparacao = compararMapas(meu, semHora);
  assert.ok(todas(comparacao).every(l => !['lua', 'ascendente', 'meioDoCeu'].includes(l.dele)));
  assert.ok(todas(compararMapas(meu, outro)).some(l => [l.meu, l.dele].some(p => p === 'quiron' || p === 'lilith')), 'Quíron e Lilith entram na comparação');
  assert.deepEqual(chegadas(meu, semHora), []);
  assert.deepEqual(chegadas(semHora, meu).map(c => c.astro), ['sol', 'venus', 'marte']);
  assert.deepEqual(chegadas(outro, meu).map(c => c.astro), ['sol', 'lua', 'venus', 'marte']);
});

test('uma pessoa só é lida com apelido e dados que desenham o mapa', () => {
  const boa = pessoaDe(REFERENCIA[1]);
  assert.equal(lerPessoa(boa).apelido, 'Fictícia');
  assert.ok(lerPessoa({ id: 'a', apelido: 'B', nascimento: '1990-01-01', semHora: true }));
  for (const ruim of [null, {}, { ...boa, apelido: '  ' }, { ...boa, nascimento: '1700-01-01' }, { ...boa, cidade: undefined }]) assert.equal(lerPessoa(ruim), null);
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

test('a store guarda, altera e apaga a pessoa sem tocar em pontos', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs });
  const uma = pessoaDe(REFERENCIA[1]);
  s().salvarPessoa(uma); s().salvarPessoa({ ...uma, apelido: 'Outro apelido' });
  assert.deepEqual(s().pessoasDoAstrolabio.map(p => p.apelido), ['Outro apelido']);
  s().apagarPessoa(uma.id);
  assert.deepEqual(s().pessoasDoAstrolabio, []);
  assert.equal(canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs }), antes);
});

test('a cópia de segurança leva uma linha por pessoa e volta igual; sem ninguém, fica como antes', async () => {
  assert.equal('pessoasDoAstrolabio' in (await copiaCom(() => {})).core, false);
  const com = await copiaCom(s => { s().salvarPessoa(pessoaDe(REFERENCIA[1])); });
  const linhas = toRecords(com).filter(row => row.table === 'astro_entries');
  assert.deepEqual(linhas.map(row => [row.kind, row.parentId, row.id]), [['pessoa', null, com.core.pessoasDoAstrolabio[0].id]]);
  assert.equal(canonicalJson(fromRecords(toRecords(com)).core), canonicalJson(com.core));
});

test('a pessoa chega ao outro aparelho; apagar vale nos dois; a tabela fica fechada', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inicio = await copiaCom(() => {});
  const celular = aparelho(userId, inicio), notebook = aparelho(userId, inicio);
  await celular.sync(); await notebook.sync();
  const pessoa = pessoaDe(REFERENCIA[3]);
  celular.edit(core => { core.pessoasDoAstrolabio = [pessoa]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.pessoasDoAstrolabio, JSON.parse(JSON.stringify([pessoa])));
  notebook.edit(core => { delete core.pessoasDoAstrolabio; });
  await notebook.sync(); await celular.sync();
  assert.equal(celular.state.core.pessoasDoAstrolabio?.length ?? 0, 0);
  const tabela = await db.query(`select has_table_privilege('authenticated', 'progress_sync.astro_entries', 'select') as ler, has_table_privilege('anon', 'progress_sync.astro_entries', 'select') as anonimo, relrowsecurity as rls from pg_class where oid = 'progress_sync.astro_entries'::regclass`);
  assert.deepEqual(tabela.rows[0], { ler: false, anonimo: false, rls: true });
});
