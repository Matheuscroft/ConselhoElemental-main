import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Meu diário (ADR-036): a página não se perde nem se duplica, e o íntimo só aparece quando a pessoa liga.
const out = await build({ stdin: { contents: `export * from './src/lib/meu-diario/regras'; export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor)), HOJE = lib.dailyDateKey(new Date());
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const paginas = s => plain(lib.paginasDe(s().listasItens));

test('página: salvar várias vezes é a mesma, vazia não apaga o que havia e nada paga', () => {
  const { s } = loja(), antes = pontos(s);
  s().guardarPagina('a', { texto: '  Primeira linha  \nresto do texto\n\n', dia: HOJE }); const [primeira] = paginas(s);
  assert.deepEqual([primeira.nome, primeira.pagina.titulo, primeira.pagina.texto, lib.previa(primeira)], ['Primeira linha', undefined, '  Primeira linha  \nresto do texto', 'resto do texto']);
  s().guardarPagina('a', { titulo: ' Meu  dia ', texto: 'Outro texto', dia: '2020-02-03' }); const [segunda] = paginas(s);
  assert.equal(paginas(s).length, 1); assert.deepEqual([segunda.nome, segunda.pagina.dia, segunda.pagina.criada, segunda.cadastro, lib.previa(segunda)], ['Meu dia', '2020-02-03', primeira.pagina.criada, primeira.cadastro, 'Outro texto']);
  const estado = s().listasItens; s().guardarPagina('a', { titulo: 'Meu dia', texto: 'Outro texto', dia: '2020-02-03' }); assert.equal(s().listasItens, estado, 'sem mudança, nada é regravado');
  for (const [entrada, falha] of [[{ texto: ' \n ', dia: HOJE }, /Escreva/], [{ texto: 'x'.repeat(lib.TEXTO_DA_PAGINA + 1), dia: HOJE }, /cheia/], [{ texto: 'x', dia: '2099-01-01' }, /não chegou/], [{ texto: 'x', dia: '2020-13-45' }, /dia/]]) assert.throws(() => s().guardarPagina('a', entrada), falha);
  assert.equal(paginas(s)[0].pagina.texto, 'Outro texto'); assert.deepEqual(pontos(s), antes);
  s().addListaLivre?.({ nome: 'x' }); const outros = s().listasItens.length; s().apagarPagina('a'); assert.equal(paginas(s).length, 0); assert.equal(s().listasItens.length, outros - 1);
});

test('nome da página, ordem, busca e neste dia', () => {
  assert.equal(lib.comeco('uma palavra bem comprida aqui', 15), 'uma palavra…'); assert.equal(lib.comeco('x'.repeat(30), 10), `${'x'.repeat(9)}…`);
  const { s } = loja(); s().guardarPagina('a', { texto: 'Ação de graças', dia: '2024-12-24' }); s().guardarPagina('b', { texto: 'Viagem', dia: '2025-12-24' }); s().guardarPagina('c', { titulo: 'Título', texto: 'mar', dia: '2025-06-01' });
  assert.deepEqual(paginas(s).map(item => item.id), ['b', 'c', 'a']); assert.deepEqual(plain(lib.acharPaginas(paginas(s), 'GRACAS').map(item => item.id)), ['a']); assert.deepEqual(plain(lib.acharPaginas(paginas(s), 'titulo').map(item => item.id)), ['c']);
  assert.deepEqual(plain(lib.nesteDia(paginas(s), '2026-12-24').map(item => item.id)), ['b', 'a']); assert.equal(lib.nesteDia(paginas(s), '2025-12-24').length, 1); assert.equal(new Set(lib.CONVITES).size, lib.CONVITES.length);
});

const FONTES = {
  listasItens: [{ id: 'p', kind: 'item', paiId: 'diario', nome: 'x', cadastro: HOJE, pagina: { dia: '2026-01-09', texto: 'Do diário', criada: '' } }, { id: 'z', kind: 'item', paiId: 'mercado', nome: 'Leite', cadastro: HOJE }],
  books: [{ id: 'l', titulo: 'Livro', aprendizados: [{ id: 'l1', texto: 'Aprendi', dia: '2026-01-08', pagina: 12 }], citacoes: [{ id: 'l2', texto: 'Frase', dia: '2026-01-07' }] }, { id: 'm', titulo: 'Sem nada' }],
  liceuItens: [{ id: 'c', kind: 'curso', nome: 'Curso' }, { id: 'd', kind: 'disciplina', cursoId: 'c', nome: 'escondida', oculta: true }, { id: 'n', kind: 'anotacao', paiId: 'd', dia: '2026-01-06', texto: 'Da aula' }, { id: 'o', kind: 'anotacao', paiId: 'sumiu', dia: '2026-01-06', texto: 'Órfã' }],
  sleepEntries: [{ id: 's', tipo: 'sonho', dia: '2026-01-05', sonho: { lembrou: true, texto: 'Voei' } }, { id: 's2', tipo: 'sonho', dia: '2026-01-05', sonho: { lembrou: false, texto: '' } }, { id: 's3', tipo: 'noite', dia: '2026-01-05' }],
  mares: [{ id: 'm1', dia: '2026-01-04', nota: 'Calmo' }, { id: 'm2', dia: '2026-01-04' }], diarioDoCeu: [{ id: '2026-01-03', dia: '2026-01-03', texto: 'Lua' }],
  leiturasDoOraculo: [{ id: 't', dia: '2026-01-02', tiragem: { nome: 'Três cartas' }, pergunta: 'segredo', anotacao: 'Li', revisita: { respondidaEm: '2026-01-10T10:00:00Z', resposta: 'Foi' } }],
  altarRegistros: [{ id: 'f', kind: 'feito', dia: '2026-01-01', nome: 'Rito', elementos: [], nota: 'Bom' }, { id: 'f2', kind: 'feito', dia: '2026-01-01', nome: '', elementos: [], apagado: true }],
  saudeRegistros: [{ id: 'k', kind: 'nota', sessaoDe: 'a b', dia: '2025-12-31', ficou: 'Respirar', combinado: 'Andar' }, { id: 'k2', kind: 'nota', problemaId: 'x', dia: '2025-12-31', texto: 'Dor' }, { id: 'k3', kind: 'nota', levarPara: 'x', texto: 'Falar', criadoEm: '' }],
};
test('reunidos: começa sem nada íntimo, junta por data e leva ao lugar de origem', () => {
  assert.deepEqual(plain(lib.ORIGENS_DE_INICIO), ['diario', 'livros', 'cursos']); assert.deepEqual(plain(lib.lerOrigens(null)), ['diario', 'livros', 'cursos']); assert.deepEqual(plain(lib.lerOrigens(['mare', 'invadir', 'diario'])), ['diario', 'mare']); assert.deepEqual(plain(lib.lerOrigens([])), [], 'desligar tudo vale');
  assert.deepEqual(plain(lib.reunir(FONTES, lib.ORIGENS_DE_INICIO).map(item => [item.origem, item.titulo ?? null, item.texto, item.rota])), [['diario', null, 'Do diário', '/diario?pagina=p'], ['livros', 'Livro, p. 12', 'Aprendi', '/biblioteca'], ['livros', 'Livro', '“Frase”', '/biblioteca'], ['cursos', 'Curso', 'Da aula', '/liceu/c']]);
  const todas = lib.reunir(FONTES, lib.ORIGENS.map(item => item.id));
  assert.deepEqual(plain(todas.map(item => item.dia)), ['2026-01-10', '2026-01-09', '2026-01-08', '2026-01-07', '2026-01-06', '2026-01-05', '2026-01-04', '2026-01-03', '2026-01-02', '2026-01-01', '2025-12-31']);
  assert.deepEqual(plain([todas.at(-1).texto, todas.at(-1).rota]), ['Respirar\nCombinado: Andar', '/enfermaria/sessoes/a%20b']); assert.ok(!JSON.stringify(todas).includes('segredo'), 'a pergunta do tarô não vem junto');
  assert.deepEqual(plain(lib.reunir(FONTES, ['mare', 'diario'], 'CALMO').map(item => item.id)), ['m1']); assert.equal(lib.reunir(FONTES, []).length, 0);
});

test('viaja inteiro para a conta', () => {
  const { f, s } = loja(); s().guardarPagina('a', { titulo: 'Oi', texto: 'ç “aspas”\n🌙', dia: HOJE });
  const estado = plain(f.core.persist.getOptions().partialize(s())), core = plain(lib.encodeCore(estado));
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), estado.listasItens); assert.ok(lib.recordsFaithfully({ core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }));
});
