import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Enfermaria (ADR-020), fase 1: o corpo e os lados, o que vale numa parte, os retornos, o que paga e o que não paga,
// o dia cancelado fora dos marcos, o que apagar leva junto e dois aparelhos. Fase 2: receitas, resultados e arquivos.
// Fase 3: partes ausentes e próteses, órgãos, onde exatamente, nomes comuns, linha do tempo e resumo para o médico.
// Fase 4: o lembrete no Treinos. Fechamento: sem pagar duas vezes e o tratamento do problema.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/corpo'; export * from './src/lib/enfermaria/regras';
  export * from './src/lib/enfermaria/tipos'; export * from './src/lib/enfermaria/sessoes'; export * from './src/lib/enfermaria/desenho'; export * from './src/lib/enfermaria/arquivos'; export * from './src/lib/enfermaria/corpo-de-cada-um'; export * from './src/lib/enfermaria/resumo'; export * from './src/lib/enfermaria/treinos'; export { collectLedger } from './src/lib/domain/ledger';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const HOJE = '2026-12-17';
const diaDeHoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const problema = (id, local, extra = {}) => ({ id, kind: 'problema', nome: id, local, afeta: [], situacao: 'ativo', criadoEm: HOJE, ...extra });
const atendimento = (id, extra = {}) => ({ id, kind: 'atendimento', tipo: 'consulta', situacao: 'marcado', problemas: [], ...extra });
const xp = s => { const u = s().user; return Math.round((u.xp_earth + u.xp_fire + u.xp_water + u.xp_air) * 1000) / 1000; };

test('os lados: de frente a direita da pessoa fica à esquerda da tela; de costas, à direita', () => {
  assert.equal(lib.ladoNaTela('frente', 'direito'), 'esquerda');
  assert.equal(lib.ladoNaTela('costas', 'direito'), 'direita');
  assert.deepEqual(lib.rotulosDosLados('frente'), { esquerda: 'Direita', direita: 'Esquerda' });
  // O ombro direito desenhado de frente fica na metade esquerda; de costas, na direita.
  const xDe = (vista, chave) => Number(lib.regioes(vista).find(r => r.chave === chave).d.match(/^M(-?[\d.]+)/)[1]);
  assert.ok(xDe('frente', 'ombro:direito') < 120 && xDe('frente', 'ombro:esquerdo') > 120);
  assert.ok(xDe('costas', 'ombro:direito') > 120 && xDe('costas', 'ombro:esquerdo') < 120);
});

test('os nomes concordam com a parte, e toda parte tem quem cuida, com Clínica médica por último', () => {
  assert.equal(lib.nomeDoLocal({ parte: 'ombro', lado: 'direito' }), 'Ombro direito');
  assert.equal(lib.nomeDoLocal({ parte: 'coxa', lado: 'esquerdo' }), 'Coxa esquerda');
  assert.equal(lib.nomeDoLocal({ parte: 'punho-mao', lado: 'direito' }), 'Punho e mão direitos');
  assert.equal(lib.nomeDoLocal({ parte: 'peito', lado: 'direito' }), 'Peito');
  for (const parte of lib.PARTES) {
    const ids = lib.quemCuida(parte.id).map(e => e.id);
    assert.ok(ids.length >= 3 && ids.includes('clinica-medica') && ids.includes('medicina-familia'), parte.id);
    for (const vizinha of parte.vizinhas) assert.ok(lib.parte(vizinha), `${parte.id} → ${vizinha}`);
  }
  assert.deepEqual(lib.vizinhasDe({ parte: 'joelho', lado: 'esquerdo' }), [{ parte: 'coxa', lado: 'esquerdo' }, { parte: 'perna', lado: 'esquerdo' }]);
  assert.equal(lib.lerLocal({ parte: 'ombro' }), null, 'ombro sem lado não vale');
  assert.equal(lib.lerLocal({ parte: 'nada' }), null);
});

test('cada vista desenha cada parte com lado duas vezes, e as do tronco só na vista delas', () => {
  const frente = lib.regioes('frente').map(r => r.local.parte), costas = lib.regioes('costas').map(r => r.local.parte);
  assert.equal(frente.filter(p => p === 'joelho').length, 2);
  assert.ok(frente.includes('peito') && !frente.includes('coluna-lombar'));
  assert.ok(costas.includes('coluna-lombar') && !costas.includes('barriga') && !costas.includes('quadril'));
  for (const r of [...lib.regioes('frente'), ...lib.regioes('costas')]) assert.doesNotMatch(r.d, /NaN|undefined/);
});

test('numa parte vale a situação mais urgente; resolvido não pinta; "também afeta" pinta mais claro', () => {
  const lombar = { parte: 'coluna-lombar' }, perna = { parte: 'perna', lado: 'esquerdo' };
  const hernia = problema('hérnia', lombar, { situacao: 'recuperacao', afeta: [perna] });
  const dor = problema('dor', lombar, { situacao: 'acompanhando' });
  const velho = problema('velho', lombar, { situacao: 'resolvido' });
  assert.deepEqual(lib.situacaoDaParte([dor, hernia, velho], lombar), { situacao: 'recuperacao', afetada: false, quantos: 2 });
  assert.deepEqual(lib.situacaoDaParte([hernia], perna), { situacao: 'recuperacao', afetada: true, quantos: 1 });
  assert.deepEqual(lib.situacaoDaParte([hernia], { parte: 'perna', lado: 'direito' }), { afetada: false, quantos: 0 });
  assert.deepEqual(lib.situacaoDaParte([velho], lombar), { afetada: false, quantos: 0 });
  assert.deepEqual(lib.emAberto([dor, velho, hernia]).map(p => p.id), ['hérnia', 'dor']);
});

test('retornos a marcar: no início só os de prazo a 14 dias ou menos, vencidos inclusive', () => {
  const registros = [
    atendimento('longe', { tipo: 'retorno', situacao: 'a_marcar', prazo: '2027-02-01' }),
    atendimento('perto', { tipo: 'retorno', situacao: 'a_marcar', prazo: '2026-12-31' }),
    atendimento('vencido', { tipo: 'retorno', situacao: 'a_marcar', prazo: '2026-12-10' }),
    atendimento('sem-prazo', { tipo: 'retorno', situacao: 'a_marcar' }),
  ];
  const estado = { registros, tasks: [] };
  assert.deepEqual(lib.aMarcar(estado, HOJE).map(a => [a.atendimento.id, a.emDias]), [['vencido', -7], ['perto', 14], ['longe', 46], ['sem-prazo', undefined]]);
  assert.deepEqual(lib.aMarcarPerto(estado, HOJE).map(a => a.atendimento.id), ['vencido', 'perto']);
});

