import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Maré (ADR-007), fase 1: o catálogo, os registros, o ciclo opcional (+5 uma vez por dia), a cópia e a sincronização.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const sync = await empacotar(`export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`);
const { createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = sync;
const mare = await empacotar(`export * from './src/lib/mare/registros'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas'; export * from './src/lib/santuario/painel';`);

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const agora = { tipo: 'agora', valor: 2, emocoes: ['calmo', 'grato'], motivos: ['familia'], nota: '  Almoço com a família  ' };
const ciclo = s => s().habits.find(habit => habit.sourceModule === 'modulo_mare');
const doDia = (s, date) => ciclo(s).completions.filter(item => new Date(item.completionDate ?? item.completedAt ?? 0).toDateString() === date.toDateString());

test('a subárea Humor e emoções existe uma vez, em Água › Emoções, e os motivos apontam para áreas que existem', () => {
  const area = mare.AREAS_WITH_SUBAREAS.find(item => item.id === 'area-emocoes');
  assert.deepEqual(area.subareas.filter(item => item.id === 'sub-emocoes-humor').map(item => [item.name, item.elementId]), [['Humor e emoções', 'agua']]);
  assert.equal(mare.SUBAREA_MARE, 'sub-emocoes-humor');
  const ids = new Set(mare.AREAS_WITH_SUBAREAS.map(item => item.id));
  for (const motivo of mare.MOTIVOS) assert.ok(motivo.areaId === null || ids.has(motivo.areaId), `${motivo.id} aponta para ${motivo.areaId}`);
  assert.deepEqual(mare.MOTIVOS.filter(item => item.areaId === null).map(item => item.id), ['clima', 'noticias']);
});

test('catálogo: 7 degraus de −3 a +3 sem vermelho; 17 + 5 + 16 emoções; ids únicos; a régua filtra pela região', () => {
  assert.deepEqual(mare.DEGRAUS.map(item => item.valor), [-3, -2, -1, 0, 1, 2, 3]);
  assert.deepEqual(mare.DEGRAUS.map(item => item.nome), ['Muito desagradável', 'Desagradável', 'Um pouco desagradável', 'Neutro', 'Um pouco agradável', 'Agradável', 'Muito agradável']);
  for (const degrau of mare.DEGRAUS) { const [r, g, b] = [1, 3, 5].map(i => parseInt(degrau.cor.slice(i, i + 2), 16)); assert.ok(!(r > 150 && r > g * 1.6 && r > b * 1.6), `${degrau.nome} sem vermelho`); }
  assert.deepEqual(['desagradavel', 'neutra', 'agradavel'].map(regiao => mare.EMOCOES.filter(item => item.regiao === regiao).length), [17, 5, 16]);
  assert.equal(new Set(mare.EMOCOES.map(item => item.id)).size, 38);
  assert.ok(mare.emocoesDaRegua(-2).every(item => item.regiao === 'desagradavel'));
  assert.ok(mare.emocoesDaRegua(0).every(item => item.regiao === 'neutra'));
  assert.equal(mare.emocoesDaRegua(3, true).length, 38);
  assert.equal(mare.emocoesDaRegua(3, true)[0].regiao, 'agradavel');
});

test('a loja confere o registro: faixa, ids do catálogo, limites, nota aparada; corrigir mantém o dia e o instante', () => {
  const { core } = fixture();
  const s = () => core.getState();
  assert.throws(() => s().addMare({ tipo: 'agora', valor: 4 }), /régua/);
  assert.throws(() => s().addMare({ tipo: 'agora', valor: 1.5 }), /régua/);
  assert.throws(() => s().addMare({ tipo: 'hoje', valor: 1 }), /agora/);
  assert.throws(() => s().addMare({ tipo: 'agora', valor: 0, emocoes: ['inventada'] }), /Emoção desconhecido/);
  assert.throws(() => s().addMare({ tipo: 'agora', valor: 0, motivos: ['inventado'] }), /Motivo desconhecido/);
  assert.throws(() => s().addMare({ tipo: 'agora', valor: 0, nota: 'x'.repeat(1001) }), /nota/);
  const registro = s().addMare(agora);
  assert.deepEqual([registro.valor, registro.energia, registro.nota, registro.emocoes, registro.motivos], [2, null, 'Almoço com a família', ['calmo', 'grato'], ['familia']]);
  const corrigido = s().updateMare(registro.id, { tipo: 'dia', valor: -1, emocoes: ['cansado', 'cansado'] });
  assert.deepEqual([corrigido.dia, corrigido.registradoEm, corrigido.valor, corrigido.emocoes, corrigido.nota], [registro.dia, registro.registradoEm, -1, ['cansado'], undefined]);
  assert.throws(() => s().updateMare('nenhum', agora), /não encontrado/);
  s().removeMare(registro.id);
  assert.equal(s().mares.length, 0);
});

test('um dia passado fica no meio-dia dele; o humor do dia e a semana saem dos registros', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  const passado = s().addMare({ tipo: 'dia', valor: -3 }, ontem);
  assert.equal(passado.dia, mare.chaveDoDia(ontem));
  assert.equal(new Date(passado.registradoEm).getHours(), 12);
  s().addMare({ tipo: 'agora', valor: 1 }); s().addMare({ tipo: 'agora', valor: 2 });
  const hoje = mare.chaveDoDia(new Date());
  assert.equal(mare.valorDoDia(s().mares, hoje), 2, '1,5 arredonda para o degrau');
  assert.equal(mare.valorDoDia(s().mares, '2000-01-01'), null);
  const semana = mare.semanaAte(s().mares, new Date());
  assert.deepEqual([semana.length, semana[6].dia, semana[6].registros, semana[5].valor, semana[0].registros], [7, hoje, 2, -3, 0]);
});

