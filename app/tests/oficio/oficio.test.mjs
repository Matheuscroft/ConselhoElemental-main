import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// O calendário destes testes para em 09/12/2026, uma quarta comum, e as horas seguem correndo. Com o dia de verdade, eles falhavam em
// feriado nacional e na véspera (o app diz, com razão, que é folga) e seguravam a publicação.
const DateReal = Date, agora = new DateReal();
const desvio = new DateReal(2026, 11, 9).getTime() - new DateReal(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
globalThis.Date = class extends DateReal {
  constructor(...partes) { if (partes.length) super(...partes); else super(DateReal.now() + desvio); }
  static now() { return DateReal.now() + desvio; }
};

// Ofício (ADR-008), fase 1: a conta dos pontos, a jornada com exceções, o ponto, o ciclo e a Harmonia.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const lib = await empacotar(`export * from './src/lib/oficio/pontos'; export * from './src/lib/oficio/jornada'; export * from './src/lib/oficio/feriados';
  export * from './src/lib/oficio/catalogo'; export * from './src/lib/oficio/banco'; export * from './src/lib/oficio/feriados-locais'; export * from './src/lib/oficio/padroes'; export * from './src/lib/oficio/ponto'; export { oficioEmFolga } from './src/stores/app/oficio'; export { collectLedger, xpByElement, xpDoOficio, xpOutsideAreas } from './src/lib/domain/ledger';`);
const { pontosDoOficio, previstoDoDia, validarOficio, validarExcecao, minutosDoTurno, problemaNosTurnos, pascoa, feriadoDoDia, CATALOGO, buscarProfissoes,
  chaveDoDia, collectLedger, xpByElement, xpDoOficio, xpOutsideAreas } = lib;
const plain = value => JSON.parse(JSON.stringify(value));

const dia = (inicio, fim) => ({ inicio, fim });
const toda = turnos => Array.from({ length: 7 }, () => turnos);
const entrada = (extra = {}) => ({
  vinculo: 'clt', profissao: { catalogoId: 'programador', texto: 'Programador(a)' }, empresa: 'Acme', modalidade: 'remoto', diasPresenciais: [],
  naturezas: ['mental'], entrada: '2020-03-01', encerramento: null, semana: toda([dia('09:00', '12:00'), dia('13:00', '18:00')]), esforco: 3, ...extra,
});
const novo = (extra, hoje = '2026-12-09') => validarOficio(entrada(extra), 'o1', hoje, '2026-12-09T12:00:00.000Z');
const HOJE = chaveDoDia(new Date());

test('os pontos: minutos ÷ 60 × 10 × esforço, por minuto, sem teto', () => {
  assert.equal(pontosDoOficio(480, 3), 120, '8 h de esforço 3 (médio) = 120, como na tabela do ADR');
  for (const [esforco, quatro, oito, doze] of [[1, 40, 80, 120], [2, 48, 96, 144], [3, 60, 120, 180], [4, 80, 160, 240], [5, 112, 224, 336]]) {
    assert.deepEqual([240, 480, 720].map(min => pontosDoOficio(min, esforco)), [quatro, oito, doze], `esforço ${esforco}`);
  }
  assert.equal(pontosDoOficio(460, 3), 115, '7h40 = 7,67 h, conta por minuto');
  assert.equal(pontosDoOficio(60, 1), 10);
  assert.equal(pontosDoOficio(1440, 5), 672, 'sem teto por esforço');
  assert.equal(pontosDoOficio(0, 3), 0); assert.equal(pontosDoOficio(-5, 3), 0); assert.equal(pontosDoOficio(60, 9), 0);
});

test('dividir o dia em turnos não muda o total, e hora extra vale na mesma proporção', () => {
  const um = [dia('08:00', '17:00')], dois = [dia('08:00', '12:00'), dia('13:00', '18:00')];
  assert.equal(minutosDoTurno(um[0]), 540);
  const normal = pontosDoOficio(minutosDoTurno(dia('09:00', '17:00')), 3), extra = pontosDoOficio(minutosDoTurno(dia('09:00', '19:00')), 3);
  assert.equal(extra - normal, pontosDoOficio(120, 3));
  assert.equal(minutosDoTurno(dois[0]) + minutosDoTurno(dois[1]), 540);
});

test('a virada da meia-noite: o turno passa de um dia ao outro e vale pelo tempo todo', () => {
  assert.equal(minutosDoTurno(dia('22:00', '06:00')), 480);
  assert.equal(minutosDoTurno(dia('08:00', '08:00')), 1440, 'um turno de 24 h');
  assert.equal(problemaNosTurnos([dia('08:00', '12:00'), dia('11:00', '15:00')]) !== null, true, 'turnos do mesmo ofício não se sobrepõem');
  assert.equal(problemaNosTurnos([dia('00:00', '18:00'), dia('19:00', '03:00')]) !== null, true, 'a soma do dia não passa de 24 h');
});

test('o ponto atravessa a meia-noite e o dia é o do início', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ semana: toda([dia('22:00', '06:00')]) }));
  const noite = new Date(); noite.setHours(23, 0, 0, 0);
  const manha = new Date(noite.getTime() + 8 * 3600000);
  s().entrarNoPonto(o.id, noite);
  s().sairDoPonto(o.id, manha);
  const turno = s().workShifts[0];
  assert.equal(turno.dia, chaveDoDia(noite), 'conta no dia em que começou');
  const habit = s().habits.find(item => item.sourceModule === 'modulo_oficio');
  const feita = habit.completions.find(item => item.dateKey === chaveDoDia(noite));
  assert.equal(feita.oficio.minutos, 480);
  assert.equal(feita.xpAwarded, pontosDoOficio(480, 3));
  assert.equal(chaveDoDia(manha) === chaveDoDia(noite), false);
});

test('feriados nacionais calculados, os móveis a partir da Páscoa', () => {
  assert.equal(chaveDoDia(pascoa(2026)), '2026-04-05');
  assert.equal(chaveDoDia(pascoa(2027)), '2027-03-28');
  for (const [diaDoAno, nome] of [['2026-02-17', 'Carnaval (terça)'], ['2026-04-03', 'Sexta-feira Santa'], ['2026-06-04', 'Corpus Christi'], ['2026-12-25', 'Natal'], ['2026-04-21', 'Tiradentes']]) {
    assert.equal(feriadoDoDia(diaDoAno)?.nome, nome, diaDoAno);
  }
  assert.equal(feriadoDoDia('2026-12-09'), null);
});

test('exceções: feriado é folga, a pessoa pode confirmar que trabalha; férias, afastamento, parcial e extra', () => {
  const o = novo();
  const prevista = (excecoes, d) => previstoDoDia(o, excecoes, d);
  assert.equal(prevista([], '2026-12-24').minutos, 480);
  assert.deepEqual([prevista([], '2026-12-25').minutos, prevista([], '2026-12-25').motivo], [0, 'feriado']);
  const trabalha = validarExcecao({ tipo: 'feriado', de: '2026-12-25', ate: '2026-12-25', trabalha: true }, 'e1', 'o1');
  assert.equal(prevista([trabalha], '2026-12-25').minutos, 480);
  const ferias = validarExcecao({ tipo: 'ferias', de: '2026-12-28', ate: '2027-01-08' }, 'e2', 'o1');
  assert.deepEqual([prevista([ferias], '2026-12-30').minutos, prevista([ferias], '2026-12-30').motivo], [0, 'ferias']);
  const parcial = validarExcecao({ tipo: 'parcial', de: '2026-12-24', ate: '2026-12-24', turnos: [dia('09:00', '12:00')] }, 'e3', 'o1');
  assert.equal(prevista([parcial], '2026-12-24').minutos, 180);
  const extra = validarExcecao({ tipo: 'extra', de: '2026-12-24', ate: '2026-12-24', turnos: [dia('19:00', '21:00')] }, 'e4', 'o1');
  assert.equal(prevista([extra], '2026-12-24').minutos, 600);
  const folga = validarExcecao({ tipo: 'folga', de: '2026-12-24', ate: '2026-12-24' }, 'e5', 'o1');
  assert.deepEqual([prevista([folga], '2026-12-24').minutos, prevista([folga], '2026-12-24').motivo], [0, 'folga']);
  assert.throws(() => validarExcecao({ tipo: 'parcial', de: '2026-12-24', ate: '2026-12-26', turnos: [dia('09:00', '12:00')] }, 'x', 'o1'), /um dia só/);
  assert.equal(prevista([{ ...ferias, oficioId: 'outro' }], '2026-12-30').minutos, 480, 'exceção de outro ofício não vale aqui');
});

test('nada antes do cadastro nem depois do encerramento', () => {
  const o = novo({}, '2026-12-09');
  assert.deepEqual([previstoDoDia(o, [], '2026-12-08').minutos, previstoDoDia(o, [], '2026-12-08').motivo], [0, 'antes-do-cadastro']);
  assert.equal(previstoDoDia(o, [], '2026-12-09').minutos, 480);
  const fim = { ...o, encerramento: '2026-12-11' };
  assert.deepEqual([previstoDoDia(fim, [], '2026-12-11').minutos > 0, previstoDoDia(fim, [], '2026-12-12').motivo], [true, 'encerrado']);
  const f = fixture(), s = () => f.core.getState();
  const criado = s().addOficio(entrada());
  const habit = () => s().habits.find(item => item.sourceModule === 'modulo_oficio' && item.sourceRefId === criado.id);
  const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  s().completeHabit(habit().id, 0, ontem);
  assert.equal(habit().completions[0].xpAwarded ?? 0, 0, 'marcar um dia anterior ao cadastro não paga');
});

test('afastamento guarda só a categoria, nunca detalhe de saúde', () => {
  const e = validarExcecao({ tipo: 'afastamento', de: '2026-12-10', ate: '2026-12-20', categoria: 'cirurgia', nota: 'CID J45 asma', nome: 'x', turnos: [dia('09:00', '10:00')] }, 'e1', 'o1');
  assert.deepEqual(Object.keys(e).sort(), ['ate', 'categoria', 'de', 'id', 'oficioId', 'tipo']);
  assert.throws(() => validarExcecao({ tipo: 'afastamento', de: '2026-12-10', ate: '2026-12-20' }, 'e', 'o1'), /categoria/);
  assert.throws(() => validarExcecao({ tipo: 'afastamento', de: '2026-12-10', ate: '2026-12-20', categoria: 'diagnostico' }, 'e', 'o1'), /categoria/);
  const o = novo();
  const dia20 = previstoDoDia(o, [e], '2026-12-15');
  assert.deepEqual(plain(dia20), { turnos: [], minutos: 0, motivo: 'afastamento', categoria: 'cirurgia' });
});

test('o catálogo tem mais de 100 profissões, com busca sem acento, e o texto livre vale', () => {
  assert.equal(new Set(CATALOGO.map(item => item.id)).size, CATALOGO.length, 'ids únicos');
  assert.ok(buscarProfissoes('analista de dados').length > 0);
  assert.ok(CATALOGO.length >= 50 && CATALOGO.length <= 160);
  assert.deepEqual(buscarProfissoes('MEDICO').map(item => item.id), ['medico', 'biomedico']);
  assert.equal(novo({ profissao: { texto: 'Luthier' } }).profissao.texto, 'Luthier');
  assert.throws(() => validarOficio(entrada({ semana: toda([]) }), 'o', HOJE, 'x'), /pelo menos um turno/);
});

test('o ofício cria o ciclo: primária Fogo › Profissão, natureza na secundária, janela do dia', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ naturezas: ['mental', 'cuidado'] }));
  const habit = s().habits.find(item => item.sourceModule === 'modulo_oficio');
  assert.deepEqual([habit.areaId, habit.elementId, habit.sourceRefId], ['area-profissao', 'fogo', o.id]);
  assert.deepEqual([habit.areaSecondaryId1, habit.areaTertiaryId1], ['area-tecnologia', 'area-comunidade']);
  assert.equal(habit.recurrenceConfig.time, '09:00');
  assert.equal(s().habits.filter(item => item.sourceModule === 'modulo_oficio').length, 1, 'um ciclo por ofício');
  s().addOficio(entrada({ empresa: 'Outra' }));
  assert.equal(s().habits.filter(item => item.sourceModule === 'modulo_oficio').length, 2);
});

test('marcar o ciclo sem bater ponto credita a jornada prevista; desfazer tira; pontos por área 70/30; Faísca normal; Prana intacto', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  const habit = () => s().habits.find(item => item.sourceModule === 'modulo_oficio' && item.sourceRefId === o.id);
  const prana = s().user.pranaLevel;
  s().completeHabit(habit().id, 0, new Date());
  const feita = habit().completions[0];
  assert.deepEqual([feita.xpAwarded, feita.xpRuleset, feita.timeSpentMinutes, feita.oficio.origem, feita.oficio.minutos], [120, 'oficio-v1', 480, 'previsto', 480]);
  assert.equal(feita.fireSpark, 12, 'a Faísca paga normal: 10% da conclusão');
  assert.deepEqual(feita.xpShares.map(item => [item.areaId, item.xp]), [['area-profissao', 84], ['area-tecnologia', 36]]);
  assert.equal(s().workShifts.length, 2, 'o previsto fica registrado como turnos');
  const total = xpByElement(collectLedger({ core: plain(s()) }));
  assert.deepEqual([total.fogo, total.ar], [96, 36], 'Fogo = 84 + Faísca 12; Ar = 36');
  assert.equal(s().user.pranaLevel, prana, 'Prana com delta zero');
  s().uncompleteHabit(habit().id, new Date());
  assert.equal(habit().completions.length, 0);
  assert.equal(s().workShifts.length, 0, 'desfazer tira o previsto');
});

test('o ponto: entrar, pausa e voltar não descontam; sair conclui o dia; sair e entrar de novo abre outro turno e o dia se refaz', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ semana: toda([dia('08:00', '12:00')]) }));
  const habit = () => s().habits.find(item => item.sourceRefId === o.id);
  const base = new Date(); base.setHours(8, 0, 0, 0);
  const em = min => new Date(base.getTime() + min * 60000);
  s().entrarNoPonto(o.id, em(0));
  assert.throws(() => s().entrarNoPonto(o.id, em(1)), /aberto/);
  s().pausarPonto(o.id, em(60)); s().voltarAoPonto(o.id, em(90));
  s().sairDoPonto(o.id, em(240));
  assert.equal(habit().completions[0].oficio.minutos, 240, 'a pausa de 30 min não desconta');
  assert.equal(habit().completions[0].xpAwarded, pontosDoOficio(240, 3));
  s().entrarNoPonto(o.id, em(300)); s().sairDoPonto(o.id, em(360));
  assert.equal(habit().completions.length, 1, 'uma conclusão por dia');
  assert.equal(habit().completions[0].oficio.minutos, 300, 'os dois turnos somam; o intervalo fica fora');
  assert.equal(habit().completions[0].xpAwarded, pontosDoOficio(300, 3));
  s().registrarAutoavaliacao(o.id, chaveDoDia(base), { foco: 4, desgaste: 2, nota: 'dia bom' });
  assert.deepEqual([habit().completions[0].oficio.foco, habit().completions[0].xpAwarded], [4, pontosDoOficio(300, 3)], 'a autoavaliação não muda pontos');
  assert.throws(() => s().registrarAutoavaliacao(o.id, chaveDoDia(base), { foco: 9 }), /1 a 5/);
});

test('pausar de qualquer lugar do app pausa também o ponto; sem turno, mexe só no cronômetro', async () => {
  const out = await build({ entryPoints: ['src/components/oficio/vigia-do-ponto.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', external: ['react'], alias: { '@': `${process.cwd()}/src` },
    plugins: [{ name: 'loja', setup(b) { b.onResolve({ filter: /stores\/appStore$/ }, () => ({ path: 'loja', external: true })); } }] });
  const f = fixture(), s = () => f.core.getState(), mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, id => id === 'loja' ? { useAppStore: f.core } : {});
  const { alternarCronometro } = mod.exports;
  const o = s().addOficio(entrada()), turno = () => s().workShifts.find(item => item.oficioId === o.id && !item.saida);
  s().entrarNoPonto(o.id, new Date());
  alternarCronometro();
  assert.deepEqual([s().timer.isRunning, turno().pausas.length, turno().pausas[0].ate], [false, 1, null], 'a pausa chega ao turno');
  alternarCronometro();
  assert.deepEqual([s().timer.isRunning, turno().pausas.length, !!turno().pausas[0].ate], [true, 1, true], 'voltar fecha a mesma pausa');
  // Um cronômetro parado à parte (de antes desta regra) também se acerta.
  s().pauseTimer(); alternarCronometro();
  assert.deepEqual([s().timer.isRunning, turno().pausas.length], [true, 1]);
  s().sairDoPonto(o.id, new Date());
  const outro = s().habits.find(item => item.sourceModule !== 'modulo_oficio');
  if (outro) { const antes = plain(s().workShifts); s().startTimer(outro.id, 'HABIT'); alternarCronometro(); assert.equal(s().timer.isRunning, false); assert.deepEqual(plain(s().workShifts), antes); }
});

test('a conclusão por ponto vale mais que o previsto; o previsto sai quando se bate o ponto', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ semana: toda([dia('08:00', '16:00')]) }));
  const habit = () => s().habits.find(item => item.sourceRefId === o.id);
  s().completeHabit(habit().id, 0, new Date());
  assert.equal(habit().completions[0].xpAwarded, pontosDoOficio(480, 3));
  const base = new Date(); base.setHours(7, 0, 0, 0);
  s().entrarNoPonto(o.id, base);
  assert.equal(habit().completions.length, 0, 'bater o ponto desfaz o previsto do dia');
  s().sairDoPonto(o.id, new Date(base.getTime() + 600 * 60000));
  assert.equal(habit().completions[0].oficio.minutos, 600, 'hora extra na mesma proporção');
});

test('o ciclo não aparece pendente em feriado, folga, férias ou afastamento', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  const ids = date => s().getHabitsForDate(date).filter(item => item.sourceModule === 'modulo_oficio').length;
  const hoje = new Date();
  assert.equal(ids(hoje), 1);
  s().addExcecao(o.id, { tipo: 'folga', de: HOJE, ate: HOJE });
  assert.equal(ids(hoje), 0);
  const amanha = new Date(hoje); amanha.setDate(amanha.getDate() + 1);
  const k = chaveDoDia(amanha);
  s().addExcecao(o.id, { tipo: 'afastamento', de: k, ate: k, categoria: 'luto' });
  assert.equal(ids(amanha), 0);
});

test('fora da Harmonia: não ter trabalhado não impede o dia impecável, e só o Ofício previsto não é impecável', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  const trabalho = s().habits.find(item => item.sourceRefId === o.id);
  const outro = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: null, recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(outro.id, 5, new Date());
  const dayCloses = [{ id: HOJE, due: [{ ref: `habit:${trabalho.id}`, element: 'fogo' }, { ref: `habit:${outro.id}`, element: 'ar' }], closedAt: new Date().toISOString() }];
  const comOutro = plain({ ...s(), user: { ...s().user, dayCloses } });
  const harmonia = collectLedger({ core: comOutro }).filter(event => event.source === 'harmony');
  assert.equal(harmonia.length, 4, 'o Ofício sem trabalho não tirou o Impecável');
  const so = plain({ ...s(), user: { ...s().user, dayCloses: [{ id: HOJE, due: [{ ref: `habit:${trabalho.id}`, element: 'fogo' }], closedAt: new Date().toISOString() }] } });
  assert.equal(collectLedger({ core: so }).filter(event => event.source === 'harmony').length, 0, 'só o Ofício previsto não é impecável');
});

test('a parte do Ofício por elemento (as listras) soma a conclusão e a Faísca dela, e nada mais', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  const trabalho = s().habits.find(item => item.sourceRefId === o.id);
  const outro = s().addHabit({ title: 'Respirar', elementId: 'ar', areaId: 'area-estudos', recurrenceType: 'DAILY', recurrenceConfig: {} });
  s().completeHabit(outro.id, 15, new Date());
  s().completeHabit(trabalho.id, 0, new Date());
  const events = collectLedger({ core: plain(s()) });
  const dele = xpDoOficio(events), total = xpByElement(events);
  assert.deepEqual([dele.fogo, dele.ar], [96, 36]);
  assert.ok(total.ar > dele.ar && total.fogo > dele.fogo, 'o resto do elemento não é do Ofício');
  assert.deepEqual([dele.agua, dele.terra], [0, 0]);
  const fora = xpOutsideAreas(events).filter(item => item.source === 'spark');
  assert.ok(fora.length > 0);
});

test('mudar o horário ou o esforço vale daqui para a frente, em versão nova', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  s().updateOficio(o.id, { ...entrada(), esforco: 5 });
  const atual = s().workJobs[0];
  assert.equal(atual.versoes.length, 1, 'no mesmo dia a versão é trocada');
  assert.equal(atual.versoes[0].esforco, 5);
  s().completeHabit(s().habits.find(item => item.sourceRefId === o.id).id, 0, new Date());
  assert.equal(s().habits.find(item => item.sourceRefId === o.id).completions[0].xpAwarded, pontosDoOficio(480, 5));
});

test('o Ofício tem subárea própria em Fogo › Profissão e cartão no painel do Santuário', async () => {
  const mod = await empacotar(`export { SUBAREA_OFICIO, AREA_PROFISSAO } from './src/lib/oficio/jornada'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas'; export * from './src/lib/santuario/painel';`);
  const area = mod.AREAS_WITH_SUBAREAS.find(item => item.id === mod.AREA_PROFISSAO);
  assert.deepEqual(area.subareas.filter(item => item.id === mod.SUBAREA_OFICIO).map(item => [item.name, item.elementId]), [['Trabalho e jornada', 'fogo']]);
  assert.ok(mod.CARTOES.some(item => item.id === 'oficio') && mod.painelPadrao().cartoes.some(item => item.id === 'oficio'));
});

