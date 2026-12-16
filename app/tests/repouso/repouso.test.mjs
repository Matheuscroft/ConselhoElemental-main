import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Repouso (ADR-010), fase 1: a meta por idade, a noite e o cochilo, o ciclo "Sono da noite" (+5 de Terra só ao bater a meta),
// a Harmonia, os marcos, a cópia e a sincronização.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const sync = await empacotar(`export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`);
const { createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = sync;
const sono = await empacotar(`export * from './src/lib/repouso/noites'; export * from './src/lib/santuario/painel'; export { collectLedger } from './src/lib/domain/ledger';`);

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const ha = dias => sono.diasAntes(new Date(), dias);
const dia = dias => sono.chaveDoDia(ha(dias));
/** 8 h de sono acordando no dia pedido; a de hoje acorda 00:01 para nunca cair no futuro. */
const noite = (dias, extra = {}) => ({ tipo: 'noite', dia: dia(dias), dormiu: dias === 0 ? '16:01' : '23:00', acordou: dias === 0 ? '00:01' : '07:00', ...extra });
const curta = dias => noite(dias, dias === 0 ? { dormiu: '19:01' } : { dormiu: '02:00' });
const ciclo = s => s().habits.find(habit => habit.sourceModule === 'modulo_sono');
const xp = s => [s().user.xp_earth, s().user.xp_fire, s().user.xp_water, s().user.xp_air];
/** O ciclo já estava nos Ciclos há um tempo. */
const comCiclo = (s, desde = 40) => { const habit = s().putRepousoInCycles(); s().updateHabit(habit.id, { startDate: ha(desde) }); return habit; };

test('a meta segue a idade, nunca abaixo da faixa, e a noite guarda a meta que valia', () => {
  const faixas = [8, 12, 13, 17, 18, 64, 65, null].map(idade => { const f = sono.faixaDaMeta(idade); return [f.minimo / 60, f.maximo / 60, f.padrao / 60]; });
  assert.deepEqual(faixas, [[9, 12, 10], [9, 12, 10], [8, 10, 9], [8, 10, 9], [7, 9, 7.5], [7, 9, 7.5], [7, 8, 7.5], [7, 9, 7.5]]);
  assert.equal(sono.idadeEm('2008-12-11', '2026-12-10'), 17);
  assert.equal(sono.idadeEm('2008-12-10', '2026-12-10'), 18);
  assert.equal(sono.metaEm({ metaMinutos: 300 }, null, '2026-12-10'), 420, 'não dá para pedir menos que 7 h');
  assert.equal(sono.metaEm({ metaMinutos: 420 }, '2012-01-01', '2026-12-10'), 480, 'aos 14, o mínimo é 8 h');
  assert.equal(sono.metaEm({ metaMinutos: 720 }, null, '2026-12-10'), 540);
  assert.equal(sono.metaEm({ nascimento: '2016-01-01' }, null, '2026-12-10'), 600, 'sem data no aparelho, vale a da conta');

  const { core } = fixture();
  const s = () => core.getState();
  s().setMetaDoSono(60);
  assert.equal(s().repousoSettings().metaMinutos, 420);
  const antiga = s().addSono(noite(2));
  s().setMetaDoSono(540);
  assert.equal(antiga.metaMinutos, 420);
  assert.equal(s().updateSono(antiga.id, noite(2, { dormiu: '23:30' })).metaMinutos, 420, 'corrigir não troca a meta da noite');
});

test('o registro confere as horas, atravessa a meia-noite, desconta o tempo para dormir e aceita só uma noite por dia', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const r = s().addSono(noite(1, { latenciaMinutos: 30, qualidade: 4, despertares: 2, nota: '  calor  ' }));
  assert.deepEqual([r.minutos, r.qualidade, r.despertares, r.nota, r.origem, r.idExterno, r.fases], [450, 4, 2, 'calor', 'manual', null, null]);
  assert.equal(new Date(r.inicio).getDate(), ha(2).getDate(), 'dormiu na véspera');
  assert.throws(() => s().addSono(noite(1)), /já tem uma noite/);
  assert.throws(() => s().addSono(noite(8)), /7 dias/);
  assert.throws(() => s().addSono(noite(-1)), /não chegou/);
  assert.throws(() => s().addSono(noite(3, { dormiu: '' })), /Informe/);
  assert.throws(() => s().addSono(noite(3, { dormiu: '08:00', acordou: '07:00' })), /Confira as horas/);
  assert.throws(() => s().addSono(noite(3, { latenciaMinutos: 480 })), /pegar no sono/);
  assert.throws(() => s().addSono(noite(3, { qualidade: 6 })), /qualidade/);
  const dormiuDeDia = s().addSono(noite(3, { dormiu: '08:00', acordou: '15:00' }));
  assert.deepEqual([dormiuDeDia.dia, dormiuDeDia.minutos], [dia(3), 420], 'a noite é o período principal, em qualquer horário');
});

