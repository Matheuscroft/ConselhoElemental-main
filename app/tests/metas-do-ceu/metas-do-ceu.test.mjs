import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Metas da estação, do signo e da Lua (ADR-015), fase 1: as datas, os períodos, o fechamento e a sincronização.
// Datas conferidas no fuso em que o app é usado; cada arquivo de teste roda no seu próprio processo.
process.env.TZ = 'America/Recife';

const out = await build({ stdin: { contents: `
export * from './src/lib/metas-do-ceu/periodos'; export * from './src/lib/metas-do-ceu/metas'; export * from './src/lib/metas-do-ceu/textos';
export * from './src/lib/temporal/viradas-do-sol'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const {
  periodoEm, periodoSeguinte, signosDaEstacao, momentosDaLua, momentoEm, nomeDaEstacao, chaveDoDia, somarDias, diasEntre, paraFechar, anteriores,
  TEXTOS_DOS_SIGNOS, CONVITE_DA_ESTACAO, TEXTOS_DOS_MOMENTOS, LIMITE_DO_TEXTO, getSeason, signoDoDia, viradasDoAno,
  createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson,
} = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const loja = () => { const { core } = fixture(); return () => core.getState(); };
const em = (chave, hora = 12) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, hora); };
const pontos = s => [s().user.xp_fire, s().user.xp_earth, s().user.xp_water, s().user.xp_air, s().user.totalScore, s().user.prana_level];

test('verão e Capricórnio começam no mesmo dia, e o dia da entrada vale inteiro', () => {
  assert.equal(chaveDoDia(viradasDoAno(2026).at(-1).quando), '2026-12-21');
  for (const hora of [0, 23]) {
    assert.equal(signoDoDia(em('2026-12-21', hora)), 9);
    assert.equal(getSeason(em('2026-12-21', hora)).name, 'Verão');
    assert.equal(signoDoDia(em('2026-12-20', hora)), 8);
    assert.equal(getSeason(em('2026-12-20', hora)).name, 'Primavera');
  }
  const verao = periodoEm('season', '2026-12-21'), capricornio = periodoEm('sign', '2026-12-21');
  assert.deepEqual([verao.id, verao.inicio, verao.fim], ['season:2026-12', '2026-12-21', '2027-03-19']);
  assert.deepEqual([capricornio.id, capricornio.inicio, capricornio.fim], ['sign:2026-12', '2026-12-21', '2027-01-19']);
});

test('por doze anos, os períodos se encaixam sem buraco nem sobra, e cada estação tem três signos: cardinal, fixo e mutável', () => {
  for (const [tipo, minimo, maximo] of [['season', 88, 95], ['sign', 29, 32], ['moon', 29, 30]]) {
    let periodo = periodoEm(tipo, '2025-06-01');
    while (periodo.fim < '2037-01-01') {
      const seguinte = periodoSeguinte(periodo), dias = diasEntre(periodo.inicio, periodo.fim) + 1;
      assert.equal(seguinte.inicio, somarDias(periodo.fim, 1));
      assert.ok(dias >= minimo && dias <= maximo, `${periodo.id}: ${dias} dias`);
      assert.equal(periodoEm(tipo, periodo.inicio).id, periodo.id);
      assert.equal(periodoEm(tipo, periodo.fim).id, periodo.id);
      assert.notEqual(seguinte.id, periodo.id);
      if (tipo === 'season') {
        const signos = signosDaEstacao(periodo);
        assert.deepEqual(signos.map(signo => signo.signo % 3), [0, 1, 2]);
        assert.deepEqual([signos[0].inicio, signos[2].fim], [periodo.inicio, periodo.fim]);
        assert.equal(new Set(signos.map(signo => signo.signo % 4)).size, 3, 'três elementos diferentes');
      }
      periodo = seguinte;
    }
  }
});

test('o hemisfério muda o nome da estação, nunca as datas', () => {
  const { inicio } = periodoEm('season', '2026-12-25');
  assert.deepEqual([nomeDaEstacao(inicio, 'south'), nomeDaEstacao(inicio, 'north')], ['Verão', 'Inverno']);
  for (const nome of ['Verão', 'Outono', 'Inverno', 'Primavera']) assert.ok(CONVITE_DA_ESTACAO[nome]);
});

test('o ciclo da Lua vai de uma Nova à véspera da outra, com quatro momentos seguidos', () => {
  const ciclo = periodoEm('moon', '2026-12-10');
  assert.deepEqual([ciclo.id, ciclo.inicio, ciclo.fim], ['moon:2026-12-09', '2026-12-08', '2027-01-06'], 'o id é do dia em UTC; a janela, do dia local');
  const momentos = momentosDaLua(ciclo);
  assert.deepEqual(momentos.map(m => [m.id, m.inicio]), [['semear', '2026-12-08'], ['agir', '2026-12-17'], ['ver', '2026-12-23'], ['soltar', '2026-12-30']]);
  momentos.slice(1).forEach((momento, i) => assert.equal(momento.inicio, somarDias(momentos[i].fim, 1)));
  assert.equal(momentos[3].fim, ciclo.fim);
  assert.equal(momentoEm(momentos, '2026-12-16').id, 'semear');
  assert.equal(momentoEm(momentos, '2026-12-17').id, 'agir');
});

test('os textos cobrem os doze signos e os quatro momentos', () => {
  assert.equal(TEXTOS_DOS_SIGNOS.length, 12);
  assert.equal(new Set(TEXTOS_DOS_SIGNOS.map(texto => texto.verbo)).size, 12);
  for (const texto of TEXTOS_DOS_SIGNOS) {
    assert.ok(texto.convite && texto.pergunta.endsWith('?') && texto.exemplos.length === 2);
    for (const exemplo of texto.exemplos) assert.ok(exemplo.length <= LIMITE_DO_TEXTO);
  }
  assert.deepEqual(Object.keys(TEXTOS_DOS_MOMENTOS), ['semear', 'agir', 'ver', 'soltar']);
});

test('uma meta de cada por período: definir de novo troca o texto; nada disso mexe em XP, Prana, encargos ou ciclos', () => {
  const s = loja(), antes = pontos(s), hoje = em('2026-12-22');
  const meta = s().definirMeta('season', '  Voltar   a treinar ', 'south', hoje);
  assert.deepEqual([meta.texto, meta.inicio, meta.fim, meta.hemisferio], ['Voltar a treinar', '2026-12-21', '2027-03-19', 'south']);
  s().definirMeta('sign', 'Treinar 8 vezes', undefined, hoje);
  s().definirMeta('moon', 'Falar com calma', undefined, hoje);
  s().definirMeta('season', 'Treinar de verdade', 'south', em('2027-02-01'));
  assert.deepEqual(s().metasDoCeu.map(item => item.texto), ['Treinar de verdade', 'Treinar 8 vezes', 'Falar com calma']);
  assert.throws(() => s().definirMeta('sign', '   ', undefined, hoje), /Escreva/);
  assert.throws(() => s().definirMeta('sign', 'x'.repeat(LIMITE_DO_TEXTO + 1), undefined, hoje), /160/);
  for (const item of [...s().metasDoCeu]) s().fecharMeta(item.id, 'cumpri', '', hoje);
  assert.deepEqual(pontos(s), antes);
  assert.deepEqual([s().tasks.length, s().habits.length], [0, 0]);
});

test('fechar, levar adiante e reabrir', () => {
  const s = loja();
  s().definirMeta('sign', 'Planejar a viagem', undefined, em('2026-12-10'));
  const [sagitario] = s().metasDoCeu;
  s().fecharMeta(sagitario.id, 'adiante', 'Faltou tempo', em('2026-12-22'));
  assert.deepEqual(s().metasDoCeu[0].fechamento, { como: 'adiante', nota: 'Faltou tempo', em: em('2026-12-22').toISOString() });
  assert.deepEqual([s().metasDoCeu[1].id, s().metasDoCeu[1].texto, s().metasDoCeu[1].veioDe], ['sign:2026-12', 'Planejar a viagem', sagitario.id]);

  s().reabrirMeta(sagitario.id);
  assert.deepEqual(s().metasDoCeu.map(item => [item.id, item.fechamento]), [[sagitario.id, undefined]], 'a cópia intocada sai');
  s().fecharMeta(sagitario.id, 'adiante', undefined, em('2026-12-22'));
  s().definirMeta('sign', 'Só pesquisar preços', undefined, em('2026-12-22'));
  s().reabrirMeta(sagitario.id);
  assert.equal(s().metasDoCeu.length, 2, 'a que a pessoa mudou fica');
  s().fecharMeta(sagitario.id, 'adiante', undefined, em('2026-12-22'));
  assert.equal(s().metasDoCeu[1].texto, 'Só pesquisar preços', 'não passa por cima do que já existe');

  s().fecharMeta('sign:2026-12', 'cumpri', '', em('2026-12-23'));
  assert.equal('nota' in s().metasDoCeu[1].fechamento, false);
  assert.throws(() => s().definirMeta('sign', 'Outra', undefined, em('2026-12-23')), /Reabra/);
  s().removerMeta('sign:2026-12');
  assert.throws(() => s().fecharMeta('sign:2026-12', 'cumpri'), /não existe/);
});

test('levar adiante uma meta de muito tempo atrás cai no período de hoje', () => {
  const s = loja();
  s().definirMeta('sign', 'Antiga', undefined, em('2026-08-01'));
  s().fecharMeta('sign:2026-07', 'adiante', '', em('2026-12-10'));
  assert.equal(s().metasDoCeu[1].id, periodoEm('sign', '2026-12-10').id);
});

test('o convite para fechar vale só até o período seguinte acabar, e o signo vem antes da estação', () => {
  const s = loja();
  s().definirMeta('season', 'Primavera', 'south', em('2026-12-10'));
  s().definirMeta('sign', 'Sagitário', undefined, em('2026-12-10'));
  assert.deepEqual(paraFechar(s().metasDoCeu, '2026-12-20'), [], 'no último dia ainda está aberta');
  assert.deepEqual(paraFechar(s().metasDoCeu, '2026-12-21').map(item => item.texto), ['Sagitário', 'Primavera']);
  assert.deepEqual(paraFechar(s().metasDoCeu, '2027-01-19').map(item => item.texto), ['Sagitário', 'Primavera']);
  assert.deepEqual(paraFechar(s().metasDoCeu, '2027-01-20').map(item => item.texto), ['Primavera']);
  assert.equal(anteriores(s().metasDoCeu, ['sign', 'season'], '2027-06-01').length, 2, 'sem fechamento, continua guardada');
});

test('a linha de cada momento da Lua: escrever, mudar e apagar', () => {
  const s = loja();
  const { id } = s().definirMeta('moon', 'Dormir mais cedo', undefined, em('2026-12-10'));
  s().anotarMomento(id, 'agir', ' Sem celular  às 22h ');
  assert.deepEqual(s().metasDoCeu[0].momentos, { agir: 'Sem celular às 22h' });
  s().anotarMomento(id, 'agir', '');
  assert.equal('momentos' in s().metasDoCeu[0], false);
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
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

test('a cópia de segurança leva uma linha por meta em period_goals; sem meta, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('metasDoCeu' in sem.core, false);
  const com = await copiaCom(s => { s().definirMeta('season', 'A', 'south', em('2026-12-22')); s().definirMeta('moon', 'B', undefined, em('2026-12-22')); });
  assert.deepEqual(toRecords(com).filter(row => row.table === 'period_goals').map(row => [row.id, row.kind]), [['season:2026-12', 'season'], ['moon:2026-12-09', 'moon']]);
});

test('dois aparelhos que definem a mesma meta ficam com um registro só; as linhas da Lua se juntam; apagar chega ao outro; a tabela fica fechada', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const vazio = await copiaCom(() => {});
  const celular = aparelho(userId, vazio), notebook = aparelho(userId, vazio);
  await celular.sync(); await notebook.sync();
  const { metasDoCeu: [doCelular] } = (await copiaCom(s => { s().definirMeta('moon', 'Do celular', undefined, em('2026-12-10')); })).core;
  celular.edit(core => { core.metasDoCeu = [structuredClone(doCelular)]; });
  notebook.edit(core => { core.metasDoCeu = [{ ...structuredClone(doCelular), texto: 'Do notebook' }]; });
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.equal(celular.state.core.metasDoCeu.length, 1);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));

  celular.edit(core => { core.metasDoCeu[0].momentos = { agir: 'Um gesto' }; });
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.metasDoCeu[0].momentos.ver = 'Ficou claro'; });
  notebook.edit(core => { core.metasDoCeu[0].momentos.soltar = 'Deixo ir'; });
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.deepEqual(Object.keys(celular.state.core.metasDoCeu[0].momentos).sort(), ['agir', 'soltar', 'ver']);

  celular.edit(core => { delete core.metasDoCeu; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.metasDoCeu?.length ?? 0, 0);
  const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.period_goals', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.period_goals'::regclass`);
  assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true]);
});