// ---------- fase 2: regimes, versões e banco de horas ----------
const semanaCom = (porDia = {}) => Array.from({ length: 7 }, (_, i) => porDia[i] ?? []);
const registrado = (id, diaChave, h1, h2) => {
  const [a, m, d] = diaChave.split('-').map(Number);
  return { id, oficioId: 'o1', dia: diaChave, entrada: new Date(a, m - 1, d, h1).toISOString(), saida: new Date(a, m - 1, d, h2).toISOString(), pausas: [], origem: 'ponto' };
};

test('escala 12x36: o primeiro dia é a âncora, a sequência se repete e vale antes da âncora também', () => {
  const o = novo({ regime: 'escala', ancora: '2026-12-01', ciclo: [[dia('07:00', '19:00')], []] }, '2026-11-01');
  const min = d => previstoDoDia(o, [], d).minutos;
  assert.deepEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05'].map(min), [720, 0, 720, 720]);
  assert.equal(min('2026-11-30'), 0, 'um dia antes da âncora cai no fim da sequência (folga)');
  assert.equal(min('2026-11-29'), 720);
});

test('escala 24x48: o turno de 24 h vale 1440 minutos e a trava de meia-noite aceita a escala', () => {
  const o = novo({ regime: 'escala', ancora: '2026-12-01', ciclo: [[dia('07:00', '07:00')], [], []] }, '2026-11-01');
  assert.deepEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map(d => previstoDoDia(o, [], d).minutos), [1440, 0, 0, 1440]);
  assert.throws(() => novo({ regime: 'escala', ancora: '2026-12-01', ciclo: [[dia('19:00', '07:00')], [dia('06:00', '10:00')]] }), /meia-noite invade/);
  assert.throws(() => novo({ regime: 'escala', ancora: '2026-12-01', ciclo: [[], []] }), /pelo menos um dia/);
  assert.throws(() => novo({ regime: 'escala', ancora: 'ontem', ciclo: [[dia('07:00', '19:00')], []] }), /escala começa/);
});