test('onde os pontos caem: a área da especialidade, a coluna pelo problema e o exame em Exames de rotina', () => {
  const lombar = problema('l', { parte: 'coluna-lombar' });
  assert.deepEqual(lib.areaDoAtendimento(atendimento('a', { especialidade: 'odontologia' }), []), { areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-bucal' });
  assert.deepEqual(lib.areaDoAtendimento(atendimento('a', { especialidade: 'ortopedia', problemas: ['l'] }), [lombar]).subareaId, 'sub-saude-fisica-coluna');
  assert.equal(lib.areaDoAtendimento(atendimento('a', { tipo: 'exame' }), []).subareaId, 'sub-saude-fisica-exames');
  assert.equal(lib.areaDoAtendimento(atendimento('a', { especialidade: 'psicologia' }), []).subareaId, 'sub-desenvolvimento-terapia', 'terapia é Desenvolvimento pessoal (Matheus, 24/12/2026)');
  assert.equal(lib.areaDoAtendimento(atendimento('a', { especialidade: 'psiquiatria' }), []).areaId, 'area-emocoes');
  assert.equal(lib.areaDoAtendimento(atendimento('a'), []).subareaId, 'sub-saude-fisica-checkup');
});

test('consulta única: vira encargo; "Fui" paga uma vez, voltar desfaz, "Não fui" e "Foi cancelada" não pagam', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const antes = xp(s);
  const salvo = s().guardarAtendimento(atendimento('c1', { titulo: 'Ortopedista', dia: hoje, especialidade: 'ortopedia' }));
  const encargo = () => s().tasks.find(t => t.id === salvo.encargoId);
  assert.ok(encargo(), 'o encargo nasceu');
  assert.deepEqual([encargo().title, encargo().sourceModule, encargo().sourceRefId], ['Ortopedista', 'modulo_enfermaria', 'c1']);
  s().responderAtendimento('c1', 'fui');
  const pago = xp(s);
  assert.ok(pago > antes, 'Fui paga');
  s().responderAtendimento('c1', 'fui');
  assert.equal(xp(s), pago, 'responder de novo não paga de novo');
  s().voltarAtendimento('c1');
  assert.equal(xp(s), antes, 'voltar desfaz');
  assert.equal(lib.situacaoDe(s(), s().saudeRegistros[0]), 'marcado');
  s().responderAtendimento('c1', 'nao_fui');
  assert.equal(xp(s), antes);
  assert.equal(s().tasks.length, 0, 'sem ida, o encargo sai');
  s().remarcarAtendimento('c1', hoje, '09:00');
  assert.equal(s().tasks.length, 1, 'remarcar põe o encargo de volta');
  s().responderAtendimento('c1', 'cancelado');
  assert.deepEqual([xp(s), s().tasks.length, s().saudeRegistros[0].situacao], [antes, 0, 'cancelado']);
});

test('procedimento, pronto atendimento, problema, nota e profissional não pagam nem criam encargo ou ciclo', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const resto = () => { const salvo = plain(f.core.persist.getOptions().partialize(s())); delete salvo.saudeItens; delete salvo.saudeRegistros; return salvo; };
  const antes = resto();
  s().guardarItemDaEnfermaria(problema('p', { parte: 'joelho', lado: 'direito' }));
  s().guardarItemDaEnfermaria({ id: 'dra', kind: 'profissional', nome: 'Dra. Ana' });
  s().guardarNotaDaEnfermaria({ id: 'n', kind: 'nota', problemaId: 'p', dia: hoje, texto: 'doeu menos' });
  s().guardarAtendimento(atendimento('cir', { tipo: 'procedimento', dia: hoje, situacao: 'aconteceu' }));
  s().guardarAtendimento(atendimento('pa', { tipo: 'pronto_atendimento', dia: hoje }));
  s().responderAtendimento('pa', 'fui');
  assert.deepEqual(resto(), antes);
  assert.throws(() => { throw new Error(lib.conferirAtendimento(atendimento('x', { tipo: 'procedimento', repete: true, dia: hoje }), hoje)); }, /Só consulta/);
});

test('exame que já aconteceu: guardar como feito cria o encargo concluído', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const antes = xp(s);
  const salvo = s().guardarAtendimento(atendimento('ex', { tipo: 'exame', dia: hoje, situacao: 'aconteceu' }));
  assert.equal(s().tasks.find(t => t.id === salvo.encargoId).isCompleted, true);
  assert.ok(xp(s) > antes);
  assert.equal(s().tasks.find(t => t.id === salvo.encargoId).subareaId, 'sub-saude-fisica-exames');
});

test('exames diferentes na mesma ida: um encargo por exame, cada um paga; o nome do exame não sai da Enfermaria', () => {
  assert.deepEqual(lib.lerExames('Sangue\n\n  fezes \nSANGUE\nUltrassom  do abdome'), ['Sangue', 'fezes', 'Ultrassom do abdome']);
  let n = 0;
  const id = () => `novo-${++n}`;
  const base = atendimento('ida', { tipo: 'exame', dia: HOJE, problemas: ['p'] });
  assert.deepEqual(lib.separarExames(base, [], id), [base]);
  assert.equal(lib.separarExames(base, ['Sangue'], id)[0].exame, 'Sangue');
  assert.equal(lib.separarExames({ ...base, tipo: 'consulta' }, ['A', 'B'], id).length, 1, 'só exame se separa');
  const dois = lib.separarExames(base, ['Sangue', 'Fezes'], id);
  assert.deepEqual(dois.map(a => [a.id, a.exame, a.titulo]), [['ida', 'Sangue', 'Exame 1 de 2'], ['novo-2', 'Fezes', 'Exame 2 de 2']]);
  assert.equal(dois[0].ida, dois[1].ida);
  assert.deepEqual(dois[1].problemas, ['p']);

  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const antes = xp(s);
  const salvos = lib.separarExames(atendimento('ida2', { tipo: 'exame', dia: hoje, situacao: 'aconteceu' }), ['Sangue', 'Fezes', 'Urina'], randomUUID)
    .map(a => s().guardarAtendimento(a));
  const encargos = salvos.map(a => s().tasks.find(t => t.id === a.encargoId));
  assert.equal(new Set(encargos.map(t => t.id)).size, 3);
  assert.ok(encargos.every(t => t.isCompleted));
  const umSo = fixture(), u = () => umSo.core.getState(), antesDoUm = xp(u);
  u().guardarAtendimento(atendimento('so', { tipo: 'exame', dia: hoje, situacao: 'aconteceu' }));
  assert.equal(Math.round((xp(s) - antes) * 1000), Math.round((xp(u) - antesDoUm) * 3000), 'três exames pagam três vezes um');
  assert.ok(encargos.every(t => !/Sangue|Fezes|Urina/.test(t.title)), 'o nome do exame fica dentro da Enfermaria');
});