test('sem o ciclo, bater a meta não dá ponto; com ele, +5 de Terra como um ciclo comum, só ao bater a meta', () => {
  const sem = fixture().core;
  sem.getState().addSono(noite(0));
  assert.deepEqual(xp(sem.getState), [0, 0, 0, 0]);
  assert.equal(ciclo(sem.getState), undefined);

  const { core } = fixture();
  const s = () => core.getState();
  const prana = s().user.pranaLevel;
  const habit = s().putRepousoInCycles();
  assert.deepEqual([habit.title, habit.areaId, habit.subareaId, habit.elementId, habit.baseValue, habit.plannedPoints, habit.plannedTimeMinutes, habit.recurrenceType],
    ['Sono da noite', 'area-sono', 'sub-sono-rotina', 'terra', 5, 5, 0, 'DAILY']);
  assert.equal(s().putRepousoInCycles().id, habit.id, 'um ciclo só');
  const registro = s().addSono(curta(0));
  assert.deepEqual([ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0], 'abaixo da meta não ganha nada');
  s().completeHabit(habit.id, 0);
  assert.equal(ciclo(s).completions.length, 0, 'nenhum caminho conclui sem a noite na meta');
  s().updateSono(registro.id, noite(0));
  assert.equal(ciclo(s).completions.length, 1);
  assert.deepEqual(xp(s).slice(0, 2), [5, 0.5], '+5 de Terra e a Faísca de Fogo');
  const outro = fixture().core;
  const comum = outro.getState().addHabit({ title: 'Comum', areaId: 'area-sono', elementId: 'terra', recurrenceType: 'DAILY', plannedPoints: 5, baseValue: 5, plannedTimeMinutes: 0 });
  outro.getState().completeHabit(comum.id, 0);
  assert.deepEqual(xp(s), xp(outro.getState));
  s().updateSono(registro.id, curta(0));
  assert.deepEqual([ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0], 'corrigir para baixo desfaz');
  s().updateSono(registro.id, noite(0));
  s().removeSono(registro.id);
  assert.deepEqual([ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0]);
  assert.equal(s().user.pranaLevel, prana);
});

test('o cochilo não soma para a meta', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().putRepousoInCycles();
  s().addSono({ tipo: 'cochilo', dia: dia(1), dormiu: '13:00', acordou: '16:00' });
  s().addSono(curta(1));
  assert.deepEqual(xp(s), [0, 0, 0, 0]);
  assert.equal(sono.noiteDoDia(s().sleepEntries, dia(1)).minutos, 300);
  assert.equal(sono.cochilosDoDia(s().sleepEntries, dia(1))[0].metaMinutos, null);
});

