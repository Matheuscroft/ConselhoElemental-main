import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Morada (ADR-026), fase 3b: o km da bike vindo do Treinos, o vencimento por uso na Lista Diária, os documentos como encargos e o custo.
const out = await build({ stdin: { contents: `export * from './src/lib/morada/tipos'; export * from './src/lib/morada/cuidados'; export * from './src/lib/morada/uso'; export * from './src/lib/morada/pedaladas';
  export * from './src/lib/morada/custo'; export * from './src/lib/morada/numeros'; export * from './src/lib/morada/documentos'; export { recadosDaMorada } from './src/lib/recados/fontes/morada';
  export { afterHabitStatus } from './src/lib/temporal/periodo'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`,
  resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = '2026-03-10';
const casa = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const ciclo = (s, id) => s().habits.find(habit => habit.id === `morada-cuidado-${id}`);
const filho = (s, bem) => s().moradaItens.find(item => item.kind === 'cuidado' && item.paiId === bem.id);
const hojeReal = () => lib.dailyDateKey(new Date());
const cadastradoEm = (f, id, dia) => f.core.setState(state => ({ moradaItens: state.moradaItens.map(item => item.id === id ? { ...item, cadastro: dia } : item) }));
/** Uma sessão do Treinos com um exercício de ciclismo e as séries (metros). */
const sessao = (id, dia, exercicios, status = 'completed') => ({ id, status, startedAt: `${dia}T08:00:00`, completedAt: `${dia}T09:00:00`,
  exerciseResults: exercicios.map(([nome, series, modality = 'cycling'], i) => ({ id: `${id}-ex${i}`, exerciseId: `ex-${i}`, order: i, exerciseNameSnapshot: nome, modality,
    sets: series.map((metros, n) => ({ id: `${id}-${i}-${n}`, setNumber: n + 1, measureMode: 'duration', completed: metros !== null, distanceMeters: metros ?? 4000 })) })) });

test('pedaladas do Treinos: só ao ar livre, concluídas, com distância informada nas séries feitas', () => {
  const sessoes = [
    sessao('a', '2026-03-01', [['Pedalada ao ar livre', [10000, 5500]]]),
    sessao('b', '2026-03-02', [['Bicicleta ergométrica', [20000]]]),
    sessao('c', '2026-03-03', [['Aula de ciclismo indoor / spinning', [15000]]]),
    sessao('d', '2026-03-04', [['Pedalada ao ar livre', [8000]]], 'cancelled'),
    sessao('e', '2026-03-05', [['Corrida', [5000], 'running']]),
    sessao('f', '2026-03-06', [['Pedalada ao ar livre', [null, 12000]]]),
    sessao('g', '2026-03-07', [['Pedalada ao ar livre', [0]]]),
  ];
  sessoes[5].exerciseResults[0].sets[0].completed = false;
  const pedaladas = lib.pedaladasDoTreino(sessoes);
  assert.deepEqual(pedaladas.map(p => [p.dia, p.km]), [['2026-03-01', 15.5], ['2026-03-06', 12]]);
  assert.equal(pedaladas[0].ref, 'a:a-ex0');
  assert.deepEqual(lib.pedaladasDoTreino(undefined), []);
});

test('uma bike: os km das pedaladas depois do cadastro entram sozinhos; sem leitura o hodômetro começa em zero', () => {
  const { f, s } = casa();
  const bike = s().addBem({ nome: 'Bike', tipo: 'bike', cuidados: [{ titulo: 'Lubrificar a corrente', cadaDias: 60, cadaUso: 300 }] });
  cadastradoEm(f, bike.id, '2026-03-01');
  const pedaladas = lib.pedaladasDoTreino([sessao('a', '2026-02-20', [['Pedalada ao ar livre', [50000]]]), sessao('b', '2026-03-02', [['Pedalada ao ar livre', [120000]]]), sessao('c', '2026-03-08', [['Pedalada ao ar livre', [90000]]])]);
  const doBem = lib.pedaladasDaBike(pedaladas, s().moradaRegistros, lib.bikesDe(s().moradaItens), s().moradaItens.find(i => i.id === bike.id));
  assert.deepEqual(doBem.map(p => p.km), [120, 90], 'a pedalada anterior ao cadastro não conta');
  assert.equal(lib.usoAtualDoBem(s().moradaRegistros, bike.id, HOJE, doBem).valor, 210);
  assert.equal(lib.usoAtualDoBem(s().moradaRegistros, bike.id, HOJE, doBem).virtual, true);
  const venc = lib.vencimentoPorUso(filho(s, bike), bike, s().moradaRegistros, HOJE, doBem);
  assert.equal(venc.base, 0);
  assert.equal(venc.restante, 90);
  assert.equal(venc.estado, 'em-dia', '90 km de 300 a 3,5 km por dia: ainda longe');
  assert.match(venc.texto, /Faltam 90 km/);
});

test('com leitura, a pedalada de depois soma à leitura; a de antes ou do mesmo dia não', () => {
  const { s } = casa();
  const bike = s().addBem({ nome: 'Bike', tipo: 'bike' });
  s().registrarUsoDoBem(bike.id, { dia: '2026-03-05', valor: 1000 });
  const atual = lib.usoAtualDoBem(s().moradaRegistros, bike.id, HOJE, [{ dia: '2026-03-04', km: 50 }, { dia: '2026-03-05', km: 10 }, { dia: '2026-03-07', km: 25.5 }]);
  assert.equal(atual.valor, 1025.5);
  assert.equal(atual.virtual, false);
  assert.equal(atual.dia, '2026-03-07');
  assert.equal(lib.usoAtualDoBem(s().moradaRegistros, bike.id, HOJE, []).valor, 1000);
  assert.equal(lib.kmPorDiaDaBike([{ dia: '2026-03-07', km: 60 }], HOJE), 1, '60 km em 60 dias');
  assert.equal(lib.kmPorDiaDaBike([], HOJE), null);
});

test('duas bikes: o km só entra depois que a pessoa escolhe a bike; escolher é na Morada', () => {
  const { f, s } = casa();
  const a = s().addBem({ nome: 'Estrada', tipo: 'bike' }), b = s().addBem({ nome: 'Trilha', tipo: 'bike' });
  cadastradoEm(f, a.id, '2026-03-01'); cadastradoEm(f, b.id, '2026-03-01');
  const pedaladas = lib.pedaladasDoTreino([sessao('a', '2026-03-02', [['Pedalada ao ar livre', [30000]]]), sessao('b', '2026-03-03', [['Pedalada ao ar livre', [20000]]])]);
  const bikes = () => lib.bikesDe(s().moradaItens), bem = id => s().moradaItens.find(i => i.id === id);
  assert.equal(lib.pedaladasSemBike(pedaladas, s().moradaRegistros, bikes()).length, 2);
  assert.deepEqual(lib.pedaladasDaBike(pedaladas, s().moradaRegistros, bikes(), bem(a.id)), []);
  s().atribuirPedalada(pedaladas[0].ref, pedaladas[0].dia, a.id);
  s().atribuirPedalada(pedaladas[1].ref, pedaladas[1].dia, b.id);
  assert.deepEqual(lib.pedaladasDaBike(pedaladas, s().moradaRegistros, bikes(), bem(a.id)).map(p => p.km), [30]);
  assert.deepEqual(lib.pedaladasDaBike(pedaladas, s().moradaRegistros, bikes(), bem(b.id)).map(p => p.km), [20]);
  assert.equal(lib.pedaladasSemBike(pedaladas, s().moradaRegistros, bikes()).length, 0);
  s().atribuirPedalada(pedaladas[0].ref, pedaladas[0].dia, b.id);
  assert.equal(s().moradaRegistros.filter(r => r.kind === 'pedalada').length, 2, 'trocar a escolha não duplica');
  s().atribuirPedalada(pedaladas[0].ref, pedaladas[0].dia, null);
  assert.equal(s().moradaRegistros.filter(r => r.kind === 'pedalada').length, 1);
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro' });
  assert.throws(() => s().atribuirPedalada('x:y', '2026-03-02', carro.id), /Só uma bike/);
});

test('vencimento por uso entra na Lista Diária (dueBy) quando está perto, e sai ao fazer com a leitura', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, cadaUso: 10000, usoNaUltimaVez: 40000 }] });
  const cuidado = filho(s, carro), hoje = hojeReal();
  s().registrarUsoDoBem(carro.id, { dia: '2026-03-01', valor: 41000 });
  s().acertarUsoDaMorada([]);
  assert.equal(ciclo(s, cuidado.id).recurrenceConfig.dueBy, undefined, 'longe do limite, nada muda');
  s().registrarUsoDoBem(carro.id, { dia: '2026-03-02', valor: 49500 });
  s().acertarUsoDaMorada([]);
  const dueBy = ciclo(s, cuidado.id).recurrenceConfig.dueBy;
  assert.equal(dueBy, hoje, 'perto do limite: aparece hoje');
  assert.equal(lib.afterHabitStatus(ciclo(s, cuidado.id), hoje).state, 'vence-hoje');
  s().acertarUsoDaMorada([]);
  assert.equal(ciclo(s, cuidado.id).recurrenceConfig.dueBy, dueBy, 'não mexe de novo');
  s().fazerCuidado(cuidado.id, { dia: hoje, quem: 'eu', uso: 49800 });
  s().acertarUsoDaMorada([]);
  assert.equal(ciclo(s, cuidado.id).recurrenceConfig.dueBy, undefined, 'depois do Fiz com a leitura, a contagem recomeça');
  const status = lib.afterHabitStatus(ciclo(s, cuidado.id), hoje);
  assert.equal(status.state, 'antes');
  assert.equal(status.last, hoje);
});

