import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Jardim (ADR-029), a loja: cadastrar, regar, pagar pelo ciclo do dia, desfazer, apagar sem perder pontos, cópias e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/jardim/tipos'; export { diaDoJardim } from './src/lib/jardim/pontos'; export { afterHabitStatus } from './src/lib/temporal/periodo';
  export { recadosDoJardim } from './src/lib/recados/fontes/jardim'; export { MODULOS_DE_RECADO } from './src/lib/recados/tipos'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';
  export { recordedShares } from './src/lib/cycles/area-split'; export { collectLedger } from './src/lib/domain/ledger';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const jardim = (f = fixture()) => ({ f, s: () => f.core.getState() });
const plantar = (s, quantas, extra = {}) => Array.from({ length: quantas }, (_, i) => s().addPlanta({ nome: `Planta ${i + 1}`, rega: { cadaDias: 7 }, ...extra }));
const ciclo = s => s().habits.find(habit => habit.id === lib.CICLO_DO_JARDIM);
const pagoHoje = s => ciclo(s)?.completions.find(feita => feita.dateKey === HOJE)?.xpAwarded ?? 0;
const terra = s => Math.round(s().user.xp_earth * 100) / 100;

test('cadastrar: exige nome e ritmo, limpa o que veio vazio e não paga', () => {
  const { s } = jardim(), antes = terra(s);
  for (const errada of [{ nome: ' ', rega: { cadaDias: 7 } }, { nome: 'A', rega: { cadaDias: 0 } }, { nome: 'A', rega: { cadaDias: 1.5 } }, { nome: 'A', rega: { cadaDias: 7, frio: { cadaDias: 9, meses: [] } } }, { nome: 'A', rega: { cadaDias: 7 }, ultimaRega: mais(1) }])
    assert.throws(() => s().addPlanta(errada));
  const p = s().addPlanta({ nome: ' Jiboia ', lugar: ' ', lembrar: ['', ' não molhar as folhas '], rega: { cadaDias: 7, frio: { cadaDias: 14, meses: [8, 6, 6, 13] } } });
  assert.deepEqual(plain(p), { id: p.id, kind: 'planta', nome: 'Jiboia', lembrar: ['não molhar as folhas'], rega: { cadaDias: 7, frio: { cadaDias: 14, meses: [6, 8] } }, cadastro: HOJE });
  assert.equal(terra(s), antes);
  assert.equal(ciclo(s).completions.length, 0, 'a linha dos Ciclos nasce com a planta, sem pagar');
});

test('regar seis plantas paga 10 em Terra › Jardinagem, numa conclusão só, e desfazer devolve', () => {
  const { s } = jardim(), antes = terra(s), plantas = plantar(s, 6);
  assert.equal(s().regarPlantas([plantas[0].id]), 5);
  assert.equal(s().regarPlantas(plantas.slice(1, 5).map(p => p.id)), 0, 'até cinco é a mesma faixa');
  assert.equal(s().regarTodas(), 5, 'a sexta abre a segunda faixa');
  assert.equal(ciclo(s).completions.length, 1);
  assert.equal(pagoHoje(s), 10);
  assert.ok(terra(s) >= antes + 10);
  const [parcela] = lib.recordedShares(ciclo(s).completions[0]);
  assert.deepEqual(plain(parcela), { areaId: 'area-casa', subareaId: 'sub-casa-jardinagem', elementId: 'terra', xp: 10 });
  s().desfazerRega(plantas[5].id);
  assert.equal(pagoHoje(s), 5);
  plantas.forEach(p => s().desfazerRega(p.id));
  assert.equal(ciclo(s).completions.length, 0);
  assert.equal(terra(s), antes);
});

test('regar de novo no mesmo dia, ou marcar o ciclo nos Ciclos, não paga outra vez', () => {
  const { s } = jardim(), [p] = plantar(s, 1);
  s().regarPlantas([p.id]);
  const total = terra(s);
  assert.equal(s().regarPlantas([p.id]), 0);
  assert.equal(s().completeHabitChild(lib.CICLO_DO_JARDIM, new Date()), 0);
  s().uncompleteHabitChild(lib.CICLO_DO_JARDIM, new Date());
  assert.equal(terra(s), total);
  assert.equal(pagoHoje(s), 5);
});