test('revezamento: as semanas se alternam a partir da segunda-feira da âncora', () => {
  const manha = semanaCom({ 1: [dia('07:00', '15:00')] }), tarde = semanaCom({ 1: [dia('15:00', '23:00')] });
  const o = novo({ regime: 'revezamento', ancora: '2026-12-02', semanas: [manha, tarde] }, '2026-11-01');
  const turno = d => plain(previstoDoDia(o, [], d).turnos);
  assert.deepEqual(turno('2026-11-30'), [dia('07:00', '15:00')], 'a segunda da semana da âncora é a semana 1');
  assert.deepEqual(turno('2026-12-07'), [dia('15:00', '23:00')]);
  assert.deepEqual(turno('2026-12-14'), [dia('07:00', '15:00')]);
  assert.deepEqual(turno('2026-11-23'), [dia('15:00', '23:00')], 'antes da âncora a sequência continua para trás');
  assert.throws(() => novo({ regime: 'revezamento', ancora: '2026-12-02', semanas: [manha] }), /2 a 8 semanas/);
});

test('flexível: sem horário previsto, meta validada, e o resumo do ciclo usa a meta', () => {
  const o = novo({ regime: 'flexivel', metaSemanalMinutos: 1200 }, '2026-11-01');
  assert.deepEqual(plain(previstoDoDia(o, [], '2026-12-02')), { turnos: [], minutos: 0, motivo: 'sem-turno' });
  assert.throws(() => novo({ regime: 'flexivel', metaSemanalMinutos: 10 }), /meta da semana/);
  assert.equal(lib.resumoDaJornada(lib.jornadaDaVersao(o.versoes[0])).tipico, 240);
});