test('uma noite passada paga no dia dela se o ciclo já valia; colocar nos Ciclos conclui hoje; fora deles as novas não pagam', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().addSono(noite(0));
  s().addSono(noite(2));
  s().putRepousoInCycles();
  assert.equal(ciclo(s).completions.length, 1, 'hoje conclui; anteontem é de antes do ciclo');
  s().removeAllSono();
  assert.deepEqual([s().sleepEntries.length, ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0, 0]);
  s().updateHabit(ciclo(s).id, { startDate: ha(10) });
  s().addSono(noite(3));
  assert.equal(ciclo(s).completions.length, 1);
  s().takeRepousoOutOfCycles();
  s().addSono(noite(0));
  assert.equal(ciclo(s).completions.length, 1, 'tirado dos Ciclos, não pontua');
});

test('fora da Harmonia do dia, com marcos de semana (20) e mês (80) quando todas as noites batem', () => {
  const dias = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
  const nucleo = feitas => ({
    habits: [
      { id: 'sono', sourceModule: 'modulo_sono', completions: feitas.map(d => ({ id: `s${d}`, completionDate: `${d}T12:00:00.000Z`, score: 5 })) },
      { id: 'outro', completions: dias.map(d => ({ id: `o${d}`, completionDate: `${d}T12:00:00.000Z`, score: 5 })) },
    ],
    tasks: [],
    user: { dayCloses: dias.map(d => ({ id: d, due: [{ ref: 'habit:sono', element: 'terra' }, { ref: 'habit:outro', element: 'agua' }] })) },
  });
  const de = (feitas, source) => sono.collectLedger({ core: nucleo(feitas) }).filter(event => event.source === source);
  assert.equal(de([], 'harmony').length, 30 * 4, 'noite curta nunca impede o dia impecável');
  const marcos = de(dias, 'milestone').filter(event => event.subjectId === 'sono');
  assert.ok(marcos.some(event => event.xp === 20 && event.element === 'terra'));
  assert.equal(marcos.filter(event => event.xp === 80).length, 1);
  assert.equal(de(dias.slice(1), 'milestone').filter(event => event.subjectId === 'sono' && event.xp === 80).length, 0);
});

test('noites abaixo da meta em 7 e 30 dias, e a sugestão de profissional só depois de 14 noites ruins seguidas', () => {
  const registro = (dias, minutos, extra = {}) => ({ id: `n${dias}`, tipo: 'noite', dia: dia(dias), minutos, metaMinutos: 450, qualidade: null, ...extra });
  const lista = [registro(0, 390), registro(1, 480), registro(3, 420), registro(20, 300), { ...registro(2, 60), tipo: 'cochilo' }];
  const semana = sono.abaixoDaMeta(lista, new Date(), 7), mes = sono.abaixoDaMeta(lista, new Date(), 30);
  assert.deepEqual([semana.noites.map(n => n.faltou), semana.faltou, semana.registradas], [[60, 30], 90, 3]);
  assert.deepEqual([mes.noites.length, mes.faltou], [3, 240]);
  const ruins = Array.from({ length: 14 }, (_, i) => registro(i * 2, i % 2 ? 480 : 300, i % 2 ? { qualidade: 1 } : {}));
  const hoje = dia(0);
  assert.equal(sono.sugerirProfissional(ruins, hoje), true, 'dia sem registro não quebra a contagem');
  assert.equal(sono.sugerirProfissional(ruins.slice(1), hoje), false);
  assert.equal(sono.sugerirProfissional([...ruins, registro(1, 480)], hoje), false);
});

