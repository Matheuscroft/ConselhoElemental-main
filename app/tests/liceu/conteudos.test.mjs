import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Liceu (ADR-018), fase 3: conteúdos, anotações e revisão espaçada. Nada disso dá ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/liceu/conteudos'; export * from './src/lib/liceu/tipos';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function preparatorio() {
  const f = fixture(), s = () => f.core.getState();
  const curso = s().addCurso({ nome: 'ENEM', tipo: 'preparatorio', modalidade: 'gravado', situacao: 'cursando', esforco: 1 });
  const [disciplina] = lib.disciplinasDe(s().liceuItens, curso.id);
  const conteudos = () => lib.conteudosDe(s().liceuItens, disciplina.id);
  return { s, curso, disciplina, conteudos };
}

test('revisão espaçada: domino volta amanhã e espaça; esquecer volta a revisar', () => {
  const base = { id: 'c', kind: 'conteudo', paiId: 'd', titulo: 'Logaritmo', ordem: 1, estado: 'nao-vi' };
  const domino = lib.comEstado(base, 'domino', '2026-03-01');
  assert.deepEqual([domino.caixa, domino.proxima], [1, '2026-03-02']);
  const lembrou = lib.revisado(domino, true, '2026-03-02');
  assert.deepEqual([lembrou.caixa, lembrou.proxima], [2, '2026-03-05']);
  const esqueceu = lib.revisado(lembrou, false, '2026-03-05');
  assert.deepEqual([esqueceu.estado, esqueceu.caixa, esqueceu.proxima], ['revisar', 0, '2026-03-06']);
  assert.equal(lib.comEstado(domino, 'estudando', '2026-03-02').proxima, undefined);
  assert.equal(lib.comEstado(base, 'revisar', '2026-03-02').proxima, '2026-03-02');
  let cheio = domino;
  for (let i = 0; i < 9; i++) cheio = lib.revisado(cheio, true, '2026-03-02');
  assert.equal(cheio.caixa, 6);
});

test('conteúdos: sem repetir, sem pontos, contam no progresso e entram na revisão', () => {
  const { s, curso, disciplina, conteudos } = preparatorio();
  assert.equal(s().addConteudos(disciplina.id, ['Logaritmo', 'logaritmo', '', 'Crase']), 2);
  assert.throws(() => s().addConteudos(disciplina.id, ['Crase']), /ainda não esteja/);
  const antes = s().user.totalScore;
  s().estadoDoConteudo(conteudos()[0].id, 'domino');
  s().estadoDoConteudo(conteudos()[1].id, 'revisar');
  assert.equal(s().user.totalScore, antes);
  assert.equal(lib.progressoDoCurso(s().liceuItens, curso).parte, 50);
  const hoje = conteudos()[1].proxima;
  assert.deepEqual(plain(lib.paraRevisar(s().liceuItens, new Set([disciplina.id]), hoje).map(item => item.titulo)), ['Crase']);
  s().revisarConteudo(conteudos()[1].id, true);
  assert.equal(lib.paraRevisar(s().liceuItens, new Set([disciplina.id]), hoje).length, 0);
});

test('anotações: da disciplina e uma por aula; vazio apaga; viajam na sincronização', () => {
  const { s, curso, disciplina, conteudos } = preparatorio();
  s().addConteudos(disciplina.id, ['Crase']);
  s().addAnotacao(disciplina.id, '  Rever exemplos  ');
  assert.throws(() => s().addAnotacao(disciplina.id, '   '), /Escreva/);
  s().anotarAula('h1', '2026-03-04', disciplina.id, 'Primeira');
  s().anotarAula('h1', '2026-03-04', disciplina.id, 'Corrigida');
  const anotacoes = () => lib.anotacoesDe(s().liceuItens, disciplina.id);
  assert.equal(anotacoes().length, 2);
  const daAula = anotacoes().find(item => item.id === lib.idDaAnotacaoDeAula('h1', '2026-03-04'));
  assert.equal(daAula.texto, 'Corrigida');
  const volta = lib.decodeCore(plain(lib.encodeCore(plain(s()))));
  assert.deepEqual(plain(volta.liceuItens.map(item => item.kind).sort()), plain(s().liceuItens.map(item => item.kind).sort()));
  s().anotarAula('h1', '2026-03-04', disciplina.id, '');
  assert.equal(anotacoes().length, 1);
  s().removerCurso(curso.id);
  assert.equal(conteudos().length + anotacoes().length, 0);
});
