import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Bestiário (ADR-030), a loja: o bicho é a pessoa do Laços, a rotina paga uma vez por dia, cada cuidado paga por bicho, vacina e
// consulta são encargos, guardar para tudo, apagar não tira pontos, cópias e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/bestiario/tipos'; export * from './src/lib/bestiario/rotina'; export * from './src/lib/bestiario/saude';
  export { recadosDoBestiario } from './src/lib/recados/fontes/bestiario'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';
  export { collectLedger } from './src/lib/domain/ledger';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const novo = (f = fixture()) => ({ f, s: () => f.core.getState() });
const comida = { tipo: 'comida', vezes: 1 }, agua = { tipo: 'agua', vezes: 1 };
const criar = (s, apelido, rotina = [comida]) => s().addBicho({ apelido, especie: 'gato' }, rotina);
const itensDe = (s, id) => s().bestiarioItens.filter(item => item.kind === 'rotina' && item.paiId === id && !item.ate);
const ciclo = (s, id = lib.CICLO_DA_ROTINA) => s().habits.find(habit => habit.id === id);
const pago = (s, dia = HOJE, id) => ciclo(s, id)?.completions.find(feita => feita.dateKey === dia)?.xpAwarded ?? 0;
const pontos = s => Math.round(s().user.xp_water * 100) / 100;
const aberta = (s, id) => s().tasks.find(tarefa => tarefa.id === id);

test('cadastrar cria a mesma pessoa no Laços, com a ficha e a rotina marcada; nada paga', () => {
  const { s } = novo(), antes = s().user.totalScore;
  assert.throws(() => s().addBicho({ apelido: ' ' }));
  assert.throws(() => s().addBicho({ apelido: 'Nina' }, [{ tipo: 'comida', vezes: 0 }]));
  assert.equal(s().lacosItens.length, 0, 'o que é recusado não deixa metade');
  const id = s().addBicho({ apelido: ' Nina ', especie: 'gato', raca: ' ', nascimento: { dia: 3, mes: 5, ano: 2021 }, chegada: { dia: 1, mes: 8 }, lembrar: ['', ' medo de fogos '] }, [comida, { tipo: 'areia', vezes: 1 }]);
  const [pessoa] = s().lacosItens;
  assert.deepEqual([pessoa.id, pessoa.apelido, pessoa.circulo, pessoa.ritmo, pessoa.lembrar, pessoa.aniversario.ano, pessoa.datas[0].nome], [id, 'Nina', 'bichos', null, ['medo de fogos'], 2021, 'Dia em que chegou']);
  assert.deepEqual(plain(s().bestiarioItens.find(item => item.id === id)), { id, kind: 'bicho', apelido: 'Nina', especie: 'gato', cadastro: HOJE });
  assert.deepEqual(itensDe(s, id).map(item => item.titulo), ['Comida', 'Limpar a areia']);
  assert.equal(s().user.totalScore, antes);
  assert.equal(ciclo(s).recurrenceType, 'DAILY');
});

test('o bicho que já estava no Laços aparece sem ficha e ganha uma só quando algo dele é guardado', () => {
  const { s } = novo();
  s().guardarItemDoLacos({ id: 'rex', kind: 'pessoa', apelido: 'Rex', circulo: 'bichos', lembrar: [], datas: [], ritmo: null, guardada: false });
  s().guardarItemDoLacos({ id: 'ana', kind: 'pessoa', apelido: 'Ana', circulo: 'amigos', lembrar: [], datas: [], ritmo: null, guardada: false });
  assert.deepEqual(lib.bichosDe(s().lacosItens, s().bestiarioItens).map(bicho => bicho.apelido), ['Rex']);
  assert.equal(s().bestiarioItens.length, 0);
  s().addRotinaDoBicho('rex', comida);
  assert.deepEqual(plain(s().bestiarioItens.map(item => item.kind).sort()), ['bicho', 'rotina']);
  assert.throws(() => s().addRotinaDoBicho('ana', comida), /não encontrado/);
});