test('o cartão repouso entra no painel do Santuário nos quatro tamanhos, também para quem já tinha salvado o painel', () => {
  const info = sono.CARTOES.find(item => item.id === 'repouso');
  assert.deepEqual([...info.tamanhos], ['1x1', '2x1', '1x2', '2x2']);
  assert.ok(sono.painelPadrao().cartoes.some(item => item.id === 'repouso'));
  const antigo = sono.lerPainel({ cartoes: [{ id: 'botica', tamanho: '2x1', col: 0, linha: 0 }], conhecidos: ['botica', 'treino', 'hidratacao', 'leitura', 'mare', 'oficio'] });
  assert.ok(antigo.cartoes.some(item => item.id === 'repouso'));
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { states: { core: archive.stores.core.state, fitness: archive.stores.fitness.state } };
}

test('a cópia leva os registros e cada um vira uma linha em sleep_entries; sem registro, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('sleepEntries' in sem.states.core, false);
  const com = await copiaCom(s => { s().addSono(noite(1)); s().addSono({ tipo: 'cochilo', dia: dia(1), dormiu: '13:00', acordou: '13:30' }); });
  const linhas = toRecords(com.states).filter(row => row.table === 'sleep_entries');
  assert.deepEqual(linhas.map(row => row.data.minutos).sort((a, b) => a - b), [30, 480]);
  assert.ok(linhas.every(row => row.id === row.data.id && row.kind === null && row.parentId === null));
});

const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: async (name, args) => {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; }
    catch (error) { return { data: null, error: { message: error.message } }; }
  },
});
function aparelho(userId, start) {
  let state = structuredClone(start);
  const rec = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => rec.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('dois aparelhos: a noite vai, a correção volta, apagar chega; a tabela fica fechada para a conta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const { states } = await copiaCom(() => {});
  const celular = aparelho(userId, states), notebook = aparelho(userId, states);
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.sleepEntries = [{ id: 'n1', tipo: 'noite', dia: '2026-12-09', minutos: 450, metaMinutos: 450 }]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.sleepEntries.map(item => [item.id, item.minutos]), [['n1', 450]]);
  notebook.edit(core => { core.sleepEntries[0].minutos = 400; });
  await notebook.sync(); await celular.sync();
  assert.equal(celular.state.core.sleepEntries[0].minutos, 400);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  celular.edit(core => { delete core.sleepEntries; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.sleepEntries?.length ?? 0, 0);
  const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.sleep_entries', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.sleep_entries'::regclass`);
  assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true]);
});

test('o relógio da noite, a lua e o "vou dormir"', async () => {
  const { ponto, arco, lua, lerDeitada } = await import('../../src/lib/repouso/relogio.ts');
  assert.deepEqual(ponto(0, 10, 20), { x: 20, y: 10 });
  assert.deepEqual(ponto(6 * 60, 10, 20), { x: 30, y: 20 });
  assert.match(arco(23 * 60, 8 * 60, 10, 20), / 0 0 1 /);
  assert.match(arco(0, 13 * 60, 10, 20), / 0 1 1 /);
  assert.match(lua(.25, 10, 0), /A 5 10 0 0 0 /);
  assert.match(lua(.75, 10, 0), /A 5 10 0 0 1 /);
  const agora = new Date(2026, 11, 16, 7, 0);
  assert.equal(lerDeitada(new Date(2026, 11, 15, 23, 0).toISOString(), agora)?.getHours(), 23);
  assert.equal(lerDeitada(new Date(2026, 11, 14, 23, 0).toISOString(), agora), null);
  assert.equal(lerDeitada('lixo', agora), null);
  assert.equal(lerDeitada(null, agora), null);
});

test('o ritmo faz a média das horas pela volta do relógio', async () => {
  const { mediaDeHorario, relogioEm, ritmo } = await import('../../src/lib/repouso/relogio.ts');
  assert.equal(relogioEm(mediaDeHorario([23 * 60, 60])), '00:00');
  const noite = (dia, de, ate) => ({ minutos: 480, inicio: new Date(2026, 11, dia - 1, de).toISOString(), fim: new Date(2026, 11, dia, ate).toISOString() });
  assert.equal(ritmo([noite(10, 23, 7), noite(11, 23, 7)]), null);
  assert.deepEqual(ritmo([noite(10, 23, 7), noite(11, 23, 7), noite(12, 23, 7)]), { media: 480, dorme: '23:00', acorda: '07:00' });
});
