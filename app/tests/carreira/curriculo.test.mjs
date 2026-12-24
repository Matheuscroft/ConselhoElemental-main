import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Carreira, fase 2 (ADR-034): o currículo lê tudo na hora e guarda só o que a pessoa escreve e tira; o portfólio não mexe no original.
const out = await build({ stdin: { contents: `export * from './src/lib/carreira/curriculo'; export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor)), HOJE = '2026-12-24';
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const curso = (id, extra) => ({ id, kind: 'curso', nome: `Curso ${id}`, tipo: 'livre', modalidade: 'gravado', esforco: 3, cadastro: HOJE, situacao: 'concluido', ...extra });
const LICEU = [curso('a', { titulo: 'Bacharel em Geografia', instituicao: 'UFPE', conclusao: '2020-12-10' }), curso('b', { situacao: 'cursando' }), curso('c', { situacao: 'trancado' }), curso('d', { situacao: 'pretendo' }), curso('e', { situacao: 'interrompido' }), curso('f')];
const IDIOMAS = [{ id: 'en', codigo: 'en', nome: 'Inglês', escala: 'cefr', motivo: '', nivelDesejado: 'C1', nivelPorHabilidade: { ler: 'B2', falar: 'B1', ouvir: 'XX' } }, { id: 'gn', codigo: null, nome: 'Guarani', escala: 'cefr', motivo: '', nivelDesejado: null }];

test('currículo: junta tudo, só com o que faz sentido, e tirar daqui não mexe no original', () => {
  const { s } = loja(), antes = pontos(s);
  assert.throws(() => s().guardarCurriculo({ nome: ' ' }), /seu nome/); assert.throws(() => s().alternarNoCurriculo('x'), /não está mais/);
  const cargo = s().guardarCargo({ cargo: 'Estágio', empresa: 'Beta', de: '2018', ate: '2019-12', nota: 'Suporte.' }), feito = s().guardarFeito(cargo.id, { texto: 'Fiz A\ne B' }); s().guardarTrabalho({ nome: 'Site', link: 'exemplo.com', quando: '2022', texto: 'Projeto' });
  s().guardarCurriculo({ nome: 'Ana Lima', objetivo: 'Analista', contato: 'Recife', resumo: 'Linha 1\nLinha 2', habilidades: 'Planilhas' });
  const fontes = () => ({ registros: s().listasItens, oficios: s().workJobs, liceu: LICEU, idiomas: IDIOMAS }), papel = () => lib.papelDoCurriculo(lib.curriculoDe(s().listasItens), fontes(), HOJE);
  assert.deepEqual(plain(papel().secoes.map(secao => [secao.id, secao.entradas.map(entrada => [entrada.titulo, entrada.apoio])])), [
    ['experiencia', [['Estágio, Beta', '2018 a dez 2019']]], ['formacao', [['Curso b', 'em andamento'], ['Bacharel em Geografia', 'UFPE, 2020'], ['Curso f', null]]], ['idiomas', [['Inglês', 'B1 a B2'], ['Guarani', null]]], ['trabalhos', [['Site', '2022']]]]);
  assert.equal(lib.curriculoEmTexto(papel()), ['Ana Lima\nAnalista\nRecife', 'RESUMO\nLinha 1\nLinha 2', 'EXPERIÊNCIA\nEstágio, Beta (2018 a dez 2019)\n- Suporte.\n- Fiz A e B',
    'FORMAÇÃO\nCurso b (em andamento)\nBacharel em Geografia (UFPE, 2020)\nCurso f', 'IDIOMAS\nInglês (B1 a B2)\nGuarani', 'TRABALHOS\nSite (2022)\n- Projeto\n- https://exemplo.com/', 'HABILIDADES\nPlanilhas'].join('\n\n'));
  for (const id of [feito.id, 'en', 'gn', 'b']) s().alternarNoCurriculo(id);
  assert.deepEqual(plain(papel().secoes.map(secao => secao.id)), ['experiencia', 'formacao', 'trabalhos'], 'seção sem nada some'); assert.deepEqual(plain(papel().secoes[0].entradas[0].linhas.map(item => item.texto)), ['Suporte.']);
  assert.ok(s().listasItens.some(item => item.id === feito.id));
  s().guardarCurriculo({ nome: 'Ana' }); assert.equal(papel().secoes[1].entradas.length, 2, 'ajustar os dados não desfaz as escolhas'); assert.equal(papel().resumo, undefined);
  s().alternarNoCurriculo('en'); assert.ok(papel().secoes.some(secao => secao.id === 'idiomas'));
  assert.equal(s().listasItens.filter(item => item.carreira?.tipo === 'curriculo').length, 1); assert.deepEqual(pontos(s), antes);
});

test('portfólio: traz só o que está pronto, uma vez, e o que se escreve aqui é daqui', () => {
  const { s } = loja(), antes = pontos(s), projetos = [{ id: 'p1', title: 'Livro', status: 'completed', description: 'Cem páginas' }, { id: 'p2', title: 'Casa', status: 'active' }, { id: 'p3', title: 'Velha', status: 'archived' }];
  const atelie = [{ id: 'v', kind: 'arte', nome: 'Violão' }, { id: 'o1', kind: 'obra', paiId: 'v', titulo: 'Valsa', situacao: 'repertorio', links: ['https://exemplo.com/v'] }, { id: 'o2', kind: 'obra', paiId: 'v', titulo: 'Choro', situacao: 'aprendendo' }];
  const ver = () => plain(lib.sugestoesDoPortfolio(s().listasItens, projetos, atelie));
  assert.deepEqual(ver().map(item => [item.nome, item.onde, item.link ?? null, item.texto ?? null]), [['Livro', 'Grandes Obras', null, 'Cem páginas'], ['Valsa', 'Ateliê · Violão', 'https://exemplo.com/v', null]]);
  const { de } = ver()[1], valsa = s().guardarTrabalho({ nome: 'Valsa em ré' }, { de }); assert.deepEqual(ver().map(item => item.nome), ['Livro']);
  s().guardarTrabalho({ nome: 'Valsa', link: 'exemplo.com' }, { id: valsa.id }); assert.deepEqual(plain(lib.trabalhosDe(s().listasItens)[0].carreira), { tipo: 'trabalho', link: 'https://exemplo.com/', de });
  assert.throws(() => s().guardarTrabalho({ nome: '' }), /nome/); assert.throws(() => s().guardarTrabalho({ nome: 'x', link: 'javascript:alert(1)' }), /link/); assert.throws(() => s().guardarTrabalho({ nome: 'x', quando: '2099' }), /não chegou/);
  s().removerDaCarreira(valsa.id); assert.equal(ver().length, 2); assert.deepEqual(pontos(s), antes);
});

test('viaja inteiro para a conta', () => {
  const { f, s } = loja(); s().guardarCurriculo({ nome: 'Ana', resumo: 'Oi' }); s().alternarNoCurriculo('x'); s().guardarTrabalho({ nome: 'Site' }, { de: { modulo: 'obra', id: 'p' } });
  const estado = plain(f.core.persist.getOptions().partialize(s())), core = plain(lib.encodeCore(estado));
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), estado.listasItens); assert.ok(lib.recordsFaithfully({ core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }));
});