test('a rotina paga 5 uma vez, com tudo resolvido, com um ou com três bichos, em Família › Animal de estimação', () => {
  const { s } = novo(), antes = pontos(s), ids = ['A', 'B', 'C'].map(nome => criar(s, nome, [comida, agua]));
  const todos = ids.flatMap(id => itensDe(s, id).map(item => item.id));
  assert.equal(s().marcarVarios(todos.slice(0, 5)), 0);
  assert.equal(pontos(s), antes);
  assert.equal(s().marcarRotina(todos[5]), 5);
  assert.equal(ciclo(s).completions.length, 1);
  assert.equal(pago(s), 5);
  const evento = lib.collectLedger({ core: plain(s()) }).find(item => item.subjectId === lib.CICLO_DA_ROTINA);
  assert.deepEqual([evento.areaId, evento.subareaId, evento.element, evento.xp], ['area-familia', 'sub-familia-animal-estimacao', 'agua', 5]);
  assert.throws(() => s().marcarRotina(todos[5]), /resolvido/);
  const [feito] = s().bestiarioRegistros;
  s().desmarcarRotina(feito.id);
  assert.deepEqual([ciclo(s).completions.length, pontos(s)], [0, antes]);
});

test('"outra pessoa fez" resolve, mas o dia em que ela fez tudo não paga; um item seu basta', () => {
  const { s } = novo(), [a, b] = itensDe(s, criar(s, 'Nina', [comida, agua]));
  s().marcarVarios([a.id, b.id], 'outra');
  const dia = lib.diaDaRotina(s().bestiarioItens, s().bestiarioRegistros, HOJE);
  assert.deepEqual([dia.faltam, dia.meus, dia.paga, pago(s)], [0, 0, false, 0]);
  s().desmarcarRotina(lib.idDoFeito(a.id, HOJE, 1));
  assert.equal(s().marcarRotina(a.id, 'eu'), 5);
});

test('duas vezes por dia são duas marcas; marcar ou desmarcar nos Ciclos não passa por cima dos registros', () => {
  const { s } = novo(), [item] = itensDe(s, criar(s, 'Nina', [{ tipo: 'comida', vezes: 2 }]));
  assert.equal(s().completeHabit(lib.CICLO_DA_ROTINA, 0, new Date()), 0);
  assert.equal(s().marcarRotina(item.id), 0);
  assert.equal(s().completeHabit(lib.CICLO_DA_ROTINA, 0, new Date()), 0);
  assert.equal(s().marcarRotina(item.id), 5);
  s().uncompleteHabit(lib.CICLO_DA_ROTINA, new Date());
  assert.equal(pago(s), 5, 'só sai ao desmarcar um item');
  assert.throws(() => s().marcarRotina(item.id, 'eu', mais(1)), /já chegou/);
});

test('"fiz para todos" é uma rodada: quem já comeu de manhã espera os outros', () => {
  const { s } = novo(), [a, b] = ['A', 'B'].map(nome => itensDe(s, criar(s, nome, [{ tipo: 'comida', vezes: 2 }]))[0].id);
  const rodada = () => lib.daRodada(lib.diaDaRotina(s().bestiarioItens, s().bestiarioRegistros, HOJE).linhas).map(linha => linha.item.id);
  s().marcarRotina(a);
  assert.deepEqual(rodada(), [b]);
  s().marcarVarios(rodada());
  assert.deepEqual(rodada().sort(), [a, b].sort());
  assert.equal(s().marcarVarios(rodada()), 5);
  assert.deepEqual(rodada(), []);
});