test('"Fiz" sem leitura não reabre o ciclo por uso, porque o uso não foi zerado', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, cadaUso: 10000, usoNaUltimaVez: 40000 }] });
  const cuidado = filho(s, carro), hoje = hojeReal();
  s().registrarUsoDoBem(carro.id, { dia: '2026-03-02', valor: 49800 });
  s().acertarUsoDaMorada([]);
  assert.equal(ciclo(s, cuidado.id).recurrenceConfig.dueBy, hoje);
  s().fazerCuidado(cuidado.id, { dia: hoje, quem: 'eu' });
  s().acertarUsoDaMorada([]);
  assert.equal(ciclo(s, cuidado.id).recurrenceConfig.dueBy, undefined);
  assert.equal(lib.afterHabitStatus(ciclo(s, cuidado.id), hoje).state, 'antes');
});

test('o prazo antecipado só traz o dia para perto e vale depois da última vez', () => {
  const habit = { recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 30, fromLast: true, anchor: '2026-03-01', dueBy: '2026-03-10' }, completions: [{ dateKey: '2026-03-05' }] };
  assert.equal(lib.afterHabitStatus(habit, '2026-03-10').due, '2026-03-10', 'antes de 4/04, mas o uso antecipou');
  assert.equal(lib.afterHabitStatus({ ...habit, recurrenceConfig: { ...habit.recurrenceConfig, dueBy: '2026-03-05' } }, '2026-03-10').due, '2026-04-04', 'dueBy do dia da última vez é ignorado');
  assert.equal(lib.afterHabitStatus({ ...habit, recurrenceConfig: { ...habit.recurrenceConfig, dueBy: '2026-06-01' } }, '2026-03-10').due, '2026-04-04', 'nunca empurra para depois');
  assert.equal(lib.afterHabitStatus({ ...habit, completions: [] }, '2026-03-02').due, '2026-03-01', 'sem última vez, vale o menor dos dois');
});