test('"ainda úmida" não paga e trocar para "reguei" vale; dia no futuro é recusado', () => {
  const { s } = jardim(), [p] = plantar(s, 1);
  s().plantaUmida(p.id);
  assert.equal(pagoHoje(s), 0);
  assert.equal(s().regarPlantas([p.id]), 5);
  assert.equal(s().jardimRegistros.length, 1);
  assert.throws(() => s().regarPlantas([p.id], mais(1)));
});

test('cuidados: o catálogo manda no nível, o próprio escolhe, e cada tipo soma separado', () => {
  const { s } = jardim(), [a, b] = plantar(s, 2);
  const vaso = s().addCuidadoDaPlanta(a.id, { tipo: 'vaso', nivel: 'leve', cadaDias: 730 }), poda = s().addCuidadoDaPlanta(b.id, { tipo: 'podar', cadaDias: 90 });
  assert.deepEqual([vaso.titulo, vaso.nivel, poda.nivel], ['Trocar de vaso', 'pesado', 'medio']);
  assert.throws(() => s().addCuidadoDaPlanta(a.id, { tipo: 'vaso', cadaDias: 730 }), /já tem/);
  assert.throws(() => s().addCuidadoDaPlanta(a.id, { tipo: 'proprio', cadaDias: 10 }), /nome/);
  assert.equal(s().fazerCuidadoDaPlanta(vaso.id), 10);
  assert.equal(s().fazerCuidadoDaPlanta(poda.id), 5);
  s().regarPlantas([a.id, b.id]);
  assert.equal(pagoHoje(s), 20);
  s().desfazerCuidadoDaPlanta(s().jardimRegistros.find(item => item.paiId === vaso.id).id);
  assert.equal(pagoHoje(s), 10);
});

test('tirar ou guardar a planta não mexe nos pontos, nem quando o dia é refeito', () => {
  const { s } = jardim(), plantas = plantar(s, 6);
  s().addCuidadoDaPlanta(plantas[0].id, { tipo: 'podar', cadaDias: 90 });
  s().regarTodas();
  const total = terra(s);
  s().removerPlanta(plantas[0].id); s().guardarPlanta(plantas[1].id, true);
  assert.equal(s().jardimItens.length, 5, 'o cuidado sai com a planta');
  s().acertarJardim();
  assert.equal(terra(s), total);
  s().guardarPlanta(plantas[1].id, false);
  assert.equal(s().jardimItens.find(item => item.id === plantas[1].id).guardada, undefined);
});

test('apagar tudo mantém os pontos, e recomeçar no mesmo dia não paga duas vezes', () => {
  const { s } = jardim();
  plantar(s, 3); s().regarTodas();
  const total = terra(s), geral = s().user.totalScore;
  s().apagarTudoDoJardim();
  assert.deepEqual([s().jardimItens.length, s().jardimRegistros.length, ciclo(s)], [0, 0, undefined]);
  s().recomputeUserProgress();
  assert.deepEqual([terra(s), s().user.totalScore], [total, geral]);
  plantar(s, 1); s().regarTodas(); s().acertarJardim();
  assert.equal(terra(s), total);
});

test('apagar o ciclo nos Ciclos mantém os pontos e o Jardim não os paga de novo', () => {
  const { s } = jardim();
  plantar(s, 3); s().regarTodas();
  const total = terra(s);
  s().deleteHabit(lib.CICLO_DO_JARDIM); s().acertarJardim();
  assert.equal(terra(s), total);
});

/** Uma casa salva antes de 23/12/2026: uma planta com ficha, dois cuidados feitos e pagos na Morada, e uma geladeira que fica. */
function casaComPlanta(f = fixture()) {
  const s = () => f.core.getState();
  const bem = s().addBem({ nome: 'Costela', tipo: 'outro', comodo: 'Sala', nota: 'Não molhar as folhas\nSol da manhã', cuidados: [{ titulo: 'Adubar', cadaDias: 60 }, { titulo: 'Girar o vaso torto', cadaDias: 30 }] });
  const geladeira = s().addBem({ nome: 'Geladeira', tipo: 'outro', cuidados: [{ titulo: 'Limpar', cadaDias: 90 }] });
  const [adubar, girar] = s().moradaItens.filter(item => item.kind === 'cuidado' && item.paiId === bem.id);
  f.core.setState({ moradaItens: s().moradaItens.map(item => item.id === bem.id ? { ...item, tipo: 'planta', marca: 'Viveiro', ficha: { compra: '2026-01-02', valor: 4500, notas: ['morada:conta/nota-1'] } } : item) });
  s().fazerCuidado(adubar.id, { dia: mais(-20), quem: 'eu', nota: 'NPK' });
  s().fazerCuidado(girar.id, { dia: mais(-3), quem: 'profissional', onde: 'Jardineiro', valor: 3000 });
  return { f, s, bem, geladeira, adubar, girar };
}
const antigo = (s, id) => s().habits.find(habit => habit.id === `morada-cuidado-${id}`);

