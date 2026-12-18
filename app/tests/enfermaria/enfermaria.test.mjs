import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Enfermaria (ADR-020), fase 1: o corpo e os lados, o que vale numa parte, os retornos, o que paga e o que não paga,
// o dia cancelado fora dos marcos, o que apagar leva junto e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/corpo'; export * from './src/lib/enfermaria/regras';
  export * from './src/lib/enfermaria/tipos'; export * from './src/lib/enfermaria/desenho'; export { collectLedger } from './src/lib/domain/ledger';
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
  assert.equal(lib.areaDoAtendimento(atendimento('a', { especialidade: 'psicologia' }), []).areaId, 'area-emocoes');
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

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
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
  await celular.sync(); await note.sync();
  assert.deepEqual(plain(note.s().saudeItens), plain(celular.s().saudeItens));
  assert.deepEqual(plain(note.s().saudeRegistros), plain(celular.s().saudeRegistros));
  assert.equal(lib.diaCancelado(note.s().saudeRegistros, 'fisio', hoje), true);
  const linhas = (await db.query('select kind from progress_sync.health_records where user_id = $1 order by kind', [userId])).rows.map(r => r.kind);
  assert.deepEqual(linhas, ['atendimento', 'atendimento', 'nota']);
  note.s().apagarTudoDaEnfermaria();
  await note.sync(); await celular.sync();
  assert.deepEqual([celular.s().saudeItens.length, celular.s().saudeRegistros.length], [0, 0]);
});
