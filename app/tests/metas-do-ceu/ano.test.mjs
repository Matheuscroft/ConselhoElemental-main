import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Metas do céu, fase 3 (ADR-015): o tema do ano civil, os selos, a retrospectiva e as leituras do Oráculo no ciclo.
process.env.TZ = 'America/Recife';

const out = await build({ stdin: { contents: `
export * from './src/lib/metas-do-ceu/periodos'; export * from './src/lib/metas-do-ceu/metas'; export * from './src/lib/metas-do-ceu/ano';
export * from './src/lib/metas-do-ceu/oraculo'; export { nomeDaEstacaoDaMeta } from './src/components/metas-do-ceu/formato'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
export { toRecords } from './src/lib/sync/records';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { nomeDaEstacaoDaMeta, nomeDaEstacao, periodoEm, periodoSeguinte, signosDaEstacao, paraFechar, anoDe, estacoesDoAno, retrospectiva, anosComMetas, temSelo, leiturasNaJanela,
  createRecordSync, createSyncTransport, memoryBase, toRecords } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const em = (chave, hora = 12) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, hora); };
const loja = () => { const { core } = fixture(); return () => core.getState(); };

test('o ano é o civil, com o id igual em todos os aparelhos', () => {
  const ano = periodoEm('year', '2026-12-31');
  assert.deepEqual([ano.id, ano.inicio, ano.fim], ['year:2026', '2026-01-01', '2026-12-31']);
  assert.equal(periodoSeguinte(ano).id, 'year:2027');
  assert.equal(periodoEm('year', '2027-01-01').id, 'year:2027');
});

test('cada meta entra no ano em que cai o meio da sua estação: o verão de dezembro já é do ano seguinte', () => {
  const verao = periodoEm('season', '2026-12-22'), capricornio = periodoEm('sign', '2026-12-22'), primavera = periodoEm('season', '2026-12-01');
  assert.equal(verao.inicio, '2026-12-21');
  assert.equal(anoDe({ tipo: 'season', ...verao }), 2027);
  assert.equal(anoDe({ tipo: 'sign', ...capricornio }), 2027);
  assert.equal(anoDe({ tipo: 'season', ...primavera }), 2026);
  assert.equal(anoDe({ tipo: 'sign', ...periodoEm('sign', '2026-12-10') }), 2026, 'Sagitário fecha 2026');
  // A Lua Nova de 9/12/2026 tem o meio do ciclo já no verão.
  assert.equal(anoDe({ tipo: 'moon', ...periodoEm('moon', '2026-12-10') }), 2027);
  assert.equal(anoDe({ tipo: 'year', ...periodoEm('year', '2026-06-01') }), 2026);
});

test('por dez anos, cada ano tem quatro estações seguidas e doze signos, sem buraco nem sobra', () => {
  let fimAnterior = null;
  for (let ano = 2027; ano <= 2036; ano += 1) {
    const estacoes = estacoesDoAno(ano);
    assert.equal(estacoes.length, 4);
    if (fimAnterior) assert.equal(periodoSeguinte({ tipo: 'season', fim: fimAnterior }).inicio, estacoes[0].inicio);
    for (const estacao of estacoes) assert.equal(anoDe({ tipo: 'season', ...estacao }), ano);
    const signos = estacoes.flatMap(estacao => signosDaEstacao(estacao));
    assert.equal(new Set(signos.map(signo => signo.signo)).size, 12);
    for (const signo of signos) assert.equal(anoDe({ tipo: 'sign', ...signo }), ano);
    fimAnterior = estacoes[3].fim;
  }
});

test('tema do ano: definir, fechar com "Levo adiante" para o ano seguinte e o convite de fechar depois da estação', () => {
  const s = loja();
  const pontos = () => [s().user.xp_fire, s().user.xp_earth, s().user.xp_water, s().user.xp_air, s().user.totalScore, s().user.prana_level];
  const antes = pontos();
  s().definirMeta('year', 'Um ano de base firme', undefined, em('2026-12-11'));
  s().definirMeta('season', 'Primavera', 'south', em('2026-12-11'));
  assert.deepEqual(s().metasDoCeu.map(meta => meta.id), ['year:2026', 'season:2026-09']);
  assert.deepEqual(paraFechar(s().metasDoCeu, '2027-01-02').map(meta => meta.tipo), ['season', 'year']);
  s().fecharMeta('year:2026', 'adiante', '', em('2027-01-02'));
  assert.deepEqual([s().metasDoCeu[2].id, s().metasDoCeu[2].texto, s().metasDoCeu[2].veioDe], ['year:2027', 'Um ano de base firme', 'year:2026']);
  assert.deepEqual(pontos(), antes);
});

test('selos e retrospectiva: o "Cumpri" dá o selo, reabrir tira; cada estação junta as etapas e as Luas; nada é guardado à parte', () => {
  const s = loja();
  s().definirMeta('season', 'Voltar a treinar', 'south', em('2026-12-22'));
  s().definirMeta('sign', 'Montar o plano', undefined, em('2026-12-22'));
  s().definirMeta('moon', 'Falar com calma', undefined, em('2026-12-22'));
  s().definirMeta('sign', 'Sagitário', undefined, em('2026-12-10'));
  s().definirMeta('year', 'Tema de 2027', undefined, em('2027-02-01'));
  s().fecharMeta('sign:2026-12', 'cumpri', '', em('2027-01-20'));
  s().fecharMeta('moon:2026-12-09', 'soltei', '', em('2027-01-08'));

  const r = retrospectiva(s().metasDoCeu, 2027);
  assert.equal(r.tema.texto, 'Tema de 2027');
  assert.equal(r.total, 4, 'Sagitário fica em 2026');
  assert.deepEqual(r.estacoes.map(estacao => estacao.periodo.inicio), ['2026-12-21', '2027-03-20', '2027-06-21', '2027-09-23']);
  const verao = r.estacoes[0];
  assert.equal(verao.meta.texto, 'Voltar a treinar');
  assert.deepEqual(verao.etapas.map(etapa => etapa.meta?.texto ?? null), ['Montar o plano', null, null]);
  assert.deepEqual(verao.luas.map(lua => lua.texto), ['Falar com calma']);
  assert.deepEqual(r.selos.map(meta => meta.id), ['sign:2026-12']);
  assert.deepEqual(anosComMetas(s().metasDoCeu, '2026-12-11'), [2027, 2026]);
  assert.deepEqual(anosComMetas([], '2026-12-11'), [2026], 'sem meta, só o ano de hoje');

  s().reabrirMeta('sign:2026-12');
  assert.equal(retrospectiva(s().metasDoCeu, 2027).selos.length, 0);
  assert.equal(temSelo({ fechamento: { como: 'adiante' } }), false);
  assert.equal('selos' in s(), false);
});

test('as leituras do Oráculo no ciclo: só as da janela, em ordem, e a carta do dia vira uma conta', () => {
  const leitura = (id, dia, extra = {}) => ({ id, dia, registradaEm: `${dia}T12:00:00.000Z`, estado: 'encerrada', tiragem: { nome: 'Três cartas' }, mesa: [], ...extra });
  const { tiragens, cartasDoDia } = leiturasNaJanela([
    leitura('b', '2026-12-20'), leitura('a', '2026-12-09'), leitura('fora', '2027-01-07'),
    leitura('d1', '2026-12-10', { cartaDoDia: true }), leitura('d2', '2026-12-11', { cartaDoDia: true }),
  ], '2026-12-09', '2027-01-06');
  assert.deepEqual([tiragens.map(item => item.id), cartasDoDia], [['a', 'b'], 2]);
});

test('o tema do ano vai e volta no sync, com o tipo novo aceito pelo banco', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const f = fixture(); f.core.getState().definirMeta('year', 'Um ano de base firme', undefined, em('2027-01-02'));
  const arquivo = JSON.parse(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  const inicio = { core: arquivo.stores.core.state, fitness: arquivo.stores.fitness.state };
  assert.deepEqual(toRecords(inicio).filter(row => row.table === 'period_goals').map(row => [row.id, row.kind]), [['year:2027', 'year']]);

  const cliente = { auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) }, rpc: async (name, args) => {
    const { sql, params } = rpcSql(name, args);
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; } catch (error) { return { data: null, error: { message: error.message } }; }
  } };
  const aparelho = start => {
    let state = structuredClone(start);
    const rec = createRecordSync({ transport: createSyncTransport(cliente, userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
    return { sync: () => rec.sync(), get state() { return state; } };
  };
  const vazio = structuredClone(inicio); delete vazio.core.metasDoCeu;
  const celular = aparelho(inicio), notebook = aparelho(vazio);
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.metasDoCeu?.map(meta => meta.id), ['year:2027']);
  const linha = await db.query(`select kind from progress_sync.period_goals where user_id = $1`, [userId]);
  assert.deepEqual(linha.rows.map(row => row.kind), ['year']);
  await assert.rejects(db.query(`insert into progress_sync.period_goals(user_id, id, kind, rev, data) values ($1, 'x', 'week', 1, '{}')`, [userId]), /period_goals_kind_check/);
});

test('viagem ao outro hemisfério: a meta guarda o nome de lá, nada é preenchido para o futuro e o "Levo adiante" volta para o nome de casa', () => {
  const s = loja();
  // Em dezembro, na Europa: a janela de 21/12 a 19/03 é o inverno de lá.
  s().definirMeta('season', 'Aprender a esquiar', 'north', em('2026-12-22'));
  assert.deepEqual([s().metasDoCeu[0].id, nomeDaEstacao(s().metasDoCeu[0].inicio, 'north')], ['season:2026-12', 'Inverno']);
  // De volta ao Brasil: o nome da meta fica, com o lugar; a mesma janela, para quem nunca viajou, é o verão.
  assert.equal(nomeDaEstacaoDaMeta(s().metasDoCeu[0].inicio, 'north', 'south'), 'Inverno, no hemisfério norte');
  assert.equal(nomeDaEstacaoDaMeta(s().metasDoCeu[0].inicio, 'north', 'north'), 'Inverno');
  assert.equal(nomeDaEstacaoDaMeta(s().metasDoCeu[0].inicio, undefined, 'south'), 'Verão');
  // Levar adiante já em casa: vai para a janela seguinte (março), com o nome de casa.
  s().fecharMeta('season:2026-12', 'adiante', '', em('2027-03-21'), 'south');
  const levada = s().metasDoCeu[1];
  assert.deepEqual([levada.id, levada.hemisferio, nomeDaEstacao(levada.inicio, levada.hemisferio)], ['season:2027-03', 'south', 'Outono']);
  // O inverno de casa (junho) é outra janela e começa vazio.
  assert.equal(s().metasDoCeu.some(meta => meta.id === 'season:2027-06'), false);
  assert.equal(s().metasDoCeu.length, 2);
  // Sem dizer o hemisfério de agora, fica o da meta (como antes).
  s().reabrirMeta('season:2026-12');
  s().fecharMeta('season:2026-12', 'adiante', '', em('2027-03-21'));
  assert.equal(s().metasDoCeu.find(meta => meta.id === 'season:2027-03').hemisferio, 'north');
});