test('mexer na rotina vale de hoje em diante e não muda os dias passados', () => {
  const { f, s } = novo(), id = criar(s, 'Nina', [comida]), [item] = itensDe(s, id);
  f.core.setState({ bestiarioItens: s().bestiarioItens.map(outro => outro.id === item.id ? { ...outro, desde: mais(-10) } : outro) });
  assert.equal(s().marcarRotina(item.id, 'eu', mais(-1)), 5);
  s().updateRotinaDoBicho(item.id, { tipo: 'comida', vezes: 3 });
  assert.equal(itensDe(s, id).length, 1);
  assert.equal(lib.diaDaRotina(s().bestiarioItens, s().bestiarioRegistros, mais(-1)).paga, true);
  assert.equal(lib.diaDaRotina(s().bestiarioItens, s().bestiarioRegistros, HOJE).linhas[0].item.vezes, 3);
  s().acertarBestiario();
  assert.equal(pago(s, mais(-1)), 5);
  s().removerRotinaDoBicho(itensDe(s, id)[0].id);
  assert.equal(lib.diaDaRotina(s().bestiarioItens, s().bestiarioRegistros, HOJE).linhas.length, 0);
  assert.equal(pago(s, mais(-1)), 5);
  assert.equal(ciclo(s).recurrenceConfig.until, mais(-1), 'sem rotina, a linha sai dos Ciclos');
});

test('a linha dos Ciclos segue os dias da rotina', () => {
  const { s } = novo(), id = criar(s, 'Rex', [{ tipo: 'passeio', vezes: 1, dias: [6, 1, 1] }]);
  assert.deepEqual([ciclo(s).recurrenceType, plain(ciclo(s).recurrenceConfig.daysOfWeek)], ['WEEKLY', [1, 6]]);
  s().addRotinaDoBicho(id, comida);
  assert.equal(ciclo(s).recurrenceType, 'DAILY');
});

test('a rotina fica fora da Harmonia: por fazer não impede o dia impecável, e sozinha não o faz', () => {
  // Dias fechados de verdade, com tudo existindo desde novembro.
  const dezembro = dia => new Date(2026, 11, dia, 12), harmonia = s => [...new Set(lib.collectLedger({ core: plain(s()) }).filter(evento => evento.source === 'harmony').map(evento => evento.day))];
  const desdeNovembro = ({ f }) => f.core.setState(state => ({ habits: state.habits.map(habit => ({ ...habit, createdAt: new Date(2026, 10, 1), startDate: new Date(2026, 10, 1) })), bestiarioItens: state.bestiarioItens.map(item => item.kind === 'rotina' ? { ...item, desde: '2026-11-01' } : item) }));
  const comum = novo(), meditar = comum.s().addHabit({ title: 'Meditar', elementId: 'agua', areaId: 'area-emocoes', recurrenceType: 'DAILY', recurrenceConfig: {} });
  criar(comum.s, 'Nina'); desdeNovembro(comum);
  comum.s().completeHabit(meditar.id, 5, dezembro(1));
  comum.s().closePastDays(dezembro(3));
  assert.ok(comum.s().user.dayCloses[0].due.some(item => item.ref === `habit:${lib.CICLO_DA_ROTINA}`), 'estava prevista no dia');
  assert.deepEqual(harmonia(comum.s), ['2026-12-01']);
  const so = novo(), [item] = itensDe(so.s, criar(so.s, 'Nina')); desdeNovembro(so);
  assert.equal(so.s().marcarRotina(item.id, 'eu', '2026-12-01'), 5);
  so.s().closePastDays(dezembro(2));
  assert.deepEqual(harmonia(so.s), []);
});

test('o mesmo cuidado em três gatos paga três vezes, e cada um tem o seu relógio', () => {
  const { s } = novo(), antes = pontos(s), ids = ['A', 'B', 'C'].map(nome => criar(s, nome, []));
  assert.throws(() => s().addCuidadoDoBicho(ids, { titulo: 'Antipulgas', cadaDias: 0 }));
  assert.throws(() => s().addCuidadoDoBicho([], { titulo: 'Antipulgas', cadaDias: 30 }));
  const cuidados = s().addCuidadoDoBicho(ids, { titulo: 'Antipulgas', cadaDias: 30, ultimaVez: mais(-31) });
  assert.deepEqual(cuidados.map(cuidado => s().fazerCuidadoDoBicho(cuidado.id)), [5, 5, 5]);
  assert.ok(pontos(s) >= antes + 15);
  assert.equal(s().fazerCuidadoDoBicho(cuidados[0].id), 0, 'uma vez por dia');
  assert.equal(lib.relogioDoCuidado(cuidados[0], s().habits, HOJE).proximo, mais(30));
  const primeiro = lib.idDoCicloDoBicho(cuidados[0].id);
  assert.equal(ciclo(s, primeiro).title, 'Antipulgas · A');
  s().desfazerCuidadoDoBicho(cuidados[0].id);
  assert.equal(ciclo(s, primeiro).completions.length, 0);
  assert.equal(ciclo(s, primeiro).recurrenceConfig.fromLast, true);
});

