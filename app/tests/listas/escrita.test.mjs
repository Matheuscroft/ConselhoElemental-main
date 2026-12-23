import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O jeito como a pessoa escreve: vários itens numa linha, números por extenso, sugestões e a lista para mandar.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/escrita'; export { lerItens } from './src/lib/listas/regras';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const lib = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);

test('vários itens numa linha viram vários itens', () => {
  for (const [texto, espera] of [
    ['arroz, feijão, 2 leites e 1 kg de carne moída', ['arroz', 'feijão', '2 leites', '1 kg de carne moída']],
    ['banana,2 mamão;uva', ['banana', '2 mamão', 'uva']],
    ['1,5 kg de carne, 0,5 L de leite', ['1,5 kg de carne', '0,5 L de leite']],
    ['pão e leite', ['pão', 'leite']], ['1 kg de carne e ovos', ['1 kg de carne', 'ovos']], ['pão de queijo e café', ['pão de queijo', 'café']],
    ['arroz e feijão e café', ['arroz', 'feijão', 'café']],
  ]) assert.deepEqual(lib.separarItens(texto), espera, texto);
});

test('o que é um item só continua inteiro', () => {
  for (const texto of ['leite', 'biscoito de água e sal', 'coca cola 2L', 'presente da Ana e do João', 'queijo minas', '1,5 kg de carne']) assert.deepEqual(lib.separarItens(texto), [texto], texto);
  assert.deepEqual(lib.separarItens('uva, biscoito de água e sal'), ['uva', 'biscoito de água e sal']);
  assert.deepEqual(lib.separarItens(' , ;'), []);
});

test('números por extenso e no fim do nome', () => {
  for (const [texto, espera] of [['meia dúzia de ovos', '6 ovos'], ['dois leites', '2 leites'], ['uma dúzia de ovos', '1 dúzia de ovos'], ['meio quilo de queijo', '500 g de queijo'], ['maçã x4', '4 maçã'], ['pão 3x', '3 pão'], ['três cebolas', '3 cebolas'], ['um', 'um']]) assert.deepEqual(lib.separarItens(texto), [espera], texto);
});

test('a sugestão completa a última palavra, guarda a quantidade e não repete o que já está na lista', () => {
  assert.equal(lib.sugestoesPara('ban', [], [])[0].texto, 'banana');
  assert.equal(lib.sugestoesPara('arroz, 2 ban', [], [])[0].texto, 'arroz, 2 banana');
  assert.equal(lib.sugestoesPara('1 kg de tom', [], [])[0].texto, '1 kg de tomate');
  assert.equal(lib.sugestoesPara('le', ['leite sem lactose'], [])[0].nome, 'leite sem lactose', 'o de sempre vem antes');
  assert.ok(!lib.sugestoesPara('ban', [], ['Banana']).some(item => item.nome === 'banana'));
  for (const texto of ['', 'b', 'arroz, ', 'xyzw']) assert.deepEqual(lib.sugestoesPara(texto, [], []), [], texto);
  assert.ok(lib.sugestoesPara('ca', [], []).length <= 4);
  assert.equal(lib.sugestoesPara('par', [], [], ['curativo'])[0].nome, 'paracetamol', 'na farmácia, remédio vem antes');
});

test('a lista mandada, colada de volta, é a mesma lista', () => {
  const item = (nome, extra = {}) => ({ id: nome, kind: 'item', paiId: 'l', nome, cadastro: '2026-12-23', ...extra });
  const lista = { id: 'l', kind: 'lista', titulo: 'Mercado', tipo: 'compras', porCorredor: true, cadastro: '2026-12-23' };
  const itens = [item('tomate', { corredor: 'hortifruti', quantidade: 1, unidade: 'kg' }), item('leite', { corredor: 'laticinios', quantidade: 2 }), item('pão', { corredor: 'padaria', marcado: true })];
  const texto = lib.listaParaMandar(lista, itens);
  assert.match(texto, /^Mercado:\n\nHortifrúti:\n• 1 kg de tomate/);
  assert.ok(!texto.includes('pão'), 'só o que falta');
  assert.deepEqual(lib.lerItens(lib.separarItens(texto).join('\n')), [{ nome: 'tomate', quantidade: 1, unidade: 'kg' }, { nome: 'leite', quantidade: 2 }]);
});