test('documento: vira um encargo na área Veículos › Documentos; pago, pode renovar para o próximo vencimento', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro' });
  const documento = s().addDocumentoDoBem(carro.id, { titulo: 'IPVA', vence: '2026-03-20' });
  const tarefa = s().tasks.find(item => item.id === documento.tarefaId);
  assert.equal(tarefa.title, 'IPVA · Carro');
  assert.equal(tarefa.dueDate, '2026-03-20');
  assert.equal(tarefa.areaId, 'area-veiculos');
  assert.equal(tarefa.subareaId, 'sub-veiculos-documentos');
  let situacao = lib.situacaoDoDocumento(documento, s().tasks, HOJE);
  assert.equal(situacao.estado, 'aberto');
  assert.equal(situacao.emDias, 10);
  assert.match(situacao.texto, /Vence dia 20 \(em 10 dias\)/);
  assert.throws(() => s().renovarDocumentoDoBem(documento.id, '2027-03-20'), /ainda está aberto/);
  s().completeTask(tarefa.id);
  situacao = lib.situacaoDoDocumento(documento, s().tasks, HOJE);
  assert.equal(situacao.estado, 'pago');
  assert.equal(situacao.proximoVencimento, '2027-03-20');
  const renovado = s().renovarDocumentoDoBem(documento.id, situacao.proximoVencimento);
  assert.notEqual(renovado.tarefaId, documento.tarefaId);
  assert.equal(s().tasks.find(item => item.id === renovado.tarefaId).dueDate, '2027-03-20');
  assert.equal(lib.documentosDoBem(s().moradaItens, carro.id).length, 1, 'o mesmo documento, outro encargo');
  assert.throws(() => s().addDocumentoDoBem(carro.id, { titulo: '', vence: '2026-03-20' }), /nome ao documento/);
  assert.throws(() => s().addDocumentoDoBem(carro.id, { titulo: 'Seguro', vence: 'amanhã' }), /vencimento/);
  assert.equal(lib.situacaoDoDocumento({ ...documento, tarefaId: 'sumiu' }, s().tasks, HOJE).estado, 'sem-encargo');
});

