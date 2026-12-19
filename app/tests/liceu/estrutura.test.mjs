import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Liceu (ADR-018), telas novas de 19/12/2026: título, períodos, matriz colada e trilha. Nada disso paga ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/liceu/estrutura'; export * from './src/lib/liceu/tipos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

test('título: as formas do grau com o nome do curso, sem repetir o grau que a pessoa escreveu', () => {
  assert.deepEqual(lib.titulosSugeridos('tecnico', 'Técnico em Enfermagem'), ['Técnico em Enfermagem', 'Técnica em Enfermagem']);
  assert.deepEqual(lib.titulosSugeridos('bacharelado', 'Geografia'), ['Bacharel em Geografia']);
  assert.deepEqual(lib.titulosSugeridos('mestrado', 'Mestrado em Educação'), ['Mestre em Educação', 'Mestra em Educação']);
  assert.deepEqual(lib.titulosSugeridos('medio', 'Colégio Estadual'), ['Ensino médio completo']);
  assert.deepEqual(lib.titulosSugeridos(undefined, 'Geografia'), []);
  assert.equal(lib.areaDoCurso('Curso técnico em Radiologia'), 'Radiologia');
});

test('períodos: os anteriores feitos, o atual em curso e as datas de seis em seis meses', () => {
  const planos = plain(lib.planejarPeriodos({ divisao: 'Semestre', total: 8, atual: 5, inicioDoAtual: '2027-02-03', fimDoAtual: '2027-07-04' }));
  assert.equal(planos.length, 8);
  assert.deepEqual(planos.map(p => p.situacao), ['concluida', 'concluida', 'concluida', 'concluida', 'cursando', 'pretendo', 'pretendo', 'pretendo']);
  assert.equal(planos[0].nome, '1º semestre');
  assert.deepEqual([planos[0].inicio, planos[0].fim], ['2025-02-03', '2025-07-04']);
  assert.deepEqual([planos[5].inicio, planos[5].fim], ['2027-08-03', '2028-01-04']);
  // Sem datas, nenhum período ganha data.
  assert.equal(plain(lib.planejarPeriodos({ divisao: 'Ano', total: 3, atual: 0 }))[2].inicio, undefined);
  assert.equal(lib.somarMeses('2027-08-31', 6), '2028-02-29');
});

test('matriz: títulos de período, carga horária, código, tabela copiada e optativas', () => {
  const matriz = plain(lib.lerMatriz([
    '1º Semestre', 'GEO101 - Cartografia I (60h)', '• Introdução à Geografia · 90 h', 'Geologia', '',
    'Semestre 2', 'GEO201\tClimatologia\t60\t4', 'Cartografia I', 'Biogeografia - 4 créditos',
    'Terceiro período', 'Geografia urbana', 'Total 210h',
    'Optativas', 'Libras 30h', 'Geografia do turismo',
  ].join('\n')));
  assert.deepEqual(matriz.periodos.map(p => p.numero), [1, 2, 3]);
  assert.deepEqual(matriz.periodos[0].disciplinas, [{ nome: 'Cartografia I', cargaHoraria: 60 }, { nome: 'Introdução à Geografia', cargaHoraria: 90 }, { nome: 'Geologia' }]);
  assert.deepEqual(matriz.periodos[1].disciplinas, [{ nome: 'Climatologia', cargaHoraria: 60 }, { nome: 'Cartografia I' }, { nome: 'Biogeografia' }]);
  assert.deepEqual(matriz.periodos[2].disciplinas, [{ nome: 'Geografia urbana' }]);
  assert.deepEqual(matriz.optativas, [{ nome: 'Libras', cargaHoraria: 30, optativa: true }, { nome: 'Geografia do turismo', optativa: true }]);
  assert.equal(lib.totalDaMatriz(matriz), 9);
  assert.equal(lib.numeroDoPeriodo('Módulo IV'), 4);
  assert.equal(lib.numeroDoPeriodo('Anatomia humana'), null);
  // Sem títulos, tudo fica sem período.
  assert.deepEqual(plain(lib.lerMatriz('Anatomia\nFisiologia\n')).soltas.map(d => d.nome), ['Anatomia', 'Fisiologia']);
});