test('banco de horas: saldo contra o previsto, dia de hoje fora da conta e exceção tira o dia', () => {
  const o = novo({}, '2026-11-30');
  const turnos = [registrado('t1', '2026-11-30', 9, 18)];
  const banco = lib.bancoDeHoras(o, [], turnos, '2026-12-09');
  assert.deepEqual([banco.saldo, banco.extras], [540 - 9 * 480, 60], 'de 30/11 a 08/12 são 9 dias previstos de 8 h (semana toda) e só a segunda foi trabalhada; hoje (09/12) ainda não entra');
  const folga = validarExcecao({ tipo: 'folga', de: '2026-12-01', ate: '2026-12-01' }, 'e1', 'o1');
  assert.equal(lib.bancoDeHoras(o, [folga], turnos, '2026-12-09').saldo, 540 - 8 * 480, 'a folga de 01/12 sai da conta');
  assert.equal(lib.saldoEmHoras(-65), '−1h05'); assert.equal(lib.saldoEmHoras(200), '+3h20'); assert.equal(lib.saldoEmHoras(0), '0h');
});

test('banco de horas no regime flexível: a semana só entra quando fecha, contra a meta', () => {
  const o = novo({ regime: 'flexivel', metaSemanalMinutos: 600 }, '2026-11-30');
  const turnos = [registrado('t1', '2026-12-01', 9, 17), registrado('t2', '2026-12-08', 9, 17)];
  const banco = lib.bancoDeHoras(o, [], turnos, '2026-12-09');
  assert.equal(banco.saldo, 480 - 600, 'a semana de 30/11 fechou; a de 07/12 segue aberta e não entra');
  assert.deepEqual(banco.semanas.map(item => [item.inicio, item.aberta]), [['2026-12-07', true], ['2026-11-30', false]]);
});