test('a planta da Morada passa para o Jardim com ficha, cuidados e histórico, sem mudar um ponto, e uma vez só', () => {
  const { s, bem, geladeira, adubar, girar } = casaComPlanta(), pontos = [terra(s), s().user.totalScore];
  s().trazerPlantasDaMorada(); s().acertarMorada(); s().acertarJardim();
  const planta = s().jardimItens.find(item => item.kind === 'planta');
  assert.deepEqual([planta.id, planta.nome, planta.lugar, plain(planta.lembrar), planta.rega.cadaDias], [bem.id, 'Costela', 'Sala', ['Não molhar as folhas', 'Sol da manhã'], 7]);
  assert.deepEqual(plain(planta.daMorada), { marca: 'Viveiro', ficha: { compra: '2026-01-02', valor: 4500, notas: ['morada:conta/nota-1'] } });
  const cuidados = s().jardimItens.filter(item => item.kind === 'cuidado');
  assert.deepEqual(cuidados.map(item => [item.id, item.tipo, item.titulo, item.cadaDias]), [[adubar.id, 'adubar', 'Adubar', 60], [girar.id, 'proprio', 'Girar o vaso torto', 30]]);
  assert.deepEqual(s().moradaItens.map(item => item.paiId ?? item.id), [geladeira.id, geladeira.id], 'só a geladeira e o cuidado dela ficam');
  assert.equal(s().moradaRegistros.length, 0);
  const feitos = s().jardimRegistros;
  assert.deepEqual(feitos.map(item => [item.dia, item.daMorada, item.nota, item.onde, item.valor]), [[mais(-20), true, 'NPK', undefined, undefined], [mais(-3), true, undefined, 'Jardineiro', 3000]]);
  assert.deepEqual([terra(s), s().user.totalScore], pontos, 'nem perde nem ganha');
  assert.equal(antigo(s, adubar.id).completions.length, 1);
  assert.ok(antigo(s, adubar.id).recurrenceConfig.until < HOJE, 'o ciclo antigo sai da rotina');
  assert.equal(antigo(s, s().moradaItens[1].id).recurrenceConfig.until, undefined, 'o da geladeira segue');
  const depois = plain([s().jardimItens, s().jardimRegistros, s().moradaItens]);
  s().trazerPlantasDaMorada();
  assert.deepEqual(plain([s().jardimItens, s().jardimRegistros, s().moradaItens]), depois);
  assert.deepEqual(plain(s().removerPlanta(bem.id)), ['morada:conta/nota-1'], 'devolve o arquivo da nota para apagar');
  assert.deepEqual([terra(s), s().user.totalScore], pontos);
});

test('o histórico que veio não soma no Jardim, e desfazer tira os pontos onde foram pagos', () => {
  const { s, adubar } = casaComPlanta(), antes = terra(s);
  s().trazerPlantasDaMorada();
  assert.equal(lib.diaDoJardim(s().jardimRegistros, mais(-20)).length, 0);
  const pago = antigo(s, adubar.id).completions[0].xpAwarded;
  assert.ok(pago > 0);
  s().desfazerCuidadoDaPlanta(s().jardimRegistros.find(item => item.paiId === adubar.id).id);
  assert.equal(antigo(s, adubar.id).completions.length, 0);
  assert.ok(terra(s) <= antes - pago + 0.01);
  s().trazerPlantasDaMorada();
  assert.ok(!s().jardimRegistros.some(item => item.paiId === adubar.id), 'não volta ao abrir de novo');
});

