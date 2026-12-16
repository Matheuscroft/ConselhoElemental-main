import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Cofre (ADR-016), fase 1: a ligação com os Ciclos, os pontos, a cópia da conta e a sincronização entre aparelhos.
process.env.TZ = 'America/Recife';

const out = await build({ stdin: { contents: `
export * from './src/lib/cofre/saldo'; export * from './src/lib/cofre/datas';
export * from './src/lib/temporal/periodo'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { saldoEm, chaveDe, somarDias, fimDoMes, periodOf, periodHabitStatus, createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const hoje = chaveDe(new Date());
const proximoMes = somarDias(fimDoMes(hoje), 3); // dia 3 do mês que vem
const em = chave => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const loja = () => { const { core } = fixture(); return () => core.getState(); };
const saldo = s => saldoEm(s().cofreItens, s().cofreLancamentos, hoje);
const pontos = s => [s().user.xp_fire, s().user.xp_earth, s().user.xp_water, s().user.xp_air, s().user.totalScore, s().user.prana_level];
const conta = (s, dados = {}) => s().addItemDoCofre({ kind: 'bill', nome: 'Internet', valor: 9990, repeticao: 'mensal', primeira: hoje, ...dados });
const marcar = (s, habit, quando = new Date()) => s().completeHabit(habit.id, habit.plannedTimeMinutes, quando);
const noCiclo = (s, id) => s().habits.find(habit => habit.id === id);

test('a conta paga pelo ciclo debita do saldo, e desmarcar devolve', () => {
  const s = loja();
  s().acertarSaldo(100000);
  const item = conta(s), ciclo = s().colocarContaNosCiclos(item.id);
  assert.deepEqual([ciclo.title, ciclo.sourceModule, ciclo.plannedTimeMinutes, ciclo.baseValue, ciclo.subareaId], ['Pagar Internet', 'modulo_cofre', 0, 5, 'sub-financas-controle-gastos']);
  marcar(s, ciclo);
  assert.equal(saldo(s), 90010);
  const periodo = hoje.slice(0, 7);
  assert.equal(s().cofreLancamentos.find(l => l.itemId === item.id).id, `${item.id}:${periodo}`);
  s().pagarNoCofre(item.id, periodo, { valor: 10550, dia: hoje });
  assert.equal(saldo(s), 89450, 'editar o valor');
  assert.equal(noCiclo(s, ciclo.id).completions.length, 1, 'editar não conclui de novo');
  s().uncompleteHabit(ciclo.id, new Date());
  assert.equal(saldo(s), 100000);
  assert.equal(noCiclo(s, ciclo.id).completions.length, 0);
});

test('pagar no Cofre marca o ciclo, e desfazer desmarca; fora dos Ciclos não dá ponto', () => {
  const s = loja();
  const antes = pontos(s);
  const solta = conta(s, { nome: 'Luz' });
  s().pagarNoCofre(solta.id, hoje.slice(0, 7));
  assert.deepEqual(pontos(s), antes, 'valor e conta fora dos Ciclos não pontuam');
  const item = conta(s), ciclo = s().colocarContaNosCiclos(item.id);
  s().pagarNoCofre(item.id, hoje.slice(0, 7));
  assert.equal(noCiclo(s, ciclo.id).completions.length, 1);
  s().desfazerPagamento(item.id, hoje.slice(0, 7));
  assert.equal(noCiclo(s, ciclo.id).completions.length, 0);
  assert.deepEqual(pontos(s), antes);
});

test('os pontos são os de um ciclo comum, seja qual for o valor; nada mais no Cofre pontua', () => {
  const s = loja(), comum = loja();
  const habito = comum().addHabit({ title: 'x', areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', elementId: 'terra', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month' }, baseValue: 5, plannedPoints: 5, plannedTimeMinutes: 0 });
  const inicioComum = pontos(comum);
  marcar(comum, habito);
  const item = conta(s, { valor: 500000000 }), inicio = pontos(s);
  s().acertarSaldo(10); s().anotarNoCofre({ kind: 'in', valor: 1000, dia: hoje });
  s().addItemDoCofre({ kind: 'debt', nome: 'Loja', valor: 100, repeticao: 'mensal', primeira: hoje, tipo: 'parcelada', restantes: 1 });
  s().pagarNoCofre(s().cofreItens.at(-1).id, hoje.slice(0, 7));
  assert.deepEqual(pontos(s), inicio, 'anotar, acertar e quitar dívida não pontuam');
  marcar(s, s().colocarContaNosCiclos(item.id));
  const ganho = (antes, depois) => depois.map((v, i) => v - antes[i]);
  assert.deepEqual(ganho(inicio, pontos(s)), ganho(inicioComum, pontos(comum)));
  assert.equal(s().habits[0].completions[0].xpAwarded, 5);
});

test('conta paga antes do mês: vale para o vencimento certo, aparece feita lá e pontua uma vez só', () => {
  const s = loja();
  s().acertarSaldo(100000);
  const item = conta(s, { primeira: proximoMes }), ciclo = s().colocarContaNosCiclos(item.id);
  const periodo = proximoMes.slice(0, 7), inicio = pontos(s);
  s().pagarNoCofre(item.id, periodo, { dia: hoje });
  assert.equal(saldo(s), 90010, 'sai do saldo no dia em que foi paga');
  const depois = pontos(s);
  assert.ok(depois[4] > inicio[4]);
  const habit = noCiclo(s, ciclo.id);
  assert.equal(habit.completions[0].contaPeriodo, periodo);
  assert.equal(periodHabitStatus(habit, proximoMes).doneOn, hoje, 'no mês do vencimento, já está feita');
  assert.equal(periodHabitStatus(habit, hoje), null, 'e o mês de agora não a conta');
  assert.equal(marcar(s, habit, em(proximoMes)), 0, 'marcar de novo não paga outra vez');
  assert.deepEqual(pontos(s), depois);
  assert.equal(s().cofreLancamentos.filter(l => l.itemId === item.id).length, 1);
  s().desfazerPagamento(item.id, periodo);
  assert.equal(saldo(s), 100000);
  assert.deepEqual(pontos(s), inicio);
});

test('dois vencimentos pagos no mesmo dia são duas conclusões, e desfazer um deixa o outro', () => {
  const s = loja();
  const item = conta(s), ciclo = s().colocarContaNosCiclos(item.id);
  const este = hoje.slice(0, 7), outro = proximoMes.slice(0, 7);
  s().pagarNoCofre(item.id, este); s().pagarNoCofre(item.id, outro);
  assert.equal(noCiclo(s, ciclo.id).completions.length, 2);
  s().desfazerPagamento(item.id, outro);
  assert.deepEqual(noCiclo(s, ciclo.id).completions.map(c => c.contaPeriodo), [este]);
  assert.deepEqual(s().cofreLancamentos.map(l => l.periodo), [este]);
});

test('um ciclo comum continua contando pela data, com ou sem o Cofre', () => {
  const ciclo = { recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month' }, createdAt: '2026-01-01', completions: [{ dateKey: '2026-12-28' }] };
  assert.equal(periodHabitStatus(ciclo, '2026-12-28').doneOn, '2026-12-28');
  assert.equal(periodHabitStatus(ciclo, '2027-01-02').doneOn, null);
  assert.equal(periodOf('month', '2026-12-28').end, '2026-12-31');
});

test('ligar um ciclo que já existe, apagar a conta e apagar tudo não mexem nos pontos ganhos', () => {
  const s = loja();
  s().acertarSaldo(100000);
  const antigo = s().addHabit({ title: 'Pagar a internet', areaId: 'area-financas', elementId: 'terra', recurrenceType: 'PERIOD', recurrenceConfig: { per: 'month', windowFrom: 1, windowTo: 10 } });
  const item = conta(s);
  assert.throws(() => s().ligarContaAoCiclo(conta(s, { repeticao: 'anual', nome: 'PSN' }).id, antigo.id), /mesma repetição/);
  s().ligarContaAoCiclo(item.id, antigo.id);
  marcar(s, antigo);
  assert.equal(saldo(s), 90010);
  const ganho = pontos(s);
  s().removeItemDoCofre(item.id);
  assert.equal(saldo(s), 90010, 'o pagamento continua no histórico');
  assert.deepEqual(pontos(s), ganho);
  assert.ok(noCiclo(s, antigo.id).recurrenceConfig.until);
  s().apagarCofre();
  assert.deepEqual([s().cofreItens.length, s().cofreLancamentos.length], [0, 0]);
  assert.deepEqual(pontos(s), ganho);
});

test('apagar uma renda não tira o que ela já somou', () => {
  const s = loja();
  s().acertarSaldo(0);
  const ontem = somarDias(hoje, -1);
  s().addItemDoCofre({ kind: 'income', nome: 'Salário', valor: 500000, repeticao: 'mensal', primeira: hoje });
  const informado = s().cofreLancamentos[0];
  s().removeLancamento(informado.id);
  const antigo = { ...informado, dia: ontem };
  // Um saldo de ontem, para o salário de hoje somar.
  const { core } = fixture();
  core.setState({ cofreItens: s().cofreItens, cofreLancamentos: [antigo] });
  const t = () => core.getState();
  assert.equal(saldo(t), 500000);
  t().removeItemDoCofre(t().cofreItens[0].id);
  assert.equal(saldo(t), 500000);
});

test('a Revisão: ciclo semanal opcional, 10 minutos, base 5, dividido em 70% Terra e 30% Ar', () => {
  const s = loja();
  const ciclo = s().colocarRevisaoNosCiclos();
  assert.deepEqual([ciclo.recurrenceConfig.per, ciclo.plannedTimeMinutes, ciclo.baseValue], ['week', 10, 5]);
  marcar(s, ciclo);
  const [{ xpAwarded, xpShares }] = noCiclo(s, ciclo.id).completions;
  // O motor arredonda o total de um ciclo (5 de base, 10 minutos = 11,25, grava 11).
  assert.equal(xpAwarded, 11);
  assert.deepEqual(xpShares.map(p => [p.areaId, p.elementId, p.xp]), [['area-financas', 'terra', 7.7], ['area-planejamento', 'ar', 3.3]]);
  s().tirarRevisaoDosCiclos();
  assert.ok(noCiclo(s, ciclo.id).recurrenceConfig.until);
  assert.equal(s().colocarRevisaoNosCiclos().id, ciclo.id, 'volta o mesmo ciclo');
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

test('a cópia da conta leva uma linha por item e por lançamento; sem nada no Cofre, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('cofreItens' in sem.core, false);
  const com = await copiaCom(s => { s().acertarSaldo(5000); conta(s); });
  assert.deepEqual(toRecords(com).filter(row => row.table.startsWith('finance_')).map(row => [row.table, row.kind]), [['finance_items', 'bill'], ['finance_entries', 'balance']]);
});

test('dois aparelhos que marcam a mesma conta ficam com um pagamento e uma conclusão; ida e volta igual; a tabela fica fechada', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const base = await copiaCom(s => { s().acertarSaldo(100000); s().colocarContaNosCiclos(conta(s).id); });
  const celular = aparelho(userId, base), notebook = aparelho(userId, base);
  await celular.sync(); await notebook.sync();

  // Cada aparelho marca a mesma conta, sem ter visto o outro.
  const marcado = async () => {
    const f = fixture();
    f.core.setState({ habits: structuredClone(base.core.actions.filter(a => a.kind === 'habit').map(a => ({ ...a, childHabits: [] }))), cofreItens: structuredClone(base.core.cofreItens), cofreLancamentos: structuredClone(base.core.cofreLancamentos) });
    f.core.getState().completeHabit(f.core.getState().habits[0].id, 0, new Date());
    const archive = JSON.parse(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
    return archive.stores.core.state;
  };
  for (const [maquina, feito] of [[celular, await marcado()], [notebook, await marcado()]]) {
    maquina.edit(core => { core.cofreLancamentos = feito.cofreLancamentos; core.events = [...core.events, ...feito.events.filter(e => e.kind === 'cycle_completion')]; });
  }
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  assert.equal(celular.state.core.cofreLancamentos.filter(l => l.kind === 'out').length, 1);
  assert.equal(celular.state.core.events.filter(e => e.kind === 'cycle_completion').length, 1);

  // Desmarcar num aparelho e marcar de novo depois volta a valer (o id é o mesmo).
  const [pagamento] = celular.state.core.cofreLancamentos.filter(l => l.kind === 'out');
  celular.edit(core => { core.cofreLancamentos = core.cofreLancamentos.filter(l => l.id !== pagamento.id); });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.cofreLancamentos.some(l => l.id === pagamento.id), false);
  celular.edit(core => { core.cofreLancamentos = [...core.cofreLancamentos, pagamento]; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.cofreLancamentos.some(l => l.id === pagamento.id), true);

  for (const tabela of ['finance_items', 'finance_entries']) {
    const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.${tabela}', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.${tabela}'::regclass`);
    assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true]);
  }
});