test('a próxima dose vira encargo; registrar a dose conclui e abre o seguinte; dose tomada sozinha não paga', () => {
  const { s } = novo(), id = criar(s, 'Nina', []);
  assert.throws(() => s().addVacina(id, { nome: 'V4' }));
  assert.throws(() => s().addVacina(id, { nome: 'V4', dia: mais(1) }), /futuro/);
  assert.equal(s().addVacina(id, { nome: 'V4', dia: mais(-300), proxima: mais(3) }), 0);
  const primeira = s().bestiarioRegistros[0], tarefa = aberta(s, primeira.tarefaId);
  assert.deepEqual([tarefa.title, String(tarefa.dueDate).slice(0, 10), tarefa.subareaId, tarefa.isCompleted], ['Vacina V4 · Nina', mais(3), 'sub-familia-animal-estimacao', false]);
  assert.ok(s().addVacina(id, { nome: ' v4 ', dia: HOJE, proxima: mais(365) }) > 0);
  assert.equal(aberta(s, primeira.tarefaId).isCompleted, true);
  assert.equal(s().tasks.filter(item => !item.isCompleted).length, 1);
  assert.equal(lib.vacinasAbertas(s().bestiarioRegistros, id).length, 1);
  const total = s().user.totalScore;
  s().addVacina(id, { nome: 'Raiva', dia: mais(-2) });
  assert.equal(s().user.totalScore, total);
});

test('a dose marcada sem dia cumpre o papel e sai; mudar ou apagar a data acompanha o encargo', () => {
  const { s } = novo(), id = criar(s, 'Nina', []);
  s().addVacina(id, { nome: 'Raiva', proxima: mais(5) });
  const [marcada] = s().bestiarioRegistros;
  s().updateVacina(marcada.id, { nome: 'Raiva', proxima: mais(9) });
  assert.equal(String(aberta(s, marcada.tarefaId).dueDate).slice(0, 10), mais(9));
  s().addVacina(id, { nome: 'Raiva', dia: HOJE });
  assert.equal(s().bestiarioRegistros.length, 1);
  assert.equal(s().bestiarioRegistros[0].dia, HOJE);
  s().addVacina(id, { nome: 'V4', proxima: mais(5) });
  const v4 = s().bestiarioRegistros.find(item => item.nome === 'V4');
  s().removerDaSaude(v4.id);
  assert.equal(aberta(s, v4.tarefaId), undefined);
});

test('consulta: marcada é encargo, "já aconteceu" conclui; encargo apagado pela pessoa não volta', () => {
  const { s } = novo(), id = criar(s, 'Nina', []);
  const consulta = s().addConsulta(id, { dia: HOJE, motivo: 'Rotina', aconteceu: false }), tarefaId = s().bestiarioRegistros[0].tarefaId;
  assert.equal(aberta(s, tarefaId).title, 'Rotina · Nina');
  assert.ok(s().updateConsulta(consulta.id, { dia: HOJE, motivo: 'Rotina', aconteceu: true, nota: 'tudo bem', valor: 18000 }) > 0);
  assert.throws(() => s().updateConsulta(consulta.id, { dia: HOJE, motivo: 'Rotina', aconteceu: false }));
  assert.throws(() => s().addConsulta(id, { dia: mais(2), motivo: 'Retorno', aconteceu: true }), /ainda não chegou/);
  s().addConsulta(id, { dia: mais(2), motivo: 'Retorno', aconteceu: false });
  const retorno = s().bestiarioRegistros.find(item => item.motivo === 'Retorno');
  s().deleteTask(retorno.tarefaId);
  s().guardarItemDoLacos({ ...s().lacosItens[0], apelido: 'Nininha' });
  assert.equal(s().tasks.filter(item => !item.isCompleted).length, 0);
});