test('planta arquivada na Morada chega guardada, fora da rega e dos Ciclos', () => {
  const { s, bem } = casaComPlanta();
  s().arquivarBem(bem.id, true); s().trazerPlantasDaMorada();
  assert.equal(s().jardimItens.find(item => item.id === bem.id).guardada, true);
  assert.equal(ciclo(s), undefined);
});

const situacao = s => lib.afterHabitStatus(ciclo(s), HOJE);
test('a linha dos Ciclos vence com a primeira planta e volta quando a próxima pedir', () => {
  const { s } = jardim(), [a, b] = plantar(s, 2);
  s().regarPlantas([a.id, b.id], mais(-7));
  assert.equal(ciclo(s).recurrenceType, 'INTERVAL');
  assert.equal(situacao(s).due, HOJE, 'sete dias depois, é hoje');
  s().regarPlantas([a.id]);
  assert.equal(ciclo(s).recurrenceConfig.dueBy, mais(1), 'a outra ainda falta: a linha volta amanhã');
  s().regarPlantas([b.id]);
  assert.equal(ciclo(s).recurrenceConfig.dueBy, mais(7));
  s().addCuidadoDaPlanta(a.id, { tipo: 'pragas', cadaDias: 30, ultimaVez: mais(-27) });
  assert.equal(ciclo(s).recurrenceConfig.dueBy, mais(3), 'o cuidado vence antes da rega');
  s().guardarPlanta(a.id, true); s().guardarPlanta(b.id, true);
  assert.ok(ciclo(s).recurrenceConfig.until < HOJE, 'sem planta, a linha sai');
  s().guardarPlanta(b.id, false);
  assert.equal(ciclo(s).recurrenceConfig.until, undefined);
});