test('montar o curso: períodos, disciplinas no período certo e nenhum ponto', () => {
  const f = fixture(), s = () => f.core.getState();
  const xp = () => [s().user.xp_air, s().user.xp_earth, s().user.xp_fire, s().user.xp_water];
  const antes = xp();
  const matriz = lib.lerMatriz('1º semestre\nAnatomia\n2º semestre\nFisiologia\n3º semestre\nCinesiologia\nOptativas\nLibras');
  const curso = s().montarCurso({ nome: 'Fisioterapia', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1, grau: 'bacharelado', titulo: 'Bacharel em Fisioterapia' },
    { divisao: 'Semestre', total: 4, atual: 2, inicioDoAtual: '2027-02-01', fimDoAtual: '2027-06-30', matriz });
  const periodos = s().liceuItens.filter(item => item.kind === 'periodo' && item.paiId === curso.id).sort((a, b) => a.ordem - b.ordem);
  assert.equal(periodos.length, 4);
  const disciplinas = lib.disciplinasDe(s().liceuItens, curso.id);
  const de = nome => disciplinas.find(item => item.nome === nome);
  assert.equal(de('Anatomia').situacao, 'concluida');
  assert.equal(de('Anatomia').paiId, periodos[0].id);
  assert.equal(de('Fisiologia').situacao, 'cursando');
  assert.equal(de('Cinesiologia').situacao, 'pretendo');
  assert.equal(de('Libras').optativa, true);
  assert.equal(de('Libras').paiId, curso.id);
  const salvo = s().liceuItens.find(item => item.id === curso.id);
  assert.equal(salvo.titulo, 'Bacharel em Fisioterapia');
  assert.equal(salvo.inicio, '2026-08-01');
  assert.equal(salvo.previsao, '2028-06-30');
  assert.deepEqual(plain(lib.trilhaDoCurso(s().liceuItens, salvo, '2027-03-10')).map(t => t.situacao), ['feito', 'atual', 'futuro', 'futuro']);
  // Disciplinas concluídas de antes do cadastro não pagam, e nenhum ciclo nasce sem grade.
  assert.deepEqual(xp(), antes);
  assert.equal(s().habits.some(habit => habit.sourceModule === 'modulo_liceu'), false);
});

test('curso já concluído: título e data guardados, tudo feito, sem optativas e sem ponto', () => {
  const f = fixture(), s = () => f.core.getState();
  const antes = s().user.xp_earth;
  const curso = s().montarCurso({ nome: 'Técnico em Enfermagem', tipo: 'tecnico', modalidade: 'presencial', situacao: 'concluido', esforco: 1, grau: 'tecnico', titulo: 'Técnica em Enfermagem', conclusao: '2019-12-10' },
    { divisao: 'Módulo', total: 3, atual: 1, matriz: lib.lerMatriz('Módulo 1\nAnatomia\nOptativas\nLibras') });
  const salvo = s().liceuItens.find(item => item.id === curso.id);
  assert.equal(salvo.cadastradoConcluido, true);
  assert.equal(salvo.conclusao, '2019-12-10');
  assert.equal(salvo.titulo, 'Técnica em Enfermagem');
  const disciplinas = lib.disciplinasDe(s().liceuItens, curso.id);
  assert.deepEqual(disciplinas.map(item => [item.nome, item.situacao]), [['Anatomia', 'concluida']]);
  assert.equal(s().concluirCurso(curso.id), 0);
  assert.equal(s().user.xp_earth, antes);
  assert.throws(() => s().montarCurso({ nome: 'X', tipo: 'graduacao', modalidade: 'presencial', situacao: 'concluido', esforco: 1, conclusao: '10/12/2019' }), /data de conclusão/);
});

test('editar o curso: o título e a divisão ficam quando a edição não os traz; "Sem título" apaga', () => {
  const f = fixture(), s = () => f.core.getState();
  const curso = s().montarCurso({ nome: 'Geografia', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1, grau: 'bacharelado', titulo: 'Bacharel em Geografia' },
    { divisao: 'Período', total: 8, atual: 2 });
  const salvo = () => s().liceuItens.find(item => item.id === curso.id);
  assert.equal(salvo().nomeDoPeriodo, 'Período');
  assert.equal(lib.periodoDoCurso(salvo()), 'Período');
  s().updateCurso(curso.id, { nome: 'Geografia (UFMG)', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  assert.equal(salvo().titulo, 'Bacharel em Geografia');
  assert.equal(salvo().nomeDoPeriodo, 'Período');
  s().updateCurso(curso.id, { nome: 'Geografia (UFMG)', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1, grau: undefined, titulo: '' });
  assert.equal(salvo().titulo, undefined);
  assert.equal(salvo().grau, undefined);
});