test('o que se repete vira ciclo de base 5; "Fui" conclui o dia, cancelado desfaz e apagar encerra sem levar o histórico', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const todoDia = { type: 'WEEKLY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } };
  s().guardarAtendimento(atendimento('fisio', { tipo: 'sessao', titulo: 'Fisioterapia', dia: hoje, hora: '18:00', especialidade: 'fisioterapia', repete: true }), todoDia);
  const ciclo = () => s().habits.find(h => h.sourceModule === 'modulo_enfermaria');
  assert.deepEqual([ciclo().baseValue, ciclo().plannedTimeMinutes, ciclo().subareaId, ciclo().recurrenceConfig.time, s().tasks.length], [5, 0, 'sub-saude-fisioterapia', '18:00', 0]);
  const estado = () => ({ itens: s().saudeItens, registros: s().saudeRegistros, tasks: s().tasks, habits: s().habits });
  assert.equal(lib.proximos(estado(), hoje)[0].dia, hoje);
  const antes = xp(s);
  s().responderAtendimento('fisio', 'fui', hoje);
  assert.equal(ciclo().completions.length, 1);
  assert.ok(xp(s) > antes);
  assert.notEqual(lib.proximos(estado(), hoje)[0].dia, hoje, 'hoje respondido: vale o próximo');
  s().responderAtendimento('fisio', 'cancelado', hoje);
  assert.deepEqual([ciclo().completions.length, xp(s)], [0, antes]);
  assert.equal(lib.diaCancelado(s().saudeRegistros, 'fisio', hoje), true);
  s().voltarAtendimento('fisio', hoje);
  assert.equal(lib.diaCancelado(s().saudeRegistros, 'fisio', hoje), false);
  s().responderAtendimento('fisio', 'fui', hoje);
  s().apagarAtendimentoDaEnfermaria('fisio');
  assert.equal(s().saudeRegistros.length, 0);
  assert.equal(ciclo().completions.length, 1, 'o que já pagou fica');
  assert.ok(ciclo().recurrenceConfig.until < hoje, 'a agenda termina ontem');
});

test('o dia cancelado sai da conta dos marcos; o "não fui" não sai', () => {
  const dias = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
  const feitos = dias.filter(d => d !== '2026-11-04');
  const nucleo = registros => ({
    habits: [{ id: 'h', sourceModule: 'modulo_enfermaria', sourceRefId: 'fisio', completions: feitos.map(d => ({ id: d, completionDate: `${d}T12:00:00.000Z`, score: 5 })) }],
    tasks: [], saudeRegistros: registros,
    user: { dayCloses: dias.map(d => ({ id: d, due: [{ ref: 'habit:h', element: 'terra' }] })) },
  });
  const marcos = registros => lib.collectLedger({ core: nucleo(registros) }).filter(e => e.source === 'milestone' && e.subjectId === 'h').length;
  const dia = situacao => [{ id: 'fisio:2026-11-04', kind: 'atendimento', de: 'fisio', dia: '2026-11-04', situacao }];
  assert.ok(marcos(dia('cancelado')) > marcos([]), 'cancelado devolve os marcos da semana e do mês');
  assert.equal(marcos(dia('nao_fui')), marcos([]));
});

test('apagar um problema: as notas vão; os atendimentos só dele vão se a pessoa escolher; os de outro ficam', () => {
  const montar = () => {
    const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
    s().guardarItemDaEnfermaria(problema('ombro', { parte: 'ombro', lado: 'direito' }));
    s().guardarItemDaEnfermaria(problema('joelho', { parte: 'joelho', lado: 'direito' }));
    s().guardarNotaDaEnfermaria({ id: 'n', kind: 'nota', problemaId: 'ombro', dia: hoje, texto: 'x' });
    s().guardarAtendimento(atendimento('so-ombro', { dia: hoje, problemas: ['ombro'] }));
    s().guardarAtendimento(atendimento('os-dois', { dia: hoje, problemas: ['ombro', 'joelho'] }));
    return s;
  };
  let s = montar();
  assert.deepEqual(lib.atendimentosSoDoProblema(s().saudeRegistros, 'ombro').map(a => a.id), ['so-ombro']);
  s().apagarProblemaDaEnfermaria('ombro', true);
  assert.deepEqual(s().saudeRegistros.map(r => [r.id, r.problemas]), [['os-dois', ['joelho']]]);
  assert.equal(s().tasks.length, 1, 'o encargo do que saiu também sai');
  s = montar();
  s().apagarProblemaDaEnfermaria('ombro', false);
  assert.deepEqual(s().saudeRegistros.map(r => [r.id, r.problemas]), [['so-ombro', []], ['os-dois', ['joelho']]]);
  s().guardarItemDaEnfermaria({ id: 'dra', kind: 'profissional', nome: 'Dra.' });
  s().guardarItemDaEnfermaria(problema('p', { parte: 'peito' }, { profissionalId: 'dra' }));
  s().apagarProfissionalDaEnfermaria('dra');
  assert.equal(s().saudeItens.find(i => i.id === 'p').profissionalId, undefined);
});