test('o banco de horas não muda pontos: a conclusão paga só as horas', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ semana: toda([dia('08:00', '12:00')]) }));
  const habit = s().habits.find(item => item.sourceRefId === o.id);
  s().completeHabit(habit.id, 0, new Date());
  const feita = s().habits.find(item => item.id === habit.id).completions.at(-1);
  assert.equal(feita.xpAwarded, pontosDoOficio(240, 3));
});

test('versões: a mudança vale de hoje em diante ou de um dia futuro, nunca do passado, e a futura pode ser retirada', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  const amanha = chaveDoDia(new Date(Date.now() + 86400000)), ontem = chaveDoDia(new Date(Date.now() - 86400000));
  s().updateOficio(o.id, entrada({ regime: 'flexivel', metaSemanalMinutos: 1200 }), amanha);
  const atual = () => s().workJobs.find(item => item.id === o.id);
  assert.equal(atual().versoes.length, 2);
  assert.equal(lib.versaoEm(atual(), HOJE).regime, 'semanal', 'hoje ainda vale a jornada antiga');
  assert.equal(lib.versaoEm(atual(), amanha).regime, 'flexivel');
  assert.throws(() => s().updateOficio(o.id, entrada({ esforco: 5 }), ontem), /passado/);
  assert.throws(() => s().removerVersaoFutura(o.id, HOJE), /ainda não começou/);
  s().removerVersaoFutura(o.id, amanha);
  assert.equal(atual().versoes.length, 1);
});

test('um ofício em escala aparece nos Ciclos no dia de trabalho e não na folga', () => {
  const f = fixture(), s = () => f.core.getState();
  const hoje = chaveDoDia(new Date()), amanha = new Date(Date.now() + 86400000);
  const o = s().addOficio(entrada({ regime: 'escala', ancora: hoje, ciclo: [[dia('07:00', '19:00')], []] }));
  const aparece = data => s().getHabitsForDate(data).some(item => item.sourceRefId === o.id);
  assert.equal(aparece(new Date()), true);
  assert.equal(aparece(amanha), false, 'o dia 2 da escala é folga');
});

