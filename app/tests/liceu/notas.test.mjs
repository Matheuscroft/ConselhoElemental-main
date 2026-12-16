import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Liceu (ADR-018), fase 2: notas, faltas, calendário e reprovação. Nada disso dá ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/liceu/notas'; export * from './src/lib/liceu/grade'; export * from './src/lib/liceu/tipos';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const regras = { notaMaxima: 10, mediaMinima: 7, recuperacao: 'media', mediaAposRecuperacao: 5, frequenciaMinima: 75 };
const prova = (nota, peso, extra = {}) => ({ tipo: 'prova', nota, peso, ...extra });

test('média ponderada e quanto falta tirar', () => {
  const quadro = lib.boletim([prova(5, 1), prova(undefined, 2)], regras);
  assert.deepEqual([quadro.media, quadro.precisa, quadro.situacao], [5, 8, 'em-curso']);
  assert.equal(lib.boletim([prova(10, 3), prova(undefined, 1)], regras).precisa, 0, 'já garantida');
  assert.equal(lib.boletim([prova(1, 3), prova(undefined, 1)], regras).inalcancavel, true);
  assert.equal(lib.boletim([{ tipo: 'tarefa', nota: 2 }, prova(8)], regras).media, 8, 'tarefa sem peso não entra');
  assert.equal(lib.boletim([], regras).situacao, 'sem-nota');
});

test('etapas: a média é a das médias de cada bimestre', () => {
  const quadro = lib.boletim([prova(10, 1, { etapa: 1 }), prova(8, 1, { etapa: 1 }), prova(5, 1, { etapa: 2 }), prova(undefined, 1, { etapa: 3 })], regras);
  assert.equal(quadro.media, 7);
  assert.equal(quadro.precisa, 7);
});

test('recuperação: pela média ou substituindo', () => {
  const baixa = [prova(4, 1)];
  assert.deepEqual([lib.boletim(baixa, regras).situacao, lib.boletim(baixa, regras).precisaNaRecuperacao], ['recuperacao', 6]);
  const feita = [...baixa, { tipo: 'recuperacao', nota: 6 }];
  assert.deepEqual([lib.boletim(feita, regras).final, lib.boletim(feita, regras).situacao], [5, 'aprovada']);
  const troca = { ...regras, recuperacao: 'substitui' };
  assert.deepEqual([lib.boletim(feita, troca).final, lib.boletim(feita, troca).situacao], [6, 'abaixo']);
});