const TODO_DIA = { type: 'WEEKLY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } };
test('caderno das sessões: o que levar, o que ficou e o combinado; não paga, não marca a ida e sai com o atendimento', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje(), ontem = lib.somarDias(hoje, -1);
  const estado = () => ({ itens: s().saudeItens, registros: s().saudeRegistros, tasks: s().tasks, habits: s().habits });
  s().guardarItemDaEnfermaria(problema('ansiedade', { parte: 'mente' }));
  s().guardarAtendimento(atendimento('terapia', { tipo: 'sessao', titulo: 'Terapia', dia: ontem, especialidade: 'psicologia', problemas: ['ansiedade'], repete: true }), TODO_DIA);
  s().guardarAtendimento(atendimento('outra', { tipo: 'sessao', dia: ontem, repete: true }), TODO_DIA);
  assert.deepEqual([{ repete: true, tipo: 'sessao' }, { repete: true, tipo: 'exame' }, { tipo: 'consulta' }].map(lib.temCaderno), [true, false, false]);

  assert.equal(lib.diaParaAnotar(estado(), 'terapia', hoje), hoje);
  s().responderAtendimento('terapia', 'fui', ontem);
  assert.equal(lib.diaParaAnotar(estado(), 'terapia', hoje), ontem, 'sugere a última sessão feita');
  const antes = xp(s), ciclo = plain(s().habits);
  assert.throws(() => s().anotarParaLevar('terapia', '  '), /Escreva/);
  s().anotarParaLevar('terapia', ' o sonho de terça ');
  s().anotarParaLevar('terapia', 'a conversa com o chefe');
  s().anotarParaLevar('outra', 'não é da terapia');
  const [sonho] = lib.paraLevar(s().saudeRegistros, 'terapia').falta;
  assert.equal(sonho.texto, 'o sonho de terça');
  s().marcarLevado('terapia', sonho.id, true);
  assert.deepEqual([lib.paraLevar(s().saudeRegistros, 'terapia').falta.length, lib.paraLevar(s().saudeRegistros, 'terapia').levado[0].levadoEm], [1, hoje]);
  s().marcarLevado('terapia', sonho.id, false);
  assert.equal(lib.paraLevar(s().saudeRegistros, 'terapia').falta.length, 2, 'desmarcar devolve à lista');

  assert.throws(() => s().guardarSessao('terapia', { dia: ontem, ficou: ' ' }), /Escreva/);
  assert.throws(() => s().guardarSessao('terapia', { dia: lib.somarDias(hoje, 1), ficou: 'x' }), /já chegou/);
  assert.throws(() => s().guardarSessao('sumiu', { dia: ontem, ficou: 'x' }), /não existe mais/);
  s().guardarSessao('terapia', { dia: ontem, ficou: 'pausar antes de responder', combinado: 'escrever três noites' });
  s().guardarSessao('terapia', { dia: ontem, ficou: 'pausar antes de responder', combinado: 'escrever três noites', combinadoFeito: true });
  assert.equal(lib.notasDasSessoes(s().saudeRegistros, 'terapia').length, 1, 'uma por dia');
  assert.equal(lib.combinadoAtual(s().saudeRegistros, 'terapia').combinadoFeito, true);
  s().guardarSessao('terapia', { dia: hoje, ficou: 'sem combinado desta vez' });
  assert.equal(lib.combinadoAtual(s().saudeRegistros, 'terapia'), undefined, 'o combinado vale até a próxima sessão');
  assert.deepEqual(lib.diasDeSessao(estado(), 'terapia').map(d => [d.dia, d.foi, Boolean(d.nota)]), [[hoje, false, true], [ontem, true, true]]);
  assert.deepEqual([xp(s), plain(s().habits), s().tasks.length], [antes, ciclo, 0], 'anotar não paga nem conclui o dia');

  const texto = lib.resumoParaMedico(estado(), hoje, { meses: 12, corpo: true });
  assert.doesNotMatch(texto, /pausar|noites|sonho|chefe/, 'o caderno não vai no resumo');
  assert.equal(lib.notasDe(s().saudeRegistros).length, 0);
  assert.ok(lib.linhaDoTempo(estado(), 'ansiedade').every(p => p.tipo !== 'nota'));

  s().apagarProblemaDaEnfermaria('ansiedade', false);
  assert.equal(lib.notasDasSessoes(s().saudeRegistros, 'terapia').length, 2, 'o problema sai e o caderno fica com o atendimento');
  s().guardarItemDaEnfermaria(problema('ansiedade', { parte: 'mente' }));
  s().guardarAtendimento({ ...s().saudeRegistros.find(r => r.id === 'terapia'), problemas: ['ansiedade'] });
  s().apagarProblemaDaEnfermaria('ansiedade', true);
  assert.deepEqual(s().saudeRegistros.map(r => r.levarPara ?? r.id), ['outra', 'outra'], 'levou o atendimento e só o caderno dele');
  s().apagarAtendimentoDaEnfermaria('outra');
  assert.equal(s().saudeRegistros.length, 0);
  assert.equal(xp(s), antes, 'os pontos da ida ficam');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
test('receita: guarda, liga o item da Botica uma vez, confere a validade e apagar não leva o item', () => {
  const f = fixture(), s = () => f.core.getState(), antes = xp(s);
  const receita = { id: 'r1', kind: 'receita', dia: '2026-12-10', validade: '2027-01-10', problemas: ['p'], itensDaBotica: ['b1', 'b1'], texto: '  ' };
  s().guardarReceita(receita);
  assert.deepEqual(plain(lib.receitasDe(s().saudeRegistros)), [{ id: 'r1', kind: 'receita', dia: '2026-12-10', validade: '2027-01-10', problemas: ['p'], itensDaBotica: ['b1'] }]);
  s().ligarItemNaReceita('r1', 'b2'); s().ligarItemNaReceita('r1', 'b2'); s().ligarItemNaReceita('nao-existe', 'b3');
  assert.deepEqual(lib.receitasDe(s().saudeRegistros)[0].itensDaBotica, ['b1', 'b2']);
  assert.throws(() => s().guardarReceita({ ...receita, validade: '2026-12-01' }), /validade vem depois/);
  assert.throws(() => s().guardarReceita({ ...receita, dia: '' }), /dia da receita/);
  assert.deepEqual(lib.validadeDaReceita({ validade: '2027-01-10' }, HOJE), { texto: 'vale até 10/01/2027', vencida: false });
  assert.deepEqual(lib.validadeDaReceita({ validade: HOJE }, HOJE), { texto: 'vence hoje', vencida: false });
  assert.equal(lib.validadeDaReceita({ validade: '2026-12-02' }, HOJE).vencida, true);
  assert.equal(lib.validadeDaReceita({}, HOJE), null);
  s().arquivosDoRegistro('r1', ['arquivo:u/a.jpg', 'arquivo:u/b.pdf']);
  assert.deepEqual(s().apagarReceitaDaEnfermaria('r1'), ['arquivo:u/a.jpg', 'arquivo:u/b.pdf']);
  assert.equal(lib.receitasDe(s().saudeRegistros).length, 0);
  assert.equal(xp(s), antes, 'receita não paga');
});

test('resultado do exame: só o feito ganha resultado, não paga de novo, e a ordem põe quem espera resultado primeiro', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const feito = s().guardarAtendimento(atendimento('feito', { tipo: 'exame', exame: 'Sangue', dia: hoje, situacao: 'aconteceu' }));
  s().guardarAtendimento(atendimento('futuro', { tipo: 'exame', dia: lib.somarDias(hoje, 3) }));
  s().guardarAtendimento(atendimento('afazer', { tipo: 'exame', situacao: 'a_marcar' }));
  const estado = () => ({ registros: s().saudeRegistros, tasks: s().tasks });
  assert.deepEqual(lib.examesNosPapeis(estado()).map(e => [e.exame.id, e.situacao]), [['feito', 'feito'], ['futuro', 'marcado'], ['afazer', 'a_fazer']]);
  const pago = xp(s);
  s().guardarResultadoDoExame('feito', { resultado: '  Hemoglobina 14  ', resultadoEm: hoje });
  const salvo = lib.atendimentosDe(s().saudeRegistros).find(a => a.id === 'feito');
  assert.deepEqual([salvo.resultado, salvo.resultadoEm, salvo.encargoId], ['Hemoglobina 14', hoje, feito.encargoId]);
  assert.equal(xp(s), pago, 'o resultado não paga: o trabalho foi ir fazer');
  assert.deepEqual(lib.examesNosPapeis(estado()).map(e => e.situacao), ['marcado', 'a_fazer', 'com_resultado']);
  assert.throws(() => s().guardarResultadoDoExame('feito', { resultadoEm: '2999-01-01' }), /já chegou/);
  s().guardarAtendimento(atendimento('cons', { dia: hoje }));
  assert.throws(() => s().guardarResultadoDoExame('cons', { resultado: 'x' }), /não existe/);
  s().responderAtendimento('feito', 'nao_fui');
  assert.equal(lib.examesNosPapeis(estado()).find(e => e.exame.id === 'feito').situacao, 'nao_fez');
});

test('apagar um problema leva as receitas só dele com os arquivos; apagar o profissional só solta a receita', () => {
  const f = fixture(), s = () => f.core.getState();
  s().guardarItemDaEnfermaria(problema('ombro', { parte: 'ombro', lado: 'direito' }));
  s().guardarItemDaEnfermaria({ id: 'dra', kind: 'profissional', nome: 'Dra. Ana' });
  s().guardarReceita({ id: 'so', kind: 'receita', dia: HOJE, problemas: ['ombro'], itensDaBotica: [], profissionalId: 'dra', arquivos: ['arquivo:u/so.jpg'] });
  s().guardarReceita({ id: 'outra', kind: 'receita', dia: HOJE, problemas: ['ombro', 'joelho'], itensDaBotica: [], arquivos: ['arquivo:u/outra.jpg'] });
  assert.deepEqual(lib.atendimentosSoDoProblema(s().saudeRegistros, 'ombro').map(r => r.id), ['so']);
  s().apagarProfissionalDaEnfermaria('dra');
  assert.equal('profissionalId' in lib.receitasDe(s().saudeRegistros).find(r => r.id === 'so'), false);
  assert.deepEqual(s().apagarProblemaDaEnfermaria('ombro', true), ['arquivo:u/so.jpg']);
  assert.deepEqual(plain(lib.receitasDe(s().saudeRegistros).map(r => [r.id, r.problemas])), [['outra', ['joelho']]]);
});

test('arquivos: na pasta da conta, no espaço saude, nome sorteado; PDF grande recusado; saem junto com a conta', async () => {
  const guardados = new Map();
  const cliente = { storage: { from: balde => {
    assert.equal(balde, 'saude');
    return {
      upload: async (caminho, _conteudo, opcoes) => { guardados.set(caminho, opcoes.contentType); return { error: null }; },
      createSignedUrl: async (caminho, segundos) => ({ data: { signedUrl: `https://servidor/${caminho}?s=${segundos}` } }),
      remove: async caminhos => { caminhos.forEach(item => guardados.delete(item)); return { data: caminhos, error: null }; },
      list: async pasta => ({ data: [...guardados.keys()].filter(item => item.startsWith(`${pasta}/`)).map(item => ({ name: item.slice(pasta.length + 1) })), error: null }),
    };
  } } };
  const pdf = await lib.enviarArquivo(cliente, 'u1', new Blob(['%PDF']), 'pdf');
  const foto = await lib.enviarArquivo(cliente, 'u1', new Blob(['x']), 'foto');
  assert.match(pdf, /^arquivo:u1\/[0-9a-f-]+\.pdf$/);
  assert.match(foto, /^arquivo:u1\/[0-9a-f-]+\.jpg$/);
  assert.deepEqual([...guardados.values()].sort(), ['application/pdf', 'image/jpeg']);
  assert.deepEqual([lib.tipoDoArquivo(pdf), lib.tipoDoArquivo(foto)], ['pdf', 'foto']);
  assert.match(await lib.urlDoArquivo(cliente, pdf), /^https:\/\/servidor\/u1\/.+\.pdf\?s=600$/);
  assert.equal(await lib.urlDoArquivo(cliente, 'foto:u1/capa.jpg'), null, 'só abre arquivo da Enfermaria');
  const grande = new File([new Uint8Array(lib.BYTES_DO_ARQUIVO + 1)], 'laudo.pdf', { type: 'application/pdf' });
  await assert.rejects(lib.prepararArquivo(grande), /5 MB/);
  const pequeno = new File(['%PDF'], 'laudo.pdf', { type: 'application/pdf' });
  assert.equal((await lib.prepararArquivo(pequeno)).tipo, 'pdf');
  await assert.rejects(lib.prepararArquivo(new File(['x'], 'nota.txt', { type: 'text/plain' })), /foto ou um PDF/);
  await lib.apagarArquivos(cliente, [pdf, 'foto:u1/capa.jpg']);
  assert.equal(guardados.size, 1);
  await lib.apagarArquivosDaSaudeDaConta(cliente, 'u1');
  assert.equal(guardados.size, 0);
});

const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: (name, args) => (async () => {
    try {
      const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
      const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
      return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
    } catch (error) { return { data: null, error: { message: error.message } }; }
  })(),
});

