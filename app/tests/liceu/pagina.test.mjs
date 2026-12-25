import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const P = loadComponent('src/lib/liceu/pagina.ts'), E = loadComponent('src/lib/liceu/estrutura.ts'), R = loadComponent('src/lib/atelie/relogios.ts');

const HOJE = '2026-03-11'; // quarta-feira
const curso = { id: 'c', kind: 'curso', nome: 'Design', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 3, cadastro: '2026-01-01' };
const periodo = (id, ordem, inicio, fim) => ({ id, kind: 'periodo', paiId: 'c', nome: `${ordem}º semestre`, ordem, inicio, fim });
const disciplina = (id, nome, extra = {}) => ({ id, kind: 'disciplina', paiId: 'p2', cursoId: 'c', nome, areaTema: 'area-estudos', situacao: 'cursando', ...extra });
const horario = (id, paiId, diaDaSemana, inicio, fim, extra = {}) => ({ id, kind: 'horario', paiId, diaDaSemana, inicio, fim, ...extra });
const periodos = [periodo('p1', 1, '2025-08-01', '2025-12-15'), periodo('p2', 2, '2026-02-01', '2026-06-30'), periodo('p3', 3, '2026-08-01', '2026-12-15')];
const foco = (itens, hoje = HOJE) => P.periodoEmFoco(E.trilhaDoCurso(itens, curso, hoje), hoje)?.id ?? null;

test('a página abre no período em que a pessoa está, e não no primeiro', () => {
  assert.equal(foco([curso, ...periodos]), 'p2');
  assert.equal(foco([curso, ...periodos], '2026-07-10'), 'p3', 'nas férias, o próximo');
  assert.equal(foco([curso, ...periodos], '2027-02-01'), 'p3', 'com tudo passado, o último');
  assert.equal(foco([curso]), null);
  const semDatas = [periodo('a', 1), periodo('b', 2)];
  assert.equal(foco([curso, ...semDatas, disciplina('d', 'Cor', { paiId: 'b' })]), 'b', 'sem datas, o que tem disciplina em curso');
  assert.equal(foco([curso, ...periodos, disciplina('velha', 'Dependência', { paiId: 'p3' })]), 'p2', 'as datas vencem uma disciplina adiantada');
});

test('o tempo do período conta os dias que faltam', () => {
  assert.equal(P.tempoDoPeriodo(periodos[1], '2026-06-28'), 'Faltam 2 dias');
  assert.equal(P.tempoDoPeriodo(periodos[1], '2026-06-29'), 'Falta 1 dia');
  assert.equal(P.tempoDoPeriodo(periodos[1], '2026-06-30'), 'Termina hoje');
  assert.equal(P.tempoDoPeriodo(periodos[2], '2026-07-31'), 'Começa em 1 dia');
  assert.equal(P.tempoDoPeriodo(periodos[0], HOJE), 'Já terminou');
  assert.equal(P.tempoDoPeriodo({}, HOJE), '');
});

test('o nome curto não repete entre duas disciplinas', () => {
  const curtos = nomes => [...P.nomesCurtos(nomes.map((nome, i) => ({ id: String(i), nome }))).values()];
  assert.deepEqual(curtos(['Tipografia', 'História da arte', 'Introdução à Economia']), ['Tipografia', 'História', 'Economia']);
  assert.deepEqual(curtos(['Cálculo I', 'Cálculo II', 'Cálculo numérico']), ['Cálculo I', 'Cálculo II', 'Cálculo']);
  assert.deepEqual(curtos(['Teoria da cor', 'Teoria da forma']), ['Teoria cor', 'Teoria forma']);
  assert.deepEqual(curtos(['História da arte', 'História da arte no Brasil']), ['História da arte', 'História da arte no Brasil']);
});

const base = [curso, ...periodos, disciplina('t', 'Tipografia'), disciplina('h', 'História da arte'), disciplina('f', 'Feita', { situacao: 'concluida' })];