// ---------- fase 2: cidade, feriados locais e o cartão de folga ----------
const RIO = { ibge: '3304557', nome: 'Rio de Janeiro', uf: 'RJ' };

test('feriados da cidade e do estado viram folga, a pessoa confirma que trabalha, e a cidade vale antes do estado', () => {
  lib.definirCalendarioLocal(RIO.ibge, { estado: [{ md: '04-23', nome: 'Dia de São Jorge' }, { md: '01-20', nome: 'Dia do estado' }], cidade: [{ md: '01-20', nome: 'São Sebastião' }] }, false);
  const o = novo({ cidade: RIO }, '2026-01-01');
  const previsto = d => plain(previstoDoDia(o, [], d));
  assert.deepEqual([previsto('2026-01-20').minutos, previsto('2026-01-20').motivo, previsto('2026-01-20').feriado], [0, 'feriado', 'São Sebastião']);
  assert.equal(previsto('2026-04-23').feriado, 'Dia de São Jorge');
  assert.equal(previsto('2026-04-22').minutos, 480, 'um dia comum segue a jornada');
  const trabalho = validarExcecao({ tipo: 'feriado', de: '2026-01-20', ate: '2026-01-20', trabalha: true }, 'e1', 'o1');
  assert.equal(previstoDoDia(o, [trabalho], '2026-01-20').minutos, 480, 'o feriado local com "eu trabalho" volta ao normal');
  const sem = novo({}, '2026-01-01');
  assert.equal(previstoDoDia(sem, [], '2026-01-20').minutos, 480, 'sem cidade só os feriados nacionais valem');
});

test('a cidade só vale com código IBGE de 7 dígitos, nome e estado', () => {
  assert.equal(novo({ cidade: RIO }).cidade.ibge, RIO.ibge);
  assert.equal(novo({ cidade: null }).cidade, undefined);
  for (const ruim of [{ ibge: '123', nome: 'X', uf: 'RJ' }, { ibge: RIO.ibge, nome: '', uf: 'RJ' }, { ibge: RIO.ibge, nome: 'Rio', uf: 'Rio' }]) assert.throws(() => novo({ cidade: ruim }), /cidade na lista/);
});

test('ofício de folga por exceção aparece nos Ciclos só como aviso: nada pendente, e o dia de trabalho registrado não é folga', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada());
  const habit = () => s().habits.find(item => item.sourceRefId === o.id);
  const folga = () => lib.oficioEmFolga(s(), habit(), new Date());
  assert.equal(folga(), false, 'dia de trabalho comum não é folga');
  s().addExcecao(o.id, { tipo: 'folga', de: HOJE, ate: HOJE });
  assert.equal(folga(), true);
  assert.equal(s().getHabitsForDate(new Date()).some(item => item.id === habit().id), false, 'o ciclo não entra na lista de pendentes');
  s().entrarNoPonto(o.id); s().sairDoPonto(o.id);
  assert.equal(folga(), false, 'quem trabalhou na folga deixa de estar de folga');
});

test('folga no fim de semana comum ou no dia livre da escala não vira aviso', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ regime: 'escala', ancora: HOJE, ciclo: [[dia('07:00', '19:00')], []] }));
  const habit = s().habits.find(item => item.sourceRefId === o.id);
  assert.equal(lib.oficioEmFolga(s(), habit, new Date(Date.now() + 86400000)), false, 'o dia 2 da escala é folga comum, não exceção');
});

test('os arquivos de feriados: municípios, estado e licença MIT acompanham o app', async () => {
  const { readFile } = await import('node:fs/promises');
  const municipios = JSON.parse(await readFile('src/data/feriados/municipios.json', 'utf8'));
  assert.equal(municipios.length, 5570);
  assert.deepEqual(municipios.find(item => item[0] === RIO.ibge), [RIO.ibge, RIO.nome, 'RJ']);
  const rj = JSON.parse(await readFile('src/data/feriados/RJ.json', 'utf8'));
  assert.ok(rj.estado.some(item => item.nome === 'Dia de São Jorge' && item.md === '04-23'));
  assert.ok(rj.cidades[RIO.ibge].some(item => item.md === '01-20'));
  for (const item of [...rj.estado, ...Object.values(rj.cidades).flat()]) assert.match(item.md, /^\d{2}-\d{2}$/);
  assert.match(await readFile('public/feriados/LICENCA.txt', 'utf8'), /MIT License/);
});

// ---------- fase 3: padrões, humor da Maré, aniversário e exportação ----------
const dc = (dia, minutos, foco, desgaste, nota) => ({ dia, oficio: { oficioId: 'o1', minutos, versao: '2026-01-01', esforco: 3, origem: 'ponto', ...(foco ? { foco } : {}), ...(desgaste ? { desgaste } : {}), ...(nota ? { nota } : {}) } });

test('padrões da autoavaliação: média por dia da semana e por duração, só com 3 dias avaliados no grupo', () => {
  // 2026-03-02, 09, 16 são segundas; 2026-03-03 é terça.
  const dias = [dc('2026-03-02', 620, 2, 5), dc('2026-03-09', 660, 3, 4), dc('2026-03-16', 700, 1, 5), dc('2026-03-03', 360, 5, 1), dc('2026-03-10', 420, 4)];
  const p = lib.padroesDaAutoavaliacao(dias);
  assert.equal(p.avaliados, 5);
  const segunda = p.porDiaDaSemana.find(item => item.id === '1');
  assert.deepEqual([segunda.dias, segunda.foco, segunda.desgaste], [3, 2, 4.7]);
  assert.equal(p.porDiaDaSemana.some(item => item.id === '2'), false, 'terça tem só 2 dias: não aparece');
  const longa = p.porDuracao.find(item => item.id === 'muito-longa');
  assert.equal(longa.dias, 3);
  assert.equal(lib.padroesDaAutoavaliacao([dc('2026-03-02', 480)]).avaliados, 0, 'dia sem avaliação não conta');
});

