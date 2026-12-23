import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Arcádia (ADR-025), fase 1: a semana, a fila, o ciclo opcional, o recado de 14 dias, dois aparelhos e nenhum ponto fora do ciclo.
const out = await build({ stdin: { contents: `export * from './src/lib/arcadia/regras'; export * from './src/lib/arcadia/tipos';
  export { recadosDaArcadia } from './src/lib/recados/fontes/arcadia'; export { MODULOS_DE_RECADO } from './src/lib/recados/tipos';
  export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const chave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoje = () => chave(new Date());
const ha = dias => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - dias); return chave(d); };
const lazer = (id, dia, extra = {}) => ({ id, kind: 'momento', dia, subarea: 'sub-lazer-jogos', ...extra });
const role = (id, dia, extra = {}) => ({ id, kind: 'momento', tipo: 'role', situacao: 'aconteceu', dia, pessoas: ['Bia'], ...extra });
const turno = (id, dia, horas) => ({ id, oficioId: 'o1', dia, entrada: new Date(`${dia}T09:00:00`).toISOString(), saida: new Date(new Date(`${dia}T09:00:00`).getTime() + horas * 3600000).toISOString(), pausas: [], origem: 'ponto' });
const noite = (id, dia, minutos) => ({ id, tipo: 'noite', dia, inicio: '', fim: '', minutos, metaMinutos: 480, origem: 'manual', idExterno: null, qualidade: null });
const semana = (extra, dia = '2026-12-17') => lib.semanaDaArcadia({ registros: [], momentosDoLacos: [], turnos: [], noites: [], ...extra }, dia); // uma quinta

test('a área Lazer fica em Água, com as seis subáreas do módulo', () => {
  const area = lib.AREAS_WITH_SUBAREAS.find(item => item.id === lib.AREA_LAZER);
  assert.equal(area.elementId, 'agua');
  assert.deepEqual(area.subareas.map(item => [item.id, item.name]), lib.SUBAREAS_DO_LAZER.map(item => [item.id, item.nome]));
  for (const tipo of lib.TIPOS_DA_FILA) assert.ok(area.subareas.some(item => item.id === tipo.subarea), tipo.id);
});

test('a semana: registro sem duração conta como dia e não como hora; rolê do Laços conta como dia', () => {
  const s = semana({
    registros: [lazer('1', '2026-12-14', { minutos: 90 }), lazer('2', '2026-12-14', { minutos: 30 }), lazer('3', '2026-12-15'), lazer('velho', '2026-12-13', { minutos: 600 })],
    momentosDoLacos: [role('r1', '2026-12-16'), role('r2', '2026-12-17', { situacao: 'combinado' }), role('r3', '2026-12-17', { tipo: 'ligacao' })],
  });
  assert.deepEqual([s.de, s.ate, s.diasComLazer, s.lazer], ['2026-12-14', '2026-12-20', 3, 120]);
  assert.deepEqual(s.dias.map(d => d.lazer), [true, true, true, false, false, false, false]);
  assert.deepEqual(s.dias.map(d => d.futuro), [false, false, false, false, true, true, true]);
});

test('a semana só tem a linha do que foi registrado: sem Ofício não há trabalho, sem Repouso não há sono', () => {
  const vazia = semana({});
  assert.deepEqual([vazia.diasComLazer, vazia.lazer, vazia.trabalho, vazia.sono], [0, null, null, null]);
  const cheia = semana({
    turnos: [turno('t1', '2026-12-14', 8), turno('t2', '2026-12-15', 6), turno('t0', '2026-12-10', 9)],
    noites: [noite('n1', '2026-12-14', 420), noite('n2', '2026-12-15', 480), { ...noite('n3', '2026-12-15', 60), tipo: 'cochilo' }],
  });
  assert.deepEqual([cheia.trabalho, cheia.sono], [14 * 60, 450]);
  assert.deepEqual([45, 60, 150, 125].map(lib.horas), ['45 min', '1 h', '2 h 30', '2 h 05']);
});

test('registrar e a fila não mexem em XP, Prana, encargos ou ciclos', () => {
  const f = fixture(), s = () => f.core.getState();
  const resto = () => { const salvo = plain(f.core.persist.getOptions().partialize(s())); delete salvo.arcadiaItens; delete salvo.arcadiaRegistros; return salvo; };
  const antes = resto();
  const filme = s().guardarNaFila({ titulo: 'Filme', tipo: 'filme' });
  const momento = s().guardarLazer({ dia: hoje(), subarea: 'sub-lazer-telas', minutos: 600, filaId: filme.id }, 'feito');
  s().guardarLazer({ ...momento, minutos: 30 });
  s().apagarLazer(momento.id);
  s().apagarTudoDaArcadia();
  assert.deepEqual(resto(), antes);
});

test('a fila: o registro acerta a situação, e apagar o item só solta os momentos dele', () => {
  const f = fixture(), s = () => f.core.getState();
  const jogo = s().guardarNaFila({ titulo: '  Jogo  ', tipo: 'jogo' });
  assert.deepEqual([jogo.titulo, jogo.situacao, jogo.cadastro], ['Jogo', 'quero', hoje()]);
  const m = s().guardarLazer({ dia: hoje(), subarea: 'sub-lazer-jogos', titulo: ' ', filaId: jogo.id }, 'andamento');
  assert.equal('titulo' in m, false);
  assert.equal(s().arcadiaItens[0].situacao, 'andamento');
  s().guardarNaFila({ id: jogo.id, titulo: 'Outro nome', tipo: 'jogo' });
  assert.deepEqual([s().arcadiaItens.length, s().arcadiaItens[0].titulo, s().arcadiaItens[0].situacao], [1, 'Outro nome', 'andamento']);
  s().apagarDaFila(jogo.id);
  assert.deepEqual([s().arcadiaItens.length, s().arcadiaRegistros.length, 'filaId' in s().arcadiaRegistros[0]], [0, 1, false]);
});

test('entradas recusadas: dia futuro, duração fora da faixa, subárea desconhecida e item sem nome', () => {
  const f = fixture(), s = () => f.core.getState(), base = { dia: hoje(), subarea: 'sub-lazer-ocio' };
  for (const ruim of [{ ...base, dia: ha(-1) }, { ...base, dia: '' }, { ...base, minutos: 0 }, { ...base, minutos: 1441 }, { ...base, minutos: 1.5 }, { ...base, subarea: 'sub-outra' }]) assert.throws(() => s().guardarLazer(ruim));
  assert.throws(() => s().guardarNaFila({ titulo: '   ', tipo: 'filme' }));
  assert.deepEqual([s().arcadiaRegistros.length, s().arcadiaItens.length], [0, 0]);
});

test('ciclo: sem registro não marca; o primeiro da semana conclui com 5, o segundo não soma, a duração não muda, e apagar o único desfaz', () => {
  const f = fixture(), s = () => f.core.getState(), ciclo = () => s().habits.find(h => h.sourceModule === 'modulo_arcadia');
  s().colocarArcadiaNosCiclos();
  assert.deepEqual([ciclo().title, ciclo().recurrenceType, ciclo().recurrenceConfig.per, ciclo().areaId, ciclo().elementId, ciclo().baseValue], ['Tirar um tempo pra mim', 'PERIOD', 'week', 'area-lazer', 'agua', 5]);
  s().completeHabit(ciclo().id, 0, new Date());
  assert.equal(ciclo().completions.length, 0);
  const a = s().guardarLazer({ dia: hoje(), subarea: 'sub-lazer-jogos', minutos: 1440 });
  const b = s().guardarLazer({ dia: hoje(), subarea: 'sub-lazer-ocio' });
  assert.deepEqual(ciclo().completions.map(c => c.xpAwarded), [5]);
  s().apagarLazer(a.id);
  assert.equal(ciclo().completions.length, 1);
  s().apagarLazer(b.id);
  assert.equal(ciclo().completions.length, 0);
});

test('ciclo: rolê do Laços não o conclui, semana antiga também não, e fora dos Ciclos nada é pago', () => {
  const f = fixture(), s = () => f.core.getState(), ciclo = () => s().habits.find(h => h.sourceModule === 'modulo_arcadia');
  s().colocarArcadiaNosCiclos();
  s().guardarMomentoDoLacos(role('r1', hoje()));
  s().guardarLazer({ dia: ha(21), subarea: 'sub-lazer-jogos' });
  assert.equal(ciclo().completions.length, 0);
  s().tirarArcadiaDosCiclos();
  s().guardarLazer({ dia: hoje(), subarea: 'sub-lazer-jogos' });
  assert.equal(ciclo().completions.length, 0);
  s().colocarArcadiaNosCiclos();
  assert.equal(s().habits.filter(h => h.sourceModule === 'modulo_arcadia').length, 1);
  assert.equal(ciclo().completions.length, 1);
});

test('recado: 14 dias sem lazer, só para quem usa; rolê do Laços zera a conta; sem títulos', () => {
  const agora = new Date(2026, 11, 22, 12), vazio = { tasks: [], habits: [], lacosMomentos: [], arcadiaItens: [], arcadiaRegistros: [] };
  const recado = extra => lib.recadosDaArcadia({ ...vazio, ...extra }, agora, { nomes: true });
  assert.ok(lib.MODULOS_DE_RECADO.some(item => item.id === 'arcadia'));
  assert.deepEqual(recado({}), []);
  assert.deepEqual(recado({ lacosMomentos: [role('r', '2026-10-01')] }), []);
  assert.deepEqual(recado({ arcadiaRegistros: [lazer('1', '2026-12-09')] }), []);
  const [r] = recado({ arcadiaRegistros: [lazer('1', '2026-12-08', { titulo: 'Segredo' })] });
  assert.deepEqual([r.titulo, r.tipo, r.acao.rota], ['Faz 2 semanas sem lazer registrado', 'convite', '/arcadia']);
  assert.doesNotMatch(JSON.stringify(r), /Segredo/);
  assert.deepEqual(recado({ arcadiaRegistros: [lazer('1', '2026-12-01')], lacosMomentos: [role('r', '2026-12-20')] }), []);
  // Só a fila: conta a partir de quando a pessoa começou a usar.
  const fila = cadastro => [{ id: 'f', kind: 'fila', titulo: 'x', tipo: 'filme', situacao: 'quero', cadastro }];
  assert.deepEqual(recado({ arcadiaItens: fila('2026-12-20') }), []);
  assert.equal(recado({ arcadiaItens: fila('2026-12-01') }).length, 1);
});

test('o ciclo aparece na lista da semana com o nome do módulo', async () => {
  const saida = await build({ stdin: { contents: `export { linhasDoPeriodo } from './src/components/temporal/ListaDoPeriodo'; export { periodOf } from './src/lib/temporal/periodo';`, resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', loader: { '.css': 'empty' }, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const m = { exports: {} };
  const { createRequire } = await import('node:module');
  new Function('module', 'exports', 'require', saida.outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
  const f = fixture(), s = () => f.core.getState();
  s().colocarArcadiaNosCiclos();
  const linhas = m.exports.linhasDoPeriodo(s().tasks, plain(s().habits), m.exports.periodOf('week', hoje()), hoje());
  assert.deepEqual(linhas.map(l => [l.titulo, l.feito, l.meta.startsWith('Arcádia')]), [['Tirar um tempo pra mim', false, true]]);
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

test('dois aparelhos: a fila, os tetos e os momentos vão e voltam, e apagar tudo também', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  const serie = celular.s().guardarNaFila({ titulo: 'Série', tipo: 'serie' });
  celular.s().guardarLazer({ dia: hoje(), subarea: 'sub-lazer-telas', minutos: 60, nota: 'primeiro episódio', filaId: serie.id }, 'andamento');
  celular.s().guardarTeto({ subarea: 'sub-lazer-telas', por: 'registros', limite: 3 });
  note.s().guardarTeto({ subarea: 'sub-lazer-telas', por: 'registros', limite: 3 });
  await celular.sync(); await note.sync(); await celular.sync();
  assert.equal(note.s().arcadiaItens[0].situacao, 'andamento');
  assert.deepEqual(note.s().arcadiaItens.map(item => item.id).sort(), [serie.id, 'teto-sub-lazer-telas'].sort(), 'o mesmo teto criado nos dois fica um só');
  assert.deepEqual(plain(note.s().arcadiaItens), plain(celular.s().arcadiaItens));
  assert.deepEqual(plain(note.s().arcadiaRegistros), plain(celular.s().arcadiaRegistros));
  note.s().apagarTudoDaArcadia();
  await note.sync(); await celular.sync();
  assert.deepEqual([celular.s().arcadiaItens.length, celular.s().arcadiaRegistros.length], [0, 0]);
});