test('peso: um por dia, o último vale, sem pontos', () => {
  const { s } = novo(), id = criar(s, 'Nina', []), total = s().user.totalScore;
  s().registrarPeso(id, 4200); s().registrarPeso(id, 4300); s().registrarPeso(id, 4000, mais(-30));
  assert.deepEqual(lib.pesosDe(s().bestiarioRegistros, id).map(item => item.gramas), [4300, 4000]);
  assert.deepEqual([lib.pesoFalado(4300), lib.pesoFalado(85)], ['4,3 kg', '85 g']);
  assert.throws(() => s().registrarPeso(id, 0));
  assert.equal(s().user.totalScore, total);
});

test('guardar no Laços ou aqui para a rotina, os cuidados e os encargos, e voltar retoma sem cobrar os dias parados', () => {
  const { f, s } = novo(), id = criar(s, 'Nina', [comida, agua]), [item] = itensDe(s, id);
  f.core.setState({ bestiarioItens: s().bestiarioItens.map(outro => outro.kind === 'rotina' ? { ...outro, desde: mais(-10) } : outro) });
  const [cuidado] = s().addCuidadoDoBicho([id], { titulo: 'Banho', cadaDias: 15 });
  s().addVacina(id, { nome: 'V4', proxima: mais(4) });
  s().marcarRotina(item.id);
  const recado = nomes => lib.recadosDoBestiario(s(), new Date(), { nomes, hemisferio: 'south' });
  assert.equal(recado(true).length, 1);
  s().guardarItemDoLacos({ ...s().lacosItens[0], guardada: true });
  assert.equal(s().bestiarioItens.find(outro => outro.id === id).guardado, true);
  assert.equal(itensDe(s, id).length, 0);
  assert.equal(ciclo(s, lib.idDoCicloDoBicho(cuidado.id)).recurrenceConfig.until, mais(-1));
  assert.equal(s().tasks.length, 0);
  assert.equal(recado(true).length, 0);
  assert.throws(() => s().addRotinaDoBicho(id, comida), /guardado/);
  s().guardarBicho(id, false);
  assert.equal(s().lacosItens[0].guardada, false, 'vale nos dois lugares');
  assert.equal(itensDe(s, id).length, 2);
  assert.equal(ciclo(s, lib.idDoCicloDoBicho(cuidado.id)).recurrenceConfig.until, undefined);
  assert.equal(s().tasks.length, 1);
  assert.equal(lib.diaDaRotina(s().bestiarioItens, s().bestiarioRegistros, mais(-3)).linhas.length, 2, 'o passado continua como era');
});

test('renomear no Laços muda a ficha, o ciclo do cuidado e o encargo aberto', () => {
  const { s } = novo(), id = criar(s, 'Nina', []), [cuidado] = s().addCuidadoDoBicho([id], { titulo: 'Banho', cadaDias: 15 });
  s().addVacina(id, { nome: 'V4', proxima: mais(4) });
  s().guardarItemDoLacos({ ...s().lacosItens[0], apelido: 'Nininha' });
  assert.deepEqual([s().bestiarioItens.find(item => item.id === id).apelido, ciclo(s, lib.idDoCicloDoBicho(cuidado.id)).title, s().tasks[0].title], ['Nininha', 'Banho · Nininha', 'Vacina V4 · Nininha']);
});

