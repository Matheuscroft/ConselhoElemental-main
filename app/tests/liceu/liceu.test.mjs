import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Liceu (ADR-018), fase 1: os pontos, a grade com recesso e feriado, as três marcações e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/liceu/pontos'; export * from './src/lib/liceu/grade'; export * from './src/lib/liceu/tipos';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { collectLedger, xpByElement } from './src/lib/domain/ledger'; export { recordedShares } from './src/lib/cycles/area-split';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);

// Uma quarta-feira comum, no passado: os testes não dependem do dia em que rodam.
const DIA = '2026-03-04', QUARTA = 3, INICIO = '2026-01-01';

/** Uma graduação com Anatomia (tema Terra) e Estatística (tema Ar), duas horas cada na quarta. */
function curso(f = fixture()) {
  const s = () => f.core.getState();
  const c = s().addCurso({ nome: 'Fisioterapia', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  s().addDisciplinas(c.id, null, ['Anatomia', '', '  Estatística ']);
  const [anatomia, estatistica] = lib.disciplinasDe(s().liceuItens, c.id);
  s().updateDisciplina(anatomia.id, { areaTema: 'area-saude' });
  s().updateDisciplina(estatistica.id, { areaTema: 'area-estudos' });
  const h1 = s().addHorario(anatomia.id, { diaDaSemana: QUARTA, inicio: '16:00', fim: '18:00', sala: '204' });
  const h2 = s().addHorario(estatistica.id, { diaDaSemana: QUARTA, inicio: '19:00', fim: '21:00' });
  // Cadastro e grade valendo desde o começo do ano.
  f.core.setState(state => ({ liceuItens: state.liceuItens.map(item => item.kind === 'curso' ? { ...item, cadastro: INICIO } : item.kind === 'horario' ? { ...item, de: INICIO } : item) }));
  return { f, s, curso: c, anatomia, estatistica, h1, h2 };
}
const ciclo = (s, qual) => s().habits.find(habit => habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === qual);
const ar = s => s().user.xp_air, terra = s => s().user.xp_earth;

test('2 h de Anatomia + 2 h de Estatística, esforço 1: 40 pontos, 34 em Ar e 6 em Terra', () => {
  const { s, h1, h2 } = curso();
  const antes = { ar: ar(s), terra: terra(s) };
  s().marcarAula(h1.id, DIA, 'fui');
  s().marcarAula(h2.id, DIA, 'fui');
  assert.equal(ciclo(s, 'aulas').completions.length, 1, 'um ciclo, um dia, uma conclusão');
  const [feita] = ciclo(s, 'aulas').completions;
  assert.equal(feita.xpAwarded, 40);
  assert.equal(feita.timeSpentMinutes, 240);
  assert.equal(ar(s) - antes.ar, 34);
  assert.equal(terra(s) - antes.terra, 6);
});

test('a conta da aula é linear e o tema Ar fica todo em Ar', () => {
  assert.equal(lib.pontosDaAula(60, 1), 10);
  assert.equal(lib.pontosDaAula(600, 1), 100, 'sem régua e sem teto');
  assert.equal(lib.pontosDaAula(60, 3), 15, 'esforço 3 = ×1,5');
  assert.equal(lib.dividirPorTema(20, 'area-estudos', 'sub-estudos-cursos').length, 1);
  const partes = lib.dividirPorTema(20, 'area-saude', 'sub-estudos-cursos');
  assert.deepEqual(plain(partes.map(parte => [parte.elementId, parte.xp])), [['ar', 14], ['terra', 6]]);
});

test('mais de três partes só na regra do Liceu; as antigas continuam valendo como antes', () => {
  const partes = Array.from({ length: 5 }, (_, i) => ({ areaId: `a${i}`, subareaId: null, elementId: 'ar', xp: 2 }));
  assert.equal(lib.recordedShares({ xpAwarded: 10, xpShares: partes, xpRuleset: 'liceu-v1' }).length, 5);
  assert.equal(lib.recordedShares({ xpAwarded: 10, xpShares: partes }), null);
  assert.equal(lib.recordedShares({ xpAwarded: 4, xpShares: partes.slice(0, 2) }).length, 2);
});

test('as três marcações: só "fui" paga, trocar e tirar a marca acertam o total', () => {
  const { s, h1 } = curso();
  const antes = ar(s) + terra(s), total = () => centavos(ar(s) + terra(s) - antes);
  s().marcarAula(h1.id, DIA, 'fui', 'Sistema nervoso');
  assert.equal(total(), 2000);
  s().marcarAula(h1.id, DIA, 'faltei');
  assert.equal(total(), 0);
  assert.equal(s().liceuRegistros[0].conteudo, 'Sistema nervoso', 'o conteúdo do dia fica');
  s().marcarAula(h1.id, DIA, 'nao_teve');
  assert.equal(total(), 0);
  s().marcarAula(h1.id, DIA, 'fui');
  assert.equal(total(), 2000);
  s().marcarAula(h1.id, DIA, null);
  assert.equal(total(), 0);
  assert.equal(s().liceuRegistros.length, 0);
  assert.throws(() => s().marcarAula(h1.id, '2999-03-06', 'fui'), /não aconteceu/);
});

test('a grade: ordem de horário, recesso e feriado tiram as aulas, "não teve" em todas tira o dia', () => {
  const { s, curso: c, h1, h2 } = curso();
  assert.deepEqual(plain(lib.aulasDoDia(s().liceuItens, DIA).map(aula => aula.horario.inicio)), ['16:00', '19:00']);
  assert.equal(lib.aulasDoDia(s().liceuItens, '2026-03-05').length, 0, 'quinta não tem aula');
  s().addRecesso(c.id, { de: '2026-03-02', ate: '2026-03-06', nome: 'Semana de recesso' });
  assert.equal(lib.aulasDoDia(s().liceuItens, DIA).length, 0);
  assert.equal(lib.semAulaEm(s().liceuItens, c, DIA), 'Semana de recesso');
  assert.equal(lib.aulasDoDia(s().liceuItens, '2026-03-11').length, 2);
  // 21/04/2027 é quarta e Tiradentes.
  assert.equal(lib.aulasDoDia(s().liceuItens, '2027-04-21').length, 0);
  assert.match(lib.semAulaEm(s().liceuItens, c, '2027-04-21'), /Feriado/);
  s().marcarAula(h1.id, '2026-03-11', 'nao_teve');
  assert.equal(lib.diaSemAula(s().liceuItens, s().liceuRegistros, '2026-03-11'), false);
  s().marcarAula(h2.id, '2026-03-11', 'nao_teve');
  assert.equal(lib.diaSemAula(s().liceuItens, s().liceuRegistros, '2026-03-11'), true);
});

test('o estudo: uma conclusão por dia com a soma dos minutos; sem dias escolhidos o ciclo fica fora da rotina', () => {
  const { s } = curso();
  s().registrarEstudoDoLiceu(DIA, null, 30);
  s().registrarEstudoDoLiceu(DIA, null, 30);
  const habit = ciclo(s, 'estudo');
  assert.equal(habit.id, 'liceu-estudo');
  assert.equal(habit.completions.length, 1);
  assert.equal(habit.completions[0].timeSpentMinutes, 60);
  assert.ok(habit.recurrenceConfig.until, 'nasce fora da rotina');
});

test('o livro-razão confere com o total, e o encargo de prova divide 70/30', () => {
  const { s, anatomia, h1 } = curso();
  s().marcarAula(h1.id, DIA, 'fui');
  const antes = { ar: ar(s), terra: terra(s) };
  const prova = s().addEncargoDoLiceu(anatomia.id, { tipo: 'prova', titulo: 'Prova 1', dia: DIA });
  assert.equal(prova.sourceModule, 'modulo_liceu');
  const pontos = s().completeTask(prova.id);
  const ganho = { ar: ar(s) - antes.ar, terra: terra(s) - antes.terra };
  assert.ok(pontos > 0 && ganho.terra > 0 && ganho.ar > ganho.terra);
  const livro = lib.xpByElement(lib.collectLedger({ core: s() }));
  assert.equal(centavos(livro.ar), centavos(ar(s)));
  assert.equal(centavos(livro.terra), centavos(terra(s)));
  s().uncompleteTask(prova.id);
  assert.equal(centavos(ar(s)), centavos(antes.ar));
  assert.equal(centavos(terra(s)), centavos(antes.terra));
});

test('concluir paga 10% em Terra uma vez; reabrir tira; cadastrado já concluído não paga', () => {
  const { s, curso: c, h1, h2 } = curso();
  s().marcarAula(h1.id, DIA, 'fui'); s().marcarAula(h2.id, DIA, 'fui');
  const antes = terra(s);
  const bonus = s().concluirCurso(c.id);
  assert.ok(bonus >= 4 && bonus < 6, `10% de 40 mais as Faíscas: ${bonus}`);
  assert.equal(centavos(terra(s) - antes), centavos(bonus));
  s().reabrirCurso(c.id);
  assert.equal(centavos(terra(s)), centavos(antes));
  assert.equal(s().concluirCurso(c.id), 0, 'não paga de novo');
  const feito = s().addCurso({ nome: 'Antigo', tipo: 'livre', modalidade: 'gravado', situacao: 'concluido', esforco: 1 });
  s().reabrirCurso(feito.id);
  assert.equal(s().concluirCurso(feito.id), 0);
});

test('renomear e mover: o nome vai aos encargos abertos, e período de outro curso é recusado', () => {
  const { s, curso: c, anatomia } = curso();
  const periodo = s().addPeriodo(c.id, '1º semestre');
  s().renomearPeriodo(periodo.id, ' 2026.1 ');
  const prova = s().addEncargoDoLiceu(anatomia.id, { tipo: 'prova', titulo: 'Prova 1' });
  s().updateDisciplina(anatomia.id, { nome: 'Anatomia II', paiId: periodo.id });
  const item = id => s().liceuItens.find(outro => outro.id === id);
  assert.equal(item(periodo.id).nome, '2026.1');
  assert.equal(item(anatomia.id).paiId, periodo.id);
  assert.equal(s().tasks.find(task => task.id === prova.id).title, 'Prova 1 · Anatomia II');
  assert.throws(() => s().updateDisciplina(anatomia.id, { nome: '  ' }), /nome/);
  const outro = s().addCurso({ nome: 'Outro', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  assert.throws(() => s().updateDisciplina(anatomia.id, { paiId: s().addPeriodo(outro.id, '1º').id }), /outro curso/);
});

test('editar o horário: sem marcação muda no lugar; com marcação o antigo fica no histórico', () => {
  const { s, h1, h2 } = curso();
  const horarios = () => s().liceuItens.filter(item => item.kind === 'horario');
  s().updateHorario(h2.id, { diaDaSemana: QUARTA, inicio: '20:00', fim: '22:00' });
  assert.equal(horarios().length, 2);
  s().marcarAula(h1.id, DIA, 'fui');
  s().updateHorario(h1.id, { diaDaSemana: QUARTA, inicio: '16:00', fim: '18:00', sala: '301' });
  assert.equal(horarios().length, 2, 'só a sala muda no lugar');
  s().updateHorario(h1.id, { diaDaSemana: QUARTA, inicio: '14:00', fim: '15:00' });
  assert.equal(horarios().length, 3);
  assert.ok(horarios().find(item => item.id === h1.id).ate);
  assert.equal(lib.aulasDoDia(s().liceuItens, DIA)[0].horario.inicio, '16:00', 'o passado continua como era');
  assert.equal(ciclo(s, 'aulas').completions[0].xpAwarded, 20);
});

test('aproveitar: só disciplina concluída, uma vez, sem pontos', () => {
  const { s, anatomia, estatistica } = curso();
  s().updateDisciplina(anatomia.id, { situacao: 'concluida' });
  const novo = s().addCurso({ nome: 'Enfermagem', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  const antes = ar(s) + terra(s);
  assert.equal(s().aproveitarDisciplinas(novo.id, [anatomia.id, estatistica.id]), 1);
  const [trazida] = lib.disciplinasDe(s().liceuItens, novo.id);
  assert.deepEqual([trazida.nome, trazida.situacao, trazida.aproveitadaDe, trazida.areaTema], ['Anatomia', 'concluida', anatomia.id, 'area-saude']);
  assert.equal(ar(s) + terra(s), antes);
  assert.throws(() => s().aproveitarDisciplinas(novo.id, [anatomia.id]), /concluída/);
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

test('dois aparelhos: o curso viaja inteiro e cada um marca uma aula do mesmo dia', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); f.core.getState().acertarLiceu(); } });
    return { f, s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  const { h1, h2 } = curso(celular.f);
  await celular.sync(); await note.sync();
  assert.equal(note.s().liceuItens.length, celular.s().liceuItens.length);
  celular.s().marcarAula(h1.id, DIA, 'fui');
  note.s().marcarAula(h2.id, DIA, 'fui');
  await celular.sync(); await note.sync(); await celular.sync(); await note.sync(); await celular.sync();
  for (const lado of [celular, note]) {
    assert.equal(lado.s().liceuRegistros.length, 2);
    const feitas = ciclo(lado.s, 'aulas').completions;
    assert.equal(feitas.length, 1);
    assert.equal(feitas[0].xpAwarded, 40);
  }
  assert.equal(ar(celular.s), ar(note.s));
  assert.equal(terra(celular.s), terra(note.s));
});

test('adicionar disciplinas separa a carga horária do nome e não perde o que não reconhece', () => {
  const f = fixture(), s = () => f.core.getState();
  const c = s().addCurso({ nome: 'Geografia', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  const antes = [ar(s), terra(s)];
  const linhas = ['Cartografia · 60h', 'Geologia (90 horas)', ' Climatologia ', 'Nomenclatura botânica', 'ENEM 2026 Redação', 'Oficina 5h', 'Estágio 3000h', '60h', '', `${'a'.repeat(120)} 45h`];
  assert.equal(s().addDisciplinas(c.id, null, linhas), 9);
  const lidas = lib.disciplinasDe(s().liceuItens, c.id).map(d => [d.nome, 'cargaHoraria' in d ? d.cargaHoraria : 'sem']);
  assert.deepEqual(plain(lidas), [['Cartografia', 60], ['Geologia', 90], ['Climatologia', 'sem'], ['Nomenclatura botânica', 'sem'],
    ['ENEM 2026 Redação', 'sem'], ['Oficina 5h', 'sem'], ['Estágio 3000h', 'sem'], ['60h', 'sem'], ['a'.repeat(120), 45]]);
  assert.deepEqual([ar(s), terra(s)], antes);
  assert.throws(() => s().addDisciplinas(c.id, null, ['', '  ']), /ao menos uma disciplina/);
});