test('sem o ciclo nos Ciclos, registrar paga +5 do mesmo jeito, mas o ciclo fica fora da rotina e da Harmonia', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().addMare(agora);
  assert.equal(ciclo(s).completions.length, 1);
  assert.equal(s().user.xp_water, 5);
  assert.ok(ciclo(s).recurrenceConfig.until, 'a agenda termina ontem: não aparece hoje nem entra no que estava agendado');
  s().addMare({ tipo: 'dia', valor: 1 });
  assert.equal(s().user.xp_water, 5, 'o segundo registro do dia não paga de novo');
});

test('o ciclo Maré do dia: o primeiro registro conclui e paga +5 de Água uma vez; o segundo não paga; apagar o último desfaz; o Prana não muda', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const prana = s().user.pranaLevel;
  const habit = s().putMareInCycles();
  assert.deepEqual([habit.title, habit.areaId, habit.subareaId, habit.elementId, habit.baseValue, habit.plannedPoints, habit.plannedTimeMinutes, habit.recurrenceType],
    ['Maré do dia', 'area-emocoes', 'sub-emocoes-humor', 'agua', 5, 5, 0, 'DAILY']);
  assert.equal(s().putMareInCycles().id, habit.id, 'um ciclo só');
  assert.equal(ciclo(s).completions.length, 0);
  const primeiro = s().addMare(agora);
  assert.equal(ciclo(s).completions.length, 1);
  const pago = s().user.xp_water;
  assert.equal(pago, 5, '+5 de Água, sem a régua de tempo');
  // O que sobra além dos 5 de Água é o do ciclo comum (qualquer conclusão rende o mesmo); a Maré não cria regra nem valor novo.
  const outra = fixture().core;
  const comum = outra.getState().addHabit({ title: 'Comum', areaId: 'area-emocoes', elementId: 'agua', recurrenceType: 'DAILY', plannedPoints: 5, baseValue: 5, plannedTimeMinutes: 0 });
  outra.getState().completeHabit(comum.id, 0);
  const xp = c => [c.getState().user.xp_water, c.getState().user.xp_fire, c.getState().user.xp_earth, c.getState().user.xp_air];
  assert.deepEqual(xp(core), xp(outra));
  const segundo = s().addMare({ tipo: 'agora', valor: -3, emocoes: ['triste'] });
  assert.deepEqual([ciclo(s).completions.length, s().user.xp_water], [1, 5], 'o valor da régua e o segundo registro não mudam pontos');
  s().removeMare(primeiro.id);
  assert.deepEqual([ciclo(s).completions.length, s().user.xp_water], [1, 5], 'ainda há um registro no dia');
  s().removeMare(segundo.id);
  assert.deepEqual([ciclo(s).completions.length, s().user.xp_water, s().user.xp_fire], [0, 0, 0], 'apagar o último desfaz a conclusão');
  assert.equal(s().user.pranaLevel, prana);
});

test('o registro de um dia passado conclui o ciclo naquela data; apagar tudo desfaz as conclusões', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  s().putMareInCycles();
  s().addMare({ tipo: 'dia', valor: 0 }, ontem);
  assert.equal(doDia(s, ontem).length, 1);
  assert.equal(doDia(s, new Date()).length, 0);
  s().addMare({ tipo: 'agora', valor: 3 });
  assert.equal(ciclo(s).completions.length, 2);
  s().removeAllMares();
  assert.deepEqual([s().mares.length, ciclo(s).completions.length, s().user.xp_water], [0, 0, 0]);
});