test('parte ausente: marca dali para a ponta do mesmo lado; o coto continua; vale a marca mais perto do tronco', () => {
  const f = fixture(), s = () => f.core.getState();
  const antes = xp(s);
  s().guardarParteDoCorpo({ parte: 'joelho', lado: 'esquerdo' }, { ausente: 'sem', desde: '2020-05' });
  const mapa = () => lib.ausencias(s().saudeItens);
  assert.deepEqual([...mapa().keys()].sort(), ['joelho:esquerdo', 'perna:esquerdo', 'tornozelo-pe:esquerdo']);
  assert.equal(lib.ausenciaDe(mapa(), { parte: 'joelho', lado: 'direito' }), undefined, 'o outro lado não muda');
  assert.equal(lib.faltaDepoisDe(mapa(), { parte: 'coxa', lado: 'esquerdo' })?.comeca.parte, 'joelho', 'a coxa é o coto');
  assert.equal(lib.faltaDepoisDe(mapa(), { parte: 'coxa', lado: 'direito' }), undefined);
  assert.equal(lib.nomeDaAusencia({ comeca: { parte: 'joelho', lado: 'esquerdo' } }), 'Perna esquerda a partir do joelho');
  assert.equal(lib.nomeDaAusencia({ comeca: { parte: 'ombro', lado: 'direito' } }), 'Braço direito inteiro');
  assert.equal(lib.nomeDaAusencia({ comeca: { parte: 'punho-mao', lado: 'direito' } }), 'Punho e mão direitos');
  assert.equal(lib.nomeDaAusencia({ comeca: { parte: 'coxa', lado: 'direito' } }), 'Perna direita a partir da coxa');
  s().guardarParteDoCorpo({ parte: 'tornozelo-pe', lado: 'esquerdo' }, { ausente: 'protese' });
  assert.equal(mapa().get('tornozelo-pe:esquerdo').comeca.parte, 'joelho', 'vale a marca mais perto do tronco');
  s().guardarParteDoCorpo({ parte: 'coxa', lado: 'esquerdo' }, { ausente: 'protese' });
  assert.equal(mapa().get('tornozelo-pe:esquerdo').como, 'protese');
  assert.equal(mapa().get('coxa:esquerdo').como, 'protese');
  s().guardarParteDoCorpo({ parte: 'coxa', lado: 'esquerdo' }, {});
  s().guardarParteDoCorpo({ parte: 'tornozelo-pe', lado: 'esquerdo' }, {});
  assert.equal(s().saudeItens.length, 1, 'sem falta, órgão nem nota, o registro sai');
  assert.equal(s().saudeItens[0].id, 'parte:joelho:esquerdo', 'id previsível: dois aparelhos não criam dois');
  s().guardarParteDoCorpo({ parte: 'joelho' }, { ausente: 'sem' });
  s().guardarParteDoCorpo({ parte: 'peito' }, { ausente: 'sem' });
  assert.equal(s().saudeItens.length, 1, 'sem lado ou fora dos membros não marca falta');
  assert.equal(xp(s), antes, 'nada disto paga');
});