test('fase 2: guardar e retirar, importar sem duplicar, e a meta sincroniza; nada disso pontua', async () => {
  const s = loja();
  s().acertarSaldo(100000);
  const antes = pontos(s);
  const meta = s().addItemDoCofre({ kind: 'goal', nome: 'Viagem', valor: 50000, repeticao: 'mensal', primeira: hoje });
  s().moverNaMeta(meta.id, 20000, 'guardar');
  assert.equal(saldo(s), 80000);
  assert.throws(() => s().moverNaMeta(meta.id, 20001, 'retirar'), /guardado/);
  s().moverNaMeta(meta.id, 5000, 'retirar');
  assert.equal(saldo(s), 85000);
  const linhas = [{ id: 'imp:a', dia: hoje, valor: -1000, descricao: 'Padaria' }];
  s().importarExtrato(linhas, { valor: 70000, dia: hoje });
  s().importarExtrato(linhas);
  assert.equal(s().cofreLancamentos.filter(l => l.id === 'imp:a').length, 1);
  assert.equal(saldo(s), 70000, 'o saldo do banco já inclui as linhas do extrato');
  assert.deepEqual(pontos(s), antes);

  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const base = await copiaCom(estado => { estado().addItemDoCofre({ kind: 'goal', nome: 'Reserva', valor: 1000, repeticao: 'mensal', primeira: hoje, reserva: true }); });
  const um = aparelho(userId, base), outro = aparelho(userId, await copiaCom(() => {}));
  await um.sync(); await outro.sync();
  assert.deepEqual(outro.state.core.cofreItens.map(item => [item.kind, item.reserva]), [['goal', true]]);
});