test('apagar sai dos dois lugares, leva os encargos abertos e nunca tira pontos, nem ao reabrir ou desmarcar outro bicho', () => {
  const { s } = novo(), nina = criar(s, 'Nina'), rex = criar(s, 'Rex');
  const [cuidado] = s().addCuidadoDoBicho([nina], { titulo: 'Banho', cadaDias: 15 });
  s().addVacina(nina, { nome: 'V4', proxima: mais(4) });
  s().marcarVarios([itensDe(s, nina)[0].id, itensDe(s, rex)[0].id]); s().fazerCuidadoDoBicho(cuidado.id);
  const total = s().user.totalScore;
  s().removerBicho(nina);
  assert.deepEqual([s().lacosItens.map(item => item.id), s().tasks.length, s().user.totalScore], [[rex], 0, total]);
  assert.ok(!JSON.stringify([s().bestiarioItens, s().bestiarioRegistros]).includes('Nina'), 'o nome não fica para trás');
  s().acertarBestiario();
  assert.deepEqual([pago(s), s().user.totalScore], [5, total]);
  s().apagarPessoaDoLacos(rex);
  assert.equal(s().user.totalScore, total);
  assert.equal(lib.bichosDe(s().lacosItens, s().bestiarioItens).length, 0);
});

test('apagar um bicho que faltava completa o dia dos outros; um dia passado incompleto continua incompleto', () => {
  const { f, s } = novo(), nina = criar(s, 'Nina'), rex = criar(s, 'Rex');
  f.core.setState({ bestiarioItens: s().bestiarioItens.map(item => item.kind === 'rotina' ? { ...item, desde: mais(-5) } : item) });
  s().marcarRotina(itensDe(s, nina)[0].id, 'eu', mais(-2)); s().marcarRotina(itensDe(s, nina)[0].id);
  s().removerBicho(rex);
  assert.equal(pago(s), 5);
  s().acertarBestiario();
  assert.equal(pago(s, mais(-2)), 0);
});

test('apagar tudo do Laços deixa o bicho no Bestiário; apagar tudo do Bestiário deixa o bicho no Laços', () => {
  const { s } = novo(), id = criar(s, 'Nina'); s().marcarRotina(itensDe(s, id)[0].id);
  const total = s().user.totalScore;
  s().apagarTudoDoLacos();
  assert.deepEqual(lib.bichosDe(s().lacosItens, s().bestiarioItens).map(bicho => [bicho.apelido, bicho.noLacos]), [['Nina', false]]);
  s().updateBicho(id, { apelido: 'Nina' });
  assert.equal(s().lacosItens[0].id, id, 'editar traz de volta ao Laços');
  s().addVacina(id, { nome: 'V4', proxima: mais(4) });
  s().apagarTudoDoBestiario();
  assert.deepEqual([s().bestiarioItens.length, s().bestiarioRegistros.length, s().tasks.length, s().lacosItens.length, s().habits.length, s().user.totalScore], [0, 0, 0, 1, 0, total]);
  // Recriar e marcar de novo no mesmo dia não paga outra vez.
  s().addRotinaDoBicho(id, comida);
  assert.equal(s().marcarRotina(itensDe(s, id)[0].id), 0);
  assert.equal(s().user.totalScore, total);
});

test('recado: um só, com ou sem nomes, sem dizer atraso, e some quando foi feito', () => {
  const { s } = novo(), [a, b] = ['Nina', 'Rex'].map(nome => criar(s, nome)), recado = nomes => plain(lib.recadosDoBestiario(s(), new Date(), { nomes, hemisferio: 'south' }));
  assert.deepEqual(recado(true), [], 'a rotina sozinha não manda recado');
  const cuidados = s().addCuidadoDoBicho([a, b], { titulo: 'Antipulgas', cadaDias: 30, ultimaVez: mais(-28) });
  assert.deepEqual([recado(true).length, recado(true)[0].titulo, recado(true)[0].apoio], [1, '2 cuidados dos bichos por perto', 'Nina e Rex']);
  assert.ok(!/Nina|Rex|Antipulgas/.test(JSON.stringify(recado(false))));
  s().fazerCuidadoDoBicho(cuidados[0].id);
  assert.deepEqual([recado(true)[0].titulo, recado(false)[0].titulo], ['Antipulgas · Rex em 2 dias', 'Um cuidado de bicho em 2 dias']);
  s().fazerCuidadoDoBicho(cuidados[1].id);
  assert.deepEqual(recado(true), []);
});