test('órgãos retirados: só os da parte, sem repetir, com mês; a nota segura o registro', () => {
  const f = fixture(), s = () => f.core.getState();
  s().guardarParteDoCorpo({ parte: 'barriga' }, { orgaos: [{ id: 'vesicula', desde: '2022-03' }, { id: 'vesicula' }, { id: 'utero' }, { id: 'apendice', desde: 'ontem' }] });
  assert.deepEqual(plain(s().saudeItens), [{ id: 'parte:barriga', kind: 'parte', parte: 'barriga', orgaos: [{ id: 'vesicula', desde: '2022-03' }, { id: 'apendice' }] }]);
  assert.deepEqual(lib.resumoDoCorpo(s().saudeItens).map(l => l.texto), ['Vesícula retirada', 'Apêndice retirado']);
  s().guardarParteDoCorpo({ parte: 'barriga' }, { nota: '  cicatriz  ' });
  assert.deepEqual(plain(s().saudeItens), [{ id: 'parte:barriga', kind: 'parte', parte: 'barriga', nota: 'cicatriz' }]);
  for (const orgao of lib.ORGAOS) assert.ok(lib.parte(orgao.parte), orgao.id);
  assert.deepEqual(['utero', 'amigdalas', 'tireoide'].map(lib.orgaoRetirado), ['Útero retirado', 'Amígdalas retiradas', 'Tireoide retirada']);
});

test('catálogo da fase 3: toda parte tem nomes comuns (até 10, sem repetir) e os membros seguem a ordem do corpo', () => {
  for (const parte of lib.PARTES) {
    const nomes = lib.COMUNS[parte.id] ?? [];
    assert.ok(nomes.length >= 2 && nomes.length <= 10, `${parte.id}: ${nomes.length}`);
    assert.equal(new Set(nomes).size, nomes.length, parte.id);
  }
  assert.deepEqual(lib.depoisDe('joelho'), ['perna', 'tornozelo-pe']);
  assert.equal(lib.antesDe('ombro'), undefined);
  assert.equal(lib.antesDe('cotovelo'), 'braco');
  assert.ok(lib.ESTRUTURAS.some(e => e.id === 'nao_sei'), '"não sei" é uma resposta');
  for (const membro of Object.values(lib.MEMBROS)) for (const id of membro) assert.ok(lib.parte(id)?.concorda, id);
});

test('linha do tempo e resumo para o médico: só o que aconteceu, sem anotações, dentro do período', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const dia = n => lib.somarDias(hoje, n);
  s().guardarItemDaEnfermaria(problema('hernia', { parte: 'coluna-lombar' }, { nome: 'Hérnia de disco', estrutura: 'nervo', desde: '2025-03', afeta: [{ parte: 'perna', lado: 'esquerdo' }] }));
  s().guardarItemDaEnfermaria(problema('gripe', { parte: 'corpo-todo' }, { nome: 'Gripe', situacao: 'resolvido' }));
  s().guardarItemDaEnfermaria({ id: 'dra', kind: 'profissional', nome: 'Dra. Ana', especialidade: 'ortopedia' });
  s().guardarAtendimento(atendimento('c1', { titulo: 'Ortopedista', dia: dia(-10), especialidade: 'ortopedia', profissionalId: 'dra', problemas: ['hernia'], situacao: 'aconteceu' }));
  s().guardarAtendimento(atendimento('velha', { dia: dia(-400), problemas: ['hernia'], situacao: 'aconteceu' }));
  s().guardarAtendimento(atendimento('vem', { dia: dia(5), problemas: ['hernia'] }));
  s().guardarAtendimento(atendimento('rm', { tipo: 'exame', exame: 'Ressonância lombar', dia: dia(-20), problemas: ['hernia'], situacao: 'aconteceu' }));
  s().guardarResultadoDoExame('rm', { resultado: 'Protrusão L4-L5\nsem compressão', resultadoEm: dia(-15) });
  s().guardarReceita({ id: 'r', kind: 'receita', dia: dia(-10), validade: dia(20), profissionalId: 'dra', problemas: ['hernia'], itensDaBotica: [] });
  s().guardarReceita({ id: 'r-velha', kind: 'receita', dia: dia(-200), validade: dia(-100), problemas: ['hernia'], itensDaBotica: [] });
  s().guardarNotaDaEnfermaria({ id: 'n', kind: 'nota', problemaId: 'hernia', dia: dia(-3), texto: 'dor forte ao acordar\nsegunda linha' });
  s().guardarParteDoCorpo({ parte: 'barriga' }, { orgaos: [{ id: 'vesicula', desde: '2022-03' }] });

  const estado = () => ({ itens: s().saudeItens, registros: s().saudeRegistros, tasks: s().tasks, habits: s().habits });
  const linha = lib.linhaDoTempo(estado(), 'hernia');
  assert.deepEqual(linha.map(p => p.tipo), ['nota', 'atendimento', 'receita', 'resultado', 'atendimento', 'receita', 'atendimento', 'comecou']);
  assert.equal(linha[0].texto, 'dor forte ao acordar');
  assert.ok(!linha.some(p => p.abre?.id === 'vem'), 'o marcado não entra');
  assert.equal(linha[1].texto, 'Ortopedista · Ortopedia e traumatologia, Dra. Ana');

  const texto = lib.resumoParaMedico(estado(), hoje, { meses: 12, corpo: true });
  assert.match(texto, /PROBLEMAS EM ABERTO\n- Hérnia de disco \(Coluna lombar, nervo; afeta perna esquerda\) · ativo · desde 03\/2025/);
  assert.doesNotMatch(texto, /Gripe/, 'resolvido fica de fora');
  assert.match(texto, /CORPO\n- Vesícula retirada \(03\/2022\)/);
  assert.match(texto, /ATENDIMENTOS NO ÚLTIMO ANO\n- .* · Ortopedista · Ortopedia e traumatologia, Dra\. Ana · Hérnia de disco\n\n/);
  assert.match(texto, /EXAMES NO ÚLTIMO ANO\n- .* · Ressonância lombar · resultado de .*\n    Protrusão L4-L5\n    sem compressão/);
  assert.match(texto, /RECEITAS EM VALIDADE\n- .* · Dra\. Ana · Hérnia de disco · vale até/);
  assert.doesNotMatch(texto, /dor forte/, 'as anotações são da pessoa');
  assert.doesNotMatch(texto, /· Consulta ·/, 'a consulta de 400 dias atrás fica fora do último ano');
  assert.doesNotMatch(lib.resumoParaMedico(estado(), hoje, { meses: 12, corpo: false }), /CORPO/);
  assert.match(lib.resumoParaMedico(estado(), hoje, { meses: 6, corpo: false, remedios: 'Lista de remédios\n- Dipirona' }), /ÚLTIMOS 6 MESES[\s\S]*Lista de remédios\n- Dipirona$/);
  assert.match(lib.resumoParaMedico({ itens: [], registros: [], tasks: [], habits: [] }, hoje, { meses: 12, corpo: true }), /Nada registrado ainda\.$/);
});