const INICIO = '2026-03-02', FIM = '2026-03-31', QUARTA = 3;
function curso() {
  const f = fixture(), s = () => f.core.getState();
  const c = s().addCurso({ nome: 'Direito', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  const periodo = s().addPeriodo(c.id, '1º');
  s().addDisciplinas(c.id, periodo.id, ['Civil']);
  const [civil] = lib.disciplinasDe(s().liceuItens, c.id);
  const horario = s().addHorario(civil.id, { diaDaSemana: QUARTA, inicio: '19:00', fim: '21:00' });
  f.core.setState(state => ({ liceuItens: state.liceuItens.map(item => item.kind === 'curso' ? { ...item, cadastro: '2026-01-01' } : item.kind === 'horario' ? { ...item, de: '2026-01-01' } : item) }));
  s().datasDoPeriodo(periodo.id, INICIO, FIM);
  const atual = () => s().liceuItens.find(item => item.id === c.id);
  const disciplina = () => s().liceuItens.find(item => item.id === civil.id);
  return { f, s, c: atual, civil: disciplina, periodo, horario };
}

test('faltas: o limite sai da frequência sobre as aulas previstas, e a pessoa pode trocar', () => {
  const { s, c, civil, horario } = curso();
  const faltas = () => lib.faltasDe(s().liceuItens, s().liceuRegistros, c(), civil());
  // Quartas de março de 2026: 4, 11, 18 e 25.
  assert.deepEqual(plain(faltas()), { faltas: 0, limite: 1, restam: 1, previstas: 4 });
  s().marcarAula(horario.id, '2026-03-04', 'faltei');
  s().marcarAula(horario.id, '2026-03-11', 'faltei');
  assert.equal(faltas().restam, -1);
  s().updateDisciplina(civil().id, { limiteDeFaltas: 6, faltasAntes: 1 });
  assert.deepEqual([faltas().faltas, faltas().restam], [3, 3]);
});

test('calendário: fora do período e nas férias não há aula; evento mantém a aula', () => {
  const { s, c, horario } = curso();
  const aulas = dia => lib.aulasDoDia(s().liceuItens, dia).length;
  assert.equal(aulas('2026-03-04'), 1);
  assert.equal(aulas('2026-04-08'), 0, 'depois do fim do período');
  s().addRecesso(c().id, { de: '2026-03-04', ate: '2026-03-04', tipo: 'evento', nome: 'Semana de provas' });
  assert.equal(aulas('2026-03-04'), 1);
  s().addRecesso(c().id, { de: '2026-03-04', ate: '2026-03-04', tipo: 'ferias' });
  assert.equal(aulas('2026-03-04'), 0);
  const datas = lib.calendarioDoCurso(s().liceuItens, c().id, [{ id: 't', titulo: 'P1', dia: '2026-03-18', disciplinaId: horario.paiId }]);
  assert.deepEqual(plain(datas.map(item => item.tipo)), ['periodo', 'ferias', 'evento', 'avaliacao', 'periodo']);
});

test('a nota mora no encargo, não dá ponto e viaja com ele', () => {
  const { s, civil } = curso();
  const encargo = s().addEncargoDoLiceu(civil().id, { tipo: 'prova', titulo: 'P1' });
  s().completeTask(encargo.id);
  const antes = s().user.totalScore;
  s().anotarNota(encargo.id, { nota: 8.5, peso: 2 });
  assert.equal(s().user.totalScore, antes);
  assert.throws(() => s().anotarNota(encargo.id, { nota: 11 }), /vai de 0/);
  assert.throws(() => s().anotarNota(encargo.id, { nota: NaN }), /vai de 0/);
  const salvo = plain(s().tasks);
  const volta = lib.decodeCore(plain(lib.encodeCore({ ...plain(s()), tasks: salvo })));
  assert.deepEqual([volta.tasks[0].liceu.nota, volta.tasks[0].liceu.peso], [8.5, 2]);
  s().anotarNota(encargo.id, { nota: undefined });
  assert.equal(s().tasks[0].liceu.nota, undefined);
});

test('reprovar e refazer: a tentativa fica, a nova entra uma vez e o progresso conta uma disciplina', () => {
  const { s, c, civil, periodo } = curso();
  assert.throws(() => s().refazerDisciplina(civil().id, null), /reprovada/);
  s().updateDisciplina(civil().id, { situacao: 'reprovada', motivoDaReprovacao: 'falta' });
  const nova = s().refazerDisciplina(civil().id, periodo.id);
  assert.deepEqual([nova.tentativaDe, nova.situacao], [civil().id, 'cursando']);
  assert.equal(civil().motivoDaReprovacao, 'falta');
  assert.throws(() => s().refazerDisciplina(civil().id, null), /já está/);
  assert.equal(lib.progressoDoCurso(s().liceuItens, c()).total, 1);
});

test('regras de aprovação: limites conferidos e preservadas ao editar o curso', () => {
  const { s, c } = curso();
  s().definirRegras(c().id, { mediaMinima: 6, recuperacao: 'substitui' });
  assert.throws(() => s().definirRegras(c().id, { mediaMinima: 20 }), /médias/);
  assert.throws(() => s().definirRegras(c().id, { frequenciaMinima: NaN }), /frequência/);
  s().updateCurso(c().id, { nome: 'Direito', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  assert.equal(c().mediaMinima, 6);
});