test('tirar o bem leva os documentos e o encargo aberto; o já pago fica', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro' });
  const aberto = s().addDocumentoDoBem(carro.id, { titulo: 'Seguro', vence: '2026-06-01' }), pago = s().addDocumentoDoBem(carro.id, { titulo: 'IPVA', vence: '2026-03-20' });
  s().completeTask(pago.tarefaId);
  s().registrarGasto(carro.id, { dia: '2026-03-02', titulo: 'Multa', valor: 13000 });
  s().atribuirPedalada('a:b', '2026-03-01', null);
  s().removerBem(carro.id);
  assert.equal(s().moradaItens.length, 0);
  assert.equal(s().moradaRegistros.filter(r => r.kind === 'gasto').length, 0);
  assert.equal(s().tasks.some(t => t.id === aberto.tarefaId), false, 'o encargo aberto sai');
  assert.equal(s().tasks.some(t => t.id === pago.tarefaId), true, 'o já pago e seus pontos ficam');
});

test('custo: soma o valor dos cuidados por profissional e dos gastos, por mês e por km; não paga ponto', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, cadaUso: 10000, usoNaUltimaVez: 40000 }] });
  s().registrarUsoDoBem(carro.id, { dia: '2026-01-10', valor: 40000 });
  s().fazerCuidado(filho(s, carro).id, { dia: '2026-02-15', quem: 'profissional', onde: 'Oficina', valor: 28000, uso: 45000 });
  const antes = s().user.totalScore;
  s().registrarGasto(carro.id, { dia: '2026-03-01', titulo: 'IPVA', valor: 120000 });
  s().registrarGasto(carro.id, { dia: '2026-03-08', titulo: 'Estacionamento', valor: 5000 });
  assert.equal(s().user.totalScore, antes, 'gasto não paga ponto');
  s().registrarUsoDoBem(carro.id, { dia: '2026-03-09', valor: 50000 });
  const custo = lib.custoDoBem(s().moradaItens, s().moradaRegistros, carro.id, HOJE);
  assert.equal(custo.total, 153000);
  assert.deepEqual(custo.porMes.map(m => [m.mes, m.valor]), [['2026-03', 125000], ['2026-02', 28000]]);
  assert.equal(custo.km, 10000, 'da primeira à última leitura');
  assert.equal(custo.porKm, 15, 'R$ 0,153 por km, em centavos arredondados');
  assert.deepEqual(custo.gastos.map(g => g.origem).sort(), ['cuidado', 'gasto', 'gasto']);
  assert.throws(() => s().registrarGasto(carro.id, { titulo: 'X', valor: 0 }), /valor válido/);
  assert.throws(() => s().registrarGasto(carro.id, { titulo: '', valor: 100 }), /Diga o que foi/);
  assert.throws(() => s().registrarGasto(carro.id, { dia: '2999-01-01', titulo: 'X', valor: 100 }), /futuro/);
});

test('custo da bike sem leitura usa os km do Treinos', () => {
  const { f, s } = casa();
  const bike = s().addBem({ nome: 'Bike', tipo: 'bike' });
  cadastradoEm(f, bike.id, '2026-03-01');
  s().registrarGasto(bike.id, { dia: '2026-03-05', titulo: 'Câmara de ar', valor: 5000 });
  const custo = lib.custoDoBem(s().moradaItens, s().moradaRegistros, bike.id, HOJE, [{ dia: '2026-03-02', km: 60 }, { dia: '2026-03-06', km: 40 }]);
  assert.equal(custo.km, 100);
  assert.equal(custo.porKm, 50);
});

test('"Lançar no Cofre": uma vez só, para gasto e para cuidado por profissional; não paga ponto', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: [{ titulo: 'Revisão', cadaDias: 365, cadaUso: 10000, usoNaUltimaVez: 1000 }] });
  const gasto = s().registrarGasto(carro.id, { dia: '2026-03-02', titulo: 'IPVA', valor: 123456 });
  const antes = s().user.totalScore, lancamentos = s().cofreLancamentos.length;
  const id = s().lancarNoCofre(gasto.id);
  assert.equal(s().cofreLancamentos.length, lancamentos + 1);
  const entrada = s().cofreLancamentos.find(l => l.id === id);
  assert.deepEqual([entrada.kind, entrada.valor, entrada.dia, entrada.descricao], ['out', 123456, '2026-03-02', 'IPVA · Carro']);
  assert.equal(s().moradaRegistros.find(r => r.id === gasto.id).noCofre, id);
  assert.throws(() => s().lancarNoCofre(gasto.id), /já está no Cofre/);
  s().fazerCuidado(filho(s, carro).id, { dia: '2026-03-03', quem: 'profissional', valor: 80000, uso: 1500 });
  const historico = s().moradaRegistros.find(r => r.kind === 'historico');
  s().lancarNoCofre(historico.id);
  assert.equal(s().cofreLancamentos.length, lancamentos + 2);
  assert.ok(s().moradaRegistros.find(r => r.id === historico.id).noCofre);
  assert.equal(s().moradaRegistros.find(r => r.id === historico.id).uso, 1500, 'o detalhe segue inteiro');
  assert.equal(Math.round((s().user.totalScore - antes) * 100), 500, 'só o Fiz do cuidado paga, base 5; lançar no Cofre não');
  assert.throws(() => s().lancarNoCofre('nada'), /não encontrado/);
});