test('lembrete no Treinos: pelos músculos principais, pelo lugar e pelo que o problema afeta; sem o nome do problema', () => {
  const supino = { primaryMuscles: ['chest'], muscleDistribution: [{ muscleId: 'chest', percentage: 60 }, { muscleId: 'triceps', percentage: 25 }, { muscleId: 'shoulders', percentage: 15 }] };
  const agachamento = { muscleDistribution: [{ muscleId: 'quadriceps', percentage: 50 }, { muscleId: 'glutes', percentage: 30 }, { muscleId: 'core', percentage: 20 }] };
  assert.deepEqual(lib.musculosDoExercicio(supino), ['sternal_chest'], 'os primários valem antes da distribuição; o peito antigo vira o esternal (ADR-021)');
  assert.deepEqual(lib.musculosDoExercicio(agachamento), ['quadriceps', 'glutes'], 'sem primários: fatias de 25% ou mais');
  assert.deepEqual(lib.musculosDoExercicio({ ...supino, muscleDistributionOverride: [{ muscleId: 'shoulders', percentage: 70 }] }), ['front_delts'], 'o ajuste da pessoa vale antes; o ombro antigo vira o deltoide anterior');

  const ombro = problema('ombro', { parte: 'ombro', lado: 'direito' });
  const hernia = problema('hernia', { parte: 'coluna-lombar' }, { situacao: 'investigando', afeta: [{ parte: 'perna', lado: 'esquerdo' }] });
  const acne = problema('acne', { parte: 'pele' });
  const joelho = problema('joelho', { parte: 'joelho', lado: 'esquerdo' }, { situacao: 'acompanhando' });
  const velho = problema('velho', { parte: 'coxa', lado: 'direito' }, { situacao: 'resolvido' });
  const todos = [ombro, hernia, acne, joelho, velho];

  const doSupino = lib.lembreteDoTreino(todos, [supino], 'strength');
  assert.deepEqual(plain(doSupino), { locais: [{ parte: 'ombro', lado: 'direito' }], problemas: ['ombro'] }, 'o peito usa o ombro; tríceps de 25% sem ser primário não conta');
  assert.equal(lib.ondeLembrar(doSupino.locais), 'no ombro direito');

  const doAgachamento = lib.lembreteDoTreino(todos, [agachamento], 'strength');
  assert.deepEqual(plain(doAgachamento.locais), [{ parte: 'coluna-lombar' }], 'glúteo usa a lombar; investigando lembra; acompanhando e resolvido não');

  const corrida = lib.lembreteDoTreino(todos, [{}], 'running');
  assert.deepEqual(plain(corrida.locais), [{ parte: 'coluna-lombar' }, { parte: 'perna', lado: 'esquerdo' }], 'sem músculos, a corrida usa as pernas e a lombar; o que a hérnia afeta também lembra');
  assert.equal(lib.ondeLembrar(corrida.locais), 'na coluna lombar e na perna esquerda');
  assert.equal(lib.lembreteDoTreino(todos, [{}], 'yoga'), null, 'sem músculos e sem modalidade conhecida, não lembra');
  assert.equal(lib.lembreteDoTreino([acne], [supino, agachamento], 'strength'), null, 'pele não é usada por músculo');

  assert.equal(lib.ondeLembrar([{ parte: 'punho-mao', lado: 'direito' }, { parte: 'costas' }, { parte: 'joelho', lado: 'esquerdo' }]), 'no punho e mão direitos, nas costas e no joelho esquerdo');
  assert.notEqual(lib.marcaDoLembrete(doSupino), lib.marcaDoLembrete(corrida), 'um lugar novo traz o lembrete de volta');
  for (const [parte, musculos] of Object.entries(lib.MUSCULOS_DA_PARTE)) {
    assert.ok(lib.parte(parte), parte);
    assert.ok(musculos.length > 0, parte);
  }
});

test('sem pagar duas vezes: ligar a consulta ao encargo que já existia; "Fui" paga uma vez; apagar devolve o encargo', () => {
  const f = fixture(), s = () => f.core.getState(), hoje = diaDeHoje();
  const dentista = s().addTask({ title: 'Dentista', dueDate: hoje });
  s().addTask({ title: 'Mercado', dueDate: lib.somarDias(hoje, 1) });
  const doTreino = s().addTask({ title: 'Treino', dueDate: hoje });
  s().updateTask(doTreino.id, { sourceModule: 'modulo_treino' });
  assert.deepEqual(lib.encargosParaLigar(s().tasks, hoje).map(t => t.title), ['Dentista'], 'só os da pessoa, do mesmo dia, fora de módulos');
  assert.deepEqual(lib.encargosParaLigar(s().tasks, undefined), []);

  const antes = xp(s), quantos = s().tasks.length;
  const salvo = s().guardarAtendimento(atendimento('c1', { dia: hoje, especialidade: 'odontologia' }), undefined, dentista.id);
  assert.equal(s().tasks.length, quantos, 'nenhum encargo novo');
  assert.deepEqual([salvo.encargoId, salvo.encargoDaPessoa, salvo.titulo], [dentista.id, true, 'Dentista'], 'sem título, fica o do encargo');
  const ligado = () => s().tasks.find(t => t.id === dentista.id);
  assert.deepEqual([ligado().sourceModule, ligado().sourceRefId, ligado().title, ligado().subareaId], ['modulo_enfermaria', 'c1', 'Dentista', 'sub-saude-fisica-bucal'], 'sem área, recebe a da Enfermaria');
  s().responderAtendimento('c1', 'fui');
  const pago = xp(s);
  assert.ok(pago > antes, 'Fui conclui o encargo que já existia');
  s().voltarAtendimento('c1');
  assert.equal(xp(s), antes);
  s().apagarAtendimentoDaEnfermaria('c1');
  assert.ok(ligado(), 'o encargo da pessoa não é apagado');
  assert.deepEqual([ligado().sourceModule, ligado().sourceRefId], [undefined, undefined], 'volta a ser só dela');
  assert.equal(s().guardarAtendimento(atendimento('c2', { dia: hoje }), undefined, doTreino.id).encargoId === doTreino.id, false, 'não liga a encargo de outro módulo');
});