test('colocar nos Ciclos depois de registrar conclui hoje; tirar guarda o feito; recolocar retoma o mesmo ciclo', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().addMare(agora);
  s().putMareInCycles();
  assert.equal(ciclo(s).completions.length, 1);
  s().takeMareOutOfCycles();
  assert.ok(ciclo(s).recurrenceConfig.until);
  assert.equal(ciclo(s).completions.length, 1);
  s().addMare({ tipo: 'agora', valor: 1 });
  assert.equal(ciclo(s).completions.length, 1, 'fora dos Ciclos o dia continua pago uma vez só');
  const id = ciclo(s).id;
  s().putMareInCycles();
  assert.equal(ciclo(s).id, id);
  assert.equal(ciclo(s).recurrenceConfig.until, undefined);
});

test('o cartão mare entra no painel do Santuário com 1×1, 2×1 e 2×2', () => {
  const info = mare.CARTOES.find(item => item.id === 'mare');
  assert.ok(info);
  assert.deepEqual([...info.tamanhos].filter(t => ['1x1', '2x1', '2x2'].includes(t)), ['1x1', '2x1', '2x2']);
  assert.ok(mare.painelPadrao().cartoes.some(item => item.id === 'mare'));
  // Quem salvou o painel antes ganha o cartão novo no fim, sem perder o que já tinha.
  const antigo = mare.lerPainel({ cartoes: [{ id: 'botica', tamanho: '2x1', col: 0, linha: 0 }], conhecidos: ['botica', 'treino', 'hidratacao', 'leitura'] });
  assert.ok(antigo.cartoes.some(item => item.id === 'mare') && antigo.cartoes.some(item => item.id === 'botica'));
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { f, text, states: { core: archive.stores.core.state, fitness: archive.stores.fitness.state } };
}

test('a cópia de segurança leva os registros e vira uma linha em mood_entries cada; sem registro, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('mares' in sem.states.core, false);
  assert.equal(toRecords(sem.states).some(row => row.table === 'mood_entries'), false);
  const com = await copiaCom(s => { s().addMare(agora); s().addMare({ tipo: 'dia', valor: -2, motivos: ['sono'] }); });
  assert.equal(com.states.core.mares.length, 2);
  const linhas = toRecords(com.states).filter(row => row.table === 'mood_entries');
  assert.deepEqual(linhas.map(row => row.data.valor).sort(), [-2, 2]);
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

test('dois aparelhos: o registro vai, a edição chega, apagar tudo chega; a tabela fica fechada para a conta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const { states } = await copiaCom(() => {});
  const celular = aparelho(userId, states), notebook = aparelho(userId, states);
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.mares = [{ id: 'm1', registradoEm: '2026-12-09T15:00:00.000Z', dia: '2026-12-09', tipo: 'agora', valor: 1, energia: null, emocoes: ['calmo'], motivos: [], nota: 'tarde boa' }]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.mares.map(item => [item.id, item.nota]), [['m1', 'tarde boa']]);
  notebook.edit(core => { core.mares[0].valor = 3; });
  await notebook.sync(); await celular.sync();
  assert.equal(celular.state.core.mares[0].valor, 3);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  celular.edit(core => { delete core.mares; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.mares?.length ?? 0, 0);
  const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.mood_entries', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.mood_entries'::regclass`);
  assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true]);
});

test('a energia é opcional, de −3 a +3, nunca muda pontos e a correção pode tirá-la', () => {
  const { core } = fixture();
  const s = () => core.getState();
  assert.throws(() => s().addMare({ tipo: 'dia', valor: 0, energia: 4 }), /energia/);
  assert.throws(() => s().addMare({ tipo: 'dia', valor: 0, energia: 0.5 }), /energia/);
  const sem = s().addMare({ tipo: 'dia', valor: -2 });
  assert.equal(sem.energia, null);
  const com = s().addMare({ tipo: 'dia', valor: -2, energia: 3 });
  assert.equal(com.energia, 3, 'ansioso e desanimado agora se distinguem: mesmo agrado, energias diferentes');
  assert.equal(s().updateMare(com.id, { tipo: 'dia', valor: -2, energia: -3 }).energia, -3);
  assert.equal(s().updateMare(com.id, { tipo: 'dia', valor: -2 }).energia, null);
  assert.equal(mare.nomeDaEnergia(-3), 'Sem energia');
  assert.equal(mare.nomeDaEnergia(3), 'Muita energia');
  assert.deepEqual([s().user.xp_water, s().user.xp_fire], [5, 0.5], 'só o +5 do dia (ciclo comum); a energia não soma nada');
  assert.equal(mare.valorDoDia(s().mares, mare.chaveDoDia(new Date())), -2, 'o humor do dia vem só do agrado');
});