test('recados: documento que vence em até 7 dias avisa; texto genérico sem nomes; id da ocorrência', () => {
  const { s } = casa();
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro' });
  const estado = () => ({ tasks: s().tasks, habits: s().habits, user: s().user, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [], moradaItens: s().moradaItens, moradaRegistros: s().moradaRegistros });
  const agora = new Date(`${HOJE}T10:00:00`);
  const doc = s().addDocumentoDoBem(carro.id, { titulo: 'IPVA', vence: '2026-03-30' });
  assert.deepEqual(plain(lib.recadosDaMorada(estado(), agora, { nomes: true })), [], 'longe do vencimento');
  s().completeTask(doc.tarefaId);
  const perto = s().addDocumentoDoBem(carro.id, { titulo: 'Seguro', vence: '2026-03-13' });
  const [com] = lib.recadosDaMorada(estado(), agora, { nomes: true });
  assert.equal(com.tipo, 'atencao');
  assert.match(com.titulo, /Seguro · Carro: vence em 3 dias/);
  assert.match(com.id, new RegExp(`^morada:documentos:${perto.id}@2026-03-13$`));
  const [sem] = lib.recadosDaMorada(estado(), agora, { nomes: false });
  assert.doesNotMatch(sem.titulo, /Seguro|Carro/);
  s().completeTask(perto.tarefaId);
  assert.deepEqual(plain(lib.recadosDaMorada(estado(), agora, { nomes: true })), [], 'pago, o recado some');
});

test('recados: o km da bike vindo do Treinos entra no aviso por uso', () => {
  const { f, s } = casa();
  const bike = s().addBem({ nome: 'Bike', tipo: 'bike', cuidados: [{ titulo: 'Lubrificar a corrente', cadaDias: 60, cadaUso: 300 }] });
  cadastradoEm(f, bike.id, '2026-03-01');
  const sessoes = [sessao('a', '2026-03-05', [['Pedalada ao ar livre', [280000]]])];
  const estado = { tasks: [], habits: s().habits, user: s().user, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [], moradaItens: s().moradaItens, moradaRegistros: s().moradaRegistros, treinos: { sessoes } };
  const [recado] = lib.recadosDaMorada(estado, new Date(`${HOJE}T10:00:00`), { nomes: true });
  assert.match(recado.titulo, /Lubrificar a corrente · Bike: faltam 20 km/);
  assert.deepEqual(plain(lib.recadosDaMorada({ ...estado, treinos: { sessoes: [] } }, new Date(`${HOJE}T10:00:00`), { nomes: true })), []);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor aceita documento, gasto e pedalada, e continua recusando tipo desconhecido', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inserir = (tabela, kind) => db.query(`insert into progress_sync.${tabela}(user_id, id, kind, rev, data) values($1, $2, $3, 1, '{}'::jsonb)`, [userId, `${tabela}-${kind}`, kind]);
  for (const kind of ['bem', 'cuidado', 'lista', 'documento']) await inserir('home_items', kind);
  for (const kind of ['historico', 'faxina', 'leitura', 'gasto', 'pedalada']) await inserir('home_records', kind);
  await assert.rejects(() => inserir('home_items', 'qualquer'), /check/i);
  await assert.rejects(() => inserir('home_records', 'qualquer'), /check/i);
});

test('lerNumero entende o jeito brasileiro de escrever: milhar com ponto, decimal com vírgula', () => {
  const casos = [['1.280,50', 1280.5], ['49.500', 49500], ['10.000', 10000], ['12,5', 12.5], ['12.5', 12.5], ['300', 300], ['1.500.000', 1500000], [' 7 ', 7], ['0,99', 0.99]];
  for (const [texto, esperado] of casos) assert.equal(lib.lerNumero(texto), esperado, texto);
  assert.equal(lib.lerNumero('  '), undefined);
  assert.ok(Number.isNaN(lib.lerNumero('abc')));
});