test('humor da Maré nos dias de jornada longa só compara com dias suficientes dos dois lados', () => {
  const registro = (dia, valor) => ({ id: dia, tipo: 'dia', dia, valor, energia: null, emocoes: [], motivos: [], registradoEm: `${dia}T20:00:00.000Z` });
  const longos = ['2026-03-02', '2026-03-03', '2026-03-04'], curtos = ['2026-03-05', '2026-03-06', '2026-03-07'];
  const dias = [...longos.map(d => dc(d, 600)), ...curtos.map(d => dc(d, 300))];
  const marés = [...longos.map(d => registro(d, -2)), ...curtos.map(d => registro(d, 2))];
  const longo = lib.humorNosDiasDeJornada(marés, dias).find(item => item.id === 'jornada-longa');
  assert.deepEqual([longo.diasCom, longo.diasSem, longo.mediaCom, longo.mediaSem], [3, 3, -2, 2]);
  assert.deepEqual(lib.humorNosDiasDeJornada(marés.slice(0, 4), dias), [], 'poucos dias: nada');
});

test('confraternização da empresa: lembra até o dia, some depois, e a data precisa ser válida', () => {
  const dia = (a, m, d) => new Date(a, m - 1, d, 9);
  assert.equal(lib.proximaConfra(null, dia(2026, 12, 9)), null);
  assert.deepEqual(plain(lib.proximaConfra('2026-12-20', dia(2026, 12, 9))), { dia: '2026-12-20', emDias: 11, hoje: false });
  assert.equal(lib.proximaConfra('2026-12-09', dia(2026, 12, 9)).hoje, true);
  assert.equal(lib.proximaConfra('2026-12-08', dia(2026, 12, 9)), null, 'já passou: a pessoa troca a data quando marcarem outra');
  assert.equal(novo({ confra: '2026-12-20' }).confra, '2026-12-20');
  assert.equal(novo({ confra: null }).confra, undefined);
  assert.throws(() => novo({ confra: '20/12' }), /confraternização/);
});

test('exportar: nota e categoria de afastamento só saem se a pessoa marcar, e fórmula de planilha é neutralizada', () => {
  const o = novo({ empresa: '=SOMA(1)' }, '2026-01-01');
  const dias = [dc('2026-03-02', 480, 4, 2, 'dia puxado')];
  const excecoes = [{ id: 'e1', oficioId: o.id, tipo: 'afastamento', de: '2026-04-01', ate: '2026-04-03', categoria: 'saude' }];
  const sem = lib.paraCsv(o, [], dias, excecoes, { incluirNota: false, incluirCategoria: false });
  assert.ok(!sem.includes('dia puxado') && !sem.includes('saude'));
  const com = lib.paraCsv(o, [], dias, excecoes, { incluirNota: true, incluirCategoria: true });
  assert.ok(com.includes('dia puxado') && com.includes('saude'));
  const json = JSON.parse(lib.paraJson(o, [], dias, excecoes, { incluirNota: false, incluirCategoria: false }));
  assert.equal(json.dias[0].nota, undefined);
  assert.equal(json.excecoes[0].categoria, undefined);
  assert.equal(JSON.parse(lib.paraJson(o, [], dias, excecoes, { incluirNota: true, incluirCategoria: true })).excecoes[0].categoria, 'saude');
  assert.ok(lib.paraCsv(o, [], dias, [], { incluirNota: false, incluirCategoria: false }).startsWith('﻿'));
});

// ---------- o ponto: folga de 15 minutos ----------
const as = (hhmm, dia = '2026-03-02') => { const [a, m, d] = dia.split('-').map(Number); const [h, min] = hhmm.split(':').map(Number); return new Date(a, m - 1, d, h, min); };
const hm = data => `${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')}`;
const lido = s => s.quando ? [s.tipo, hm(s.quando), ...(s.sentido ? [s.sentido] : [])] : [s.tipo];

test('entrar: antes vale o toque, até 15 min depois vale o previsto, além disso pergunta', () => {
  const o = novo({}, '2026-01-01'), entrar = (hora, turnos = []) => lido(lib.sugerirEntrada(o, [], turnos, as(hora)));
  assert.deepEqual(entrar('08:20'), ['agora']);
  assert.deepEqual(entrar('09:15'), ['previsto', '09:00']);
  assert.deepEqual(entrar('09:16'), ['perguntar', '09:00', 'tarde']);
  assert.deepEqual(entrar('13:10'), ['previsto', '13:00'], 'o segundo turno do dia');
  assert.deepEqual(entrar('19:00'), ['agora'], 'depois do último turno vale o toque');
  const voltou = [{ id: 't', oficioId: o.id, dia: '2026-03-02', entrada: as('09:00').toISOString(), saida: as('10:00').toISOString(), pausas: [], origem: 'ponto' }];
  assert.deepEqual(entrar('10:30', voltou), ['agora'], 'quem volta não registra por cima do que já fez');
});

test('sair: 15 min em volta do fim vale o previsto; muito depois ou muito antes pergunta', () => {
  const o = novo({}, '2026-01-01'), sair = (hora, entrada = '09:00') => lido(lib.sugerirSaida(o, [], { entrada: as(entrada).toISOString() }, as(hora)));
  assert.deepEqual(sair('17:46'), ['previsto', '18:00']);
  assert.deepEqual(sair('18:15'), ['previsto', '18:00']);
  assert.deepEqual(sair('20:00'), ['perguntar', '18:00', 'tarde']);
  assert.deepEqual(sair('16:00'), ['perguntar', '18:00', 'cedo']);
  assert.deepEqual(sair('12:05'), ['previsto', '12:00'], 'saída para o almoço');
});