test('em Ciclos e no Temporal: uma linha só, que fica enquanto faltar planta e nunca paga', async () => {
  const saida = await build({ stdin: { contents: `export { linhasDoPeriodo } from './src/components/temporal/ListaDoPeriodo'; export { periodOf } from './src/lib/temporal/periodo';`, resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', loader: { '.css': 'empty' }, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const m = { exports: {} };
  const { createRequire } = await import('node:module');
  new Function('module', 'exports', 'require', saida.outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
  const { s } = jardim(), linhas = () => m.exports.linhasDoPeriodo([], plain(s().habits), m.exports.periodOf('week', new Date()), HOJE).map(l => [l.id, l.feito, l.meta]);
  const [a, b] = plantar(s, 2, { rega: { cadaDias: 30 } });
  s().regarPlantas([a.id, b.id], mais(-31));
  const pendente = [[lib.CICLO_DO_JARDIM, false, 'Jardim · há plantas para cuidar hoje']];
  assert.deepEqual(linhas(), pendente);
  s().regarPlantas([a.id]);
  assert.deepEqual(linhas(), pendente, 'falta a outra');
  s().regarPlantas([b.id]);
  const [[, feito, meta]] = linhas();
  assert.equal(feito, true);
  assert.match(meta, /^Jardim · feito em .* · próxima /);
});

test('recado: um só, agrupado, com ou sem os nomes, e some quando tudo foi cuidado', () => {
  const { s } = jardim(), agora = new Date(), recado = nomes => lib.recadosDoJardim(s(), agora, { nomes, hemisferio: 'south' });
  assert.deepEqual(plain(recado(true)), []);
  const [a, b] = plantar(s, 2);
  s().regarPlantas([a.id, b.id], mais(-9));
  s().addCuidadoDaPlanta(a.id, { tipo: 'adubar', cadaDias: 60, ultimaVez: mais(-61) });
  const [com] = recado(true), [sem] = recado(false);
  assert.deepEqual([recado(true).length, com.titulo, com.apoio, com.acao.rota], [1, '2 plantas para olhar hoje', 'E um cuidado para fazer', '/jardim']);
  s().regarPlantas([a.id]);
  assert.equal(recado(true)[0].titulo, 'Planta 2: olhe a terra hoje');
  assert.equal(recado(false)[0].titulo, 'Uma planta para olhar hoje');
  assert.ok(!JSON.stringify([sem, recado(false)]).includes('Planta 2'), 'sem nomes, nenhum nome');
  s().plantaUmida(b.id);
  assert.equal(recado(true)[0].titulo, 'Adubar · Planta 1');
  s().fazerCuidadoDaPlanta(s().jardimItens.find(item => item.kind === 'cuidado').id);
  assert.deepEqual(plain(recado(true)), []);
  assert.ok(lib.MODULOS_DE_RECADO.some(item => item.id === 'jardim'));
});

const salvo = f => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
test('cópias: o Jardim entra no que é salvo, volta igual e passa na conferência da cópia de segurança', async () => {
  const { f, s } = jardim(), [p] = plantar(s, 2);
  s().addCuidadoDaPlanta(p.id, { tipo: 'adubar', cadaDias: 60 }); s().regarTodas();
  const { backup } = await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  assert.deepEqual([backup.stores.core.state.jardimItens.length, backup.stores.core.state.jardimRegistros.length], [3, 2]);
  const { core, fitness } = salvo(f), volta = lib.decodeCore(plain(core));
  assert.deepEqual([volta.jardimItens.length, volta.jardimRegistros.length], [3, 2]);
  const linhas = lib.recordsFaithfully({ core, fitness });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.deepEqual([linhas.filter(l => l.table === 'plant_items').length, linhas.filter(l => l.table === 'plant_records').length], [3, 2]);
  assert.ok(linhas.filter(l => l.table === 'plant_records').every(l => l.kind === 'rega' && l.parentId));
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const clienteDe = userId => ({ auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) }, rpc: async (name, args) => {
  try {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
  } catch (error) { return { data: null, error: { message: error.message } }; }
} });
/** Um aparelho: ao receber, abre como o app abre (`passar` = false guarda o que chegou sem fazer a passagem). */
function aparelhoDe(cliente, userId, { f, s }) {
  let passar = true;
  const sync = lib.createRecordSync({ transport: lib.createSyncTransport(cliente, userId), base: lib.memoryBase(), readSaved: () => salvo(f),
    writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); if (passar) { s().trazerPlantasDaMorada(); s().acertarMorada(); s().acertarJardim(); } } });
  return { s, sync: (comPassagem = true) => { passar = comPassagem; return sync.sync(); } };
}

test('dois aparelhos: cada um rega três plantas, e os dois chegam às seis e aos mesmos 10 pontos', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const cliente = clienteDe(userId), celular = aparelhoDe(cliente, userId, jardim()), note = aparelhoDe(cliente, userId, jardim());
  const ids = plantar(celular.s, 6).map(p => p.id);
  await celular.sync(); await note.sync();
  assert.equal(note.s().jardimItens.length, 6);
  celular.s().regarPlantas(ids.slice(0, 3)); note.s().regarPlantas(ids.slice(3));
  for (let i = 0; i < 2; i++) { await celular.sync(); await note.sync(); }
  await celular.sync();
  for (const { s } of [celular, note]) {
    assert.equal(s().jardimRegistros.length, 6);
    assert.equal(ciclo(s).completions.length, 1);
    assert.equal(pagoHoje(s), 10);
  }
  assert.equal(terra(celular.s), terra(note.s));
});

test('dois aparelhos passam a mesma planta da Morada, cada um por si, e chegam iguais, sem repetir', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const cliente = clienteDe(userId), celular = aparelhoDe(cliente, userId, casaComPlanta()), note = aparelhoDe(cliente, userId, jardim());
  await celular.sync();
  // O notebook recebe a casa como estava, antes de qualquer passagem, e os dois passam sem se falar.
  await note.sync(false);
  assert.ok(note.s().moradaItens.some(item => item.tipo === 'planta'));
  for (const { s } of [celular, note]) { s().trazerPlantasDaMorada(); s().acertarMorada(); s().acertarJardim(); }
  for (let i = 0; i < 2; i++) { await celular.sync(); await note.sync(); }
  await celular.sync();
  const visto = ({ s }) => plain([[...s().jardimItens].sort((a, b) => a.id < b.id ? -1 : 1), [...s().jardimRegistros].sort((a, b) => a.id < b.id ? -1 : 1), s().moradaItens.length, terra(s)]);
  assert.deepEqual(visto(celular), visto(note));
  assert.deepEqual([celular.s().jardimItens.length, celular.s().jardimRegistros.length, celular.s().moradaItens.length], [3, 2, 2]);
});