const cheio = () => { const casa = novo(), { s } = casa, id = criar(s, 'Nina', [comida, agua]); s().addCuidadoDoBicho([id], { titulo: 'Banho', cadaDias: 15 }); s().addVacina(id, { nome: 'V4', dia: HOJE }); s().registrarPeso(id, 4200); s().marcarRotina(itensDe(s, id)[0].id); return { ...casa, id }; };
const salvo = f => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
test('cópias: o Bestiário entra no que é salvo, volta igual e passa na conferência da cópia de segurança', async () => {
  const { f } = cheio(), { backup } = await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  assert.deepEqual([backup.stores.core.state.bestiarioItens.length, backup.stores.core.state.bestiarioRegistros.length], [4, 3]);
  const { core, fitness } = salvo(f), volta = lib.decodeCore(plain(core));
  assert.deepEqual([volta.bestiarioItens.length, volta.bestiarioRegistros.length], [4, 3]);
  const linhas = lib.recordsFaithfully({ core, fitness });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.deepEqual([linhas.filter(l => l.table === 'pet_items').length, linhas.filter(l => l.table === 'pet_records').map(l => l.kind).sort()], [4, ['feito', 'peso', 'vacina']]);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor e o app conhecem as mesmas tabelas, e as do Bestiário ficam fechadas', async () => {
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.deepEqual([...tabelas].sort(), [...lib.SYNC_TABLES].sort());
  for (const tabela of ['pet_items', 'pet_records']) {
    const { rows: [linha] } = await db.query(`select has_table_privilege('authenticated', $1, 'select') as logado, has_table_privilege('anon', $1, 'select') as anonimo,
      (select relrowsecurity from pg_class where oid = $1::regclass) as rls`, [`progress_sync.${tabela}`]);
    assert.deepEqual([linha.logado, linha.anonimo, linha.rls], [false, false, true], tabela);
  }
});

const clienteDe = userId => ({ auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) }, rpc: async (name, args) => {
  try {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
  } catch (error) { return { data: null, error: { message: error.message } }; }
} });
/** Um aparelho: ao receber, abre como o app abre. */
function aparelhoDe(cliente, userId, { f, s }) {
  const sync = lib.createRecordSync({ transport: lib.createSyncTransport(cliente, userId), base: lib.memoryBase(), readSaved: () => salvo(f),
    writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); s().acertarBestiario(); } });
  return { s, sync: () => sync.sync() };
}

test('dois aparelhos: cada um marca uma parte, e os dois chegam ao dia completo com os mesmos 5 pontos', async () => {
  const userId = randomUUID(), outra = randomUUID();
  for (const id of [userId, outra]) await db.query('insert into auth.users(id) values($1)', [id]);
  const cliente = clienteDe(userId), casa = cheio(), celular = aparelhoDe(cliente, userId, casa), note = aparelhoDe(cliente, userId, novo()), alheio = aparelhoDe(clienteDe(outra), outra, novo());
  casa.s().desmarcarRotina(casa.s().bestiarioRegistros.find(item => item.kind === 'feito').id);
  await celular.sync(); await note.sync(); await alheio.sync();
  assert.equal(note.s().bestiarioItens.length, 4);
  assert.equal(alheio.s().bestiarioItens.length, 0);
  const [a, b] = itensDe(casa.s, casa.id);
  celular.s().marcarRotina(a.id, 'outra'); note.s().marcarRotina(b.id);
  for (let i = 0; i < 2; i++) { await celular.sync(); await note.sync(); }
  await celular.sync();
  for (const { s } of [celular, note]) assert.deepEqual([ciclo(s).completions.length, pago(s)], [1, 5]);
  assert.equal(pontos(celular.s), pontos(note.s));
});