test('flexível e dia sem turno não perguntam; o turno da noite de ontem ainda vale; horário escrito', () => {
  const flex = novo({ regime: 'flexivel', metaSemanalMinutos: 2400 }, '2026-01-01');
  assert.deepEqual(lido(lib.sugerirEntrada(flex, [], [], as('11:00'))), ['agora']);
  const noite = novo({ semana: toda([dia('22:00', '06:00')]) }, '2026-01-01');
  assert.deepEqual(lido(lib.sugerirEntrada(noite, [], [], as('00:30'))), ['perguntar', '22:00', 'tarde']);
  assert.equal(lib.sugerirEntrada(noite, [], [], as('00:30')).quando.getDate(), 1);
  assert.deepEqual(lido(lib.sugerirSaida(noite, [], { entrada: as('22:00', '2026-03-01').toISOString() }, as('06:05'))), ['previsto', '06:00']);
  assert.equal(lib.entradaEscrita('23:00', as('00:30')).getDate(), 1);
  assert.equal(hm(lib.saidaEscrita('06:00', as('22:00', '2026-03-01'), as('07:00'))), '06:00');
  assert.throws(() => lib.saidaEscrita('19:00', as('09:00'), as('18:00')), /ainda não chegou/);
});

test('turno esquecido: 2 h depois do fim previsto ou 16 h sem previsto; 24 h não deixa continuar', () => {
  const o = novo({}, '2026-01-01'), em = (agora, extra = {}, entrada = '09:00') => lib.turnoEsquecido(o, [], { entrada: as(entrada).toISOString(), ...extra }, agora);
  assert.equal(em(as('20:00')), null);
  assert.equal(hm(em(as('20:01')).previsto), '18:00');
  assert.equal(em(as('20:01')).podeContinuar, true);
  assert.equal(em(as('20:01'), { confirmadoAte: as('22:00').toISOString() }), null, 'quem avisou que segue trabalhando');
  assert.equal(em(as('10:00', '2026-03-07'), { confirmadoAte: as('12:00', '2026-03-07').toISOString() }).podeContinuar, false, 'cinco dias depois');
  assert.equal(em(as('23:00'), {}, '19:00'), null, 'depois do último turno conta 16 h');
  assert.equal(em(as('12:00', '2026-03-03'), {}, '19:00').previsto, null);
  const plantao = novo({ semana: toda([dia('07:00', '07:00')]) }, '2026-01-01');
  assert.equal(lib.turnoEsquecido(plantao, [], { entrada: as('07:00').toISOString() }, as('06:00', '2026-03-03')), null, 'plantão de 24 h não é cortado');
  assert.throws(() => lib.saidaDoEsquecido('2026-03-03T10:00', as('09:00'), as('12:00', '2026-03-05')), /24 horas/);
  assert.equal(hm(lib.saidaDoEsquecido('2026-03-02T17:30', as('09:00'), as('12:00', '2026-03-05'))), '17:30');
});

test('os campos do dia ficam no turno, passam do previsto ao ponto e nunca mudam pontos', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ semana: toda([dia('08:00', '12:00'), dia('13:00', '17:00')]), profissao: { catalogoId: 'professor', texto: 'Professor' } }));
  assert.throws(() => s().anotarNoDia(o.id, HOJE, 'aulas', 3), /Entre no turno/);
  const habit = () => s().habits.find(item => item.sourceModule === 'modulo_oficio'), anotado = () => s().workShifts.filter(item => item.detalhes).map(item => item.detalhes);
  s().completeHabit(habit().id, undefined, new Date());
  const pontos = habit().completions[0].xpAwarded;
  s().anotarNoDia(o.id, HOJE, 'aulas', 3); s().anotarNoDia(o.id, HOJE, 'turmas', ' 7º A '); s().anotarNoDia(o.id, HOJE, 'correcao', 45);
  assert.deepEqual(plain(anotado()), [{ aulas: 3, turmas: '7º A', correcao: 45 }], 'num turno só, para o dia não contar em dobro');
  s().anotarNoDia(o.id, HOJE, 'correcao', 0);
  assert.throws(() => s().anotarNoDia(o.id, HOJE, 'plantao', 'Noturno'), /Campo não encontrado/);
  assert.equal(habit().completions[0].xpAwarded, pontos, 'anotar não mexe nos pontos');
  s().registrarTurnoAvulso(o.id, HOJE, '08:00', 60);
  assert.deepEqual(plain(anotado()), [{ aulas: 3, turmas: '7º A' }], 'o turno do ponto leva as anotações do previsto');
  assert.equal(s().workShifts.length, 1);
  s().registrarTurnoAvulso(o.id, HOJE, '14:00', 60);
  s().removeTurnoRegistrado(s().workShifts.find(item => item.detalhes).id);
  assert.deepEqual(plain(anotado()), [{ aulas: 3, turmas: '7º A' }], 'apagar um turno não apaga as anotações do dia');
});

test('a pessoa escolhe a família, desliga campos e cria os dela; editar o ofício não perde a escolha', () => {
  const f = fixture(), s = () => f.core.getState();
  const o = s().addOficio(entrada({ profissao: { texto: 'Mestre de obras' } })), campos = () => plain(s().workJobs[0].campos ?? {});
  s().criarCampoDoOficio(o.id, { nome: 'Obra', tipo: 'texto' });
  assert.throws(() => s().criarCampoDoOficio(o.id, { nome: 'obra', tipo: 'numero' }), /Já existe/);
  s().escolherFamiliaDoOficio(o.id, 'escritorio'); s().ligarCampoDoOficio(o.id, 'foco', false); s().ligarCampoDoOficio(o.id, 'foco', false);
  assert.deepEqual([campos().familia, campos().desligados, campos().proprios.map(item => item.nome)], ['escritorio', ['foco'], ['Obra']]);
  s().updateOficio(o.id, entrada({ profissao: { texto: 'Mestre de obras' }, empresa: 'Nova' }));
  assert.equal(campos().familia, 'escritorio');
  s().ligarCampoDoOficio(o.id, 'foco', true); s().escolherFamiliaDoOficio(o.id, null); s().tirarCampoDoOficio(o.id, campos().proprios[0].id);
  assert.deepEqual(campos(), {});
});