test('tratamento do problema: itens da Botica direto ou pela receita, ciclos da pessoa; sem os que sumiram ou encerraram', () => {
  const hoje = '2026-12-18';
  const botica = [{ id: 'b1', nome: 'Dipirona' }, { id: 'b2', nome: 'Gelo', arquivado: true }, { id: 'b3', nome: 'Anti-inflamatório' }];
  const habits = [{ id: 'h1', title: 'Alongar ombro', parentId: null, recurrenceConfig: {} }, { id: 'h2', title: 'Velho', parentId: null, recurrenceConfig: { until: '2026-01-01' } }];
  const registros = [
    { id: 'r1', kind: 'receita', dia: '2026-12-10', problemas: ['p'], itensDaBotica: ['b3', 'b1'] },
    { id: 'r2', kind: 'receita', dia: '2026-12-01', problemas: ['outro'], itensDaBotica: ['b9'] },
  ];
  const t = lib.tratamentoDoProblema({ id: 'p', itensDaBotica: ['b1', 'b2', 'sumiu'], ciclos: ['h1', 'h2', 'h9'] }, registros, botica, habits, hoje);
  assert.deepEqual(t.elixires, [{ id: 'b1', nome: 'Dipirona', receita: undefined }, { id: 'b3', nome: 'Anti-inflamatório', receita: '2026-12-10' }]);
  assert.deepEqual(t.ciclos, [{ id: 'h1', titulo: 'Alongar ombro' }]);
  assert.deepEqual(lib.tratamentoDoProblema({ id: 'x' }, registros, botica, habits, hoje), { elixires: [], ciclos: [] });
});

test('dois aparelhos: problemas, atendimentos, dias do ciclo e notas vão e voltam, e apagar tudo também', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho(), hoje = diaDeHoje();
  celular.s().guardarItemDaEnfermaria(problema('hernia', { parte: 'coluna-lombar' }, { afeta: [{ parte: 'perna', lado: 'esquerdo' }], desde: '2025-03' }));
  celular.s().guardarItemDaEnfermaria({ id: 'dra', kind: 'profissional', nome: 'Dra. Ana', especialidade: 'ortopedia' });
  celular.s().guardarAtendimento(atendimento('fisio', { tipo: 'sessao', dia: hoje, repete: true, problemas: ['hernia'] }), { type: 'WEEKLY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } });
  celular.s().responderAtendimento('fisio', 'cancelado', hoje);
  celular.s().guardarNotaDaEnfermaria({ id: 'n', kind: 'nota', problemaId: 'hernia', dia: hoje, texto: 'melhorou' });
  celular.s().guardarSessao('fisio', { dia: hoje, ficou: 'menos rígido', combinado: 'alongar' });
  celular.s().anotarParaLevar('fisio', 'dói ao subir escada');
  celular.s().guardarReceita({ id: 'r', kind: 'receita', dia: hoje, problemas: ['hernia'], itensDaBotica: ['b1'], arquivos: ['arquivo:u/1.pdf'] });
  celular.s().guardarParteDoCorpo({ parte: 'joelho', lado: 'esquerdo' }, { ausente: 'protese', desde: '2019' });
  await celular.sync(); await note.sync();
  assert.deepEqual(plain(note.s().saudeItens), plain(celular.s().saudeItens));
  assert.deepEqual(plain(note.s().saudeRegistros), plain(celular.s().saudeRegistros));
  assert.equal(lib.diaCancelado(note.s().saudeRegistros, 'fisio', hoje), true);
  assert.equal(lib.ausencias(note.s().saudeItens).get('tornozelo-pe:esquerdo')?.como, 'protese', 'a prótese chega no outro aparelho');
  const itens = (await db.query('select kind from progress_sync.health_items where user_id = $1 order by kind', [userId])).rows.map(r => r.kind);
  assert.deepEqual(itens, ['parte', 'problema', 'profissional']);
  const linhas = (await db.query('select kind from progress_sync.health_records where user_id = $1 order by kind', [userId])).rows.map(r => r.kind);
  assert.deepEqual(linhas, ['atendimento', 'atendimento', 'nota', 'nota', 'nota', 'receita']);
  assert.deepEqual(note.s().apagarTudoDaEnfermaria(), ['arquivo:u/1.pdf'], 'apagar tudo devolve os arquivos para sair do servidor');
  await note.sync(); await celular.sync();
  assert.deepEqual([celular.s().saudeItens.length, celular.s().saudeRegistros.length], [0, 0]);
});

test('editar pelo formulário não apaga o que ele não mostra: tratamento do problema, resultado do exame e o encargo da pessoa', () => {
  const f = fixture(), s = () => f.core.getState();
  // O formulário manda só os campos dele; o que falta na lista continua, e o que vem vazio (`undefined`) sai.
  s().guardarItemDaEnfermaria(problema('dor', { parte: 'ombro', lado: 'direito' }, { itensDaBotica: ['remedio'], ciclos: ['alongar'], desde: '2025' }));
  s().guardarItemDaEnfermaria({ ...problema('dor', { parte: 'ombro', lado: 'direito' }), nome: 'Dor no ombro', desde: undefined });
  const depois = s().saudeItens.find(p => p.id === 'dor');
  assert.equal(depois.nome, 'Dor no ombro');
  assert.deepEqual([depois.itensDaBotica, depois.ciclos], [['remedio'], ['alongar']], 'o tratamento fica');
  assert.equal('desde' in depois, false, 'o que a pessoa esvaziou sai');
  s().guardarItemDaEnfermaria({ ...depois, itensDaBotica: undefined });
  assert.equal('itensDaBotica' in s().saudeItens.find(p => p.id === 'dor'), false, 'desligar o remédio continua valendo');

  const dia = diaDeHoje();
  const exame = s().guardarAtendimento(atendimento('sangue', { tipo: 'exame', situacao: 'aconteceu', dia, exame: 'Sangue' }));
  s().guardarResultadoDoExame('sangue', { resultado: 'Tudo anotado', resultadoEm: dia });
  s().arquivosDoRegistro('sangue', ['arquivo:c/1.jpg']);
  s().guardarAtendimento(atendimento('sangue', { tipo: 'exame', situacao: 'aconteceu', dia, exame: 'Sangue e ferro', encargoId: exame.encargoId }));
  const editado = s().saudeRegistros.find(r => r.id === 'sangue');
  assert.deepEqual([editado.exame, editado.resultado, editado.resultadoEm, editado.arquivos], ['Sangue e ferro', 'Tudo anotado', dia, ['arquivo:c/1.jpg']]);

  const meu = s().addTask({ title: 'Dentista', dueDate: dia, areaId: 'area-saude-fisica' });
  s().guardarAtendimento(atendimento('ida', { dia }), undefined, meu.id);
  s().guardarAtendimento(atendimento('ida', { dia, dito: 'voltar em março', encargoId: meu.id }));
  s().apagarAtendimentoDaEnfermaria('ida');
  assert.ok(s().tasks.some(t => t.id === meu.id), 'o encargo era da pessoa: editar o atendimento não o torna do app');
});