test('a grade tem uma linha por hora, começa na segunda e só mostra fim de semana com aula', () => {
  const itens = [...base, horario('1', 't', 1, '08:00', '10:00'), horario('2', 'h', 3, '19:00', '21:00'), horario('3', 't', 3, '08:00', '10:00'),
    horario('velho', 'h', 5, '08:00', '10:00', { ate: '2026-03-01' }), horario('feita', 'f', 6, '08:00', '10:00')];
  const grade = P.gradeDaSemana(itens, 'c', HOJE);
  assert.deepEqual(grade.dias, [1, 2, 3, 4, 5]);
  assert.deepEqual(grade.linhas.map(linha => [linha.inicio, linha.casas.map(casa => casa.map(aula => aula.horario.id).join())]), [['08:00', ['1', '', '3', '', '']], ['19:00', ['', '', '2', '', '']]]);
  assert.deepEqual(P.gradeDaSemana([...itens, horario('4', 't', 0, '09:00', '11:00'), horario('5', 't', 6, '09:00', '11:00')], 'c', HOJE).dias, [1, 2, 3, 4, 5, 6, 0]);
  assert.equal(P.gradeDaSemana(base, 'c', HOJE), null);
});

test('a próxima aula respeita a hora, o recesso e o fim do período', () => {
  const itens = [...base, horario('1', 't', 3, '08:00', '10:00'), horario('2', 'h', 4, '19:00', '21:00')];
  const ver = (lista, hora, hoje = HOJE) => { const achada = P.proximaAula(lista, 'c', hoje, hora); return achada && [achada.aula.horario.id, achada.dias, achada.acontecendo]; };
  assert.deepEqual(ver(itens, '07:00'), ['1', 0, false]);
  assert.deepEqual(ver(itens, '09:00'), ['1', 0, true]);
  assert.deepEqual(ver(itens, '10:00'), ['2', 1, false]);
  assert.deepEqual(ver([...itens, { id: 'r', kind: 'recesso', paiId: 'c', de: '2026-03-12', ate: '2026-03-12', nome: 'Recesso' }], '10:00'), ['1', 7, false]);
  assert.equal(ver(itens, '22:00', '2026-06-30'), null, 'depois do fim do período não há aula');
  assert.deepEqual(ver([...base, horario('n', 't', 3, '23:00', '01:00')], '23:30'), ['n', 0, true], 'a que passa da meia-noite');
});

test('estudo só nas disciplinas em curso que pagam aqui', () => {
  const itens = [...base, disciplina('i', 'Inglês', { idiomaId: 'en' }), disciplina('v', 'Violão', { arteId: 'a' }), { ...curso, id: 'parado', situacao: 'trancado' }, disciplina('x', 'Parada', { cursoId: 'parado' })];
  assert.deepEqual(P.disciplinasDeEstudo(itens).map(grupo => grupo.disciplinas.map(item => item.id)), [['t', 'h']]);
  assert.deepEqual(P.disciplinasDeEstudo(itens, 'parado'), []);
});

test('o relógio de estudo fica guardado e não corre junto com uma sessão do Ateliê', () => {
  let todos = R.ligarRelogio({}, R.RELOGIO_DE_ESTUDO, 0);
  todos = R.lerRelogios(JSON.stringify({ ...todos, [R.RELOGIO_DE_ESTUDO]: { ...todos[R.RELOGIO_DE_ESTUDO], atividade: 't' } }));
  assert.deepEqual(todos[R.RELOGIO_DE_ESTUDO], { antes: 0, desde: 0, atividade: 't' });
  todos = R.ligarRelogio(todos, 'sessao:a', 60_000);
  assert.equal(todos[R.RELOGIO_DE_ESTUDO].desde, null);
  assert.equal(R.segundosDoRelogio(todos[R.RELOGIO_DE_ESTUDO], 500_000), 60);
});
