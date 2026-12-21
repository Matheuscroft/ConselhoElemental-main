import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Leva A do Caldeirão: os comuns apontam para linhas que existem e a busca põe o nome de gente à frente do nome técnico.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const { COMUNS, buscarNoCaldeirao, buscarAlimentos, daTaco, daIbge, daUsda } = await empacotar(`
  export * from './src/lib/alimentacao/comuns'; export * from './src/lib/alimentacao/busca';
  export { buscarAlimentos } from './src/lib/alimentacao/alimentos'; export { daTaco, daIbge, daUsda } from './src/lib/alimentacao/taco';`);
const ler = arquivo => JSON.parse(readFileSync(`public/dados/${arquivo}.json`, 'utf8')).alimentos;
const tabela = [...ler('taco').map(daTaco), ...ler('ibge').map(daIbge), ...ler('usda').map(daUsda)];
const porId = new Map(tabela.map(item => [item.id, item]));
const nomes = (busca, quantos = 5) => buscarNoCaldeirao(tabela, busca).slice(0, quantos).map(item => item.nome);

test('cada comum aponta para um alimento que existe nas tabelas, sem repetir', () => {
  assert.ok(COMUNS.length >= 150, `só ${COMUNS.length} comuns`);
  const vistos = new Set();
  for (const comum of COMUNS) {
    assert.ok(porId.has(comum.id), `${comum.id} (${comum.nome}) não existe`);
    assert.ok(!vistos.has(comum.id), `${comum.id} repetido`);
    vistos.add(comum.id);
    assert.ok(comum.nome.trim() && comum.nome.length <= 40, comum.nome);
  }
});

test('"pão" traz o pão francês no topo, com o nome técnico guardado', () => {
  const [primeiro] = buscarNoCaldeirao(tabela, 'pão');
  assert.equal(primeiro.nome, 'Pão francês');
  assert.equal(primeiro.id, 'taco:53');
  assert.equal(primeiro.tecnico, 'Pão, trigo, francês');
  assert.ok(nomes('pão', 6).includes('Pão integral'));
});

test('sinônimos e sem acento: pão de sal, cacetinho, pao', () => {
  for (const busca of ['pão de sal', 'cacetinho', 'pao', 'PAO FRANCES']) assert.equal(nomes(busca, 1)[0], 'Pão francês', busca);
});

test('aipim, macaxeira e jerimum levam à mandioca e à abóbora', () => {
  assert.equal(nomes('aipim', 1)[0], 'Mandioca cozida');
  assert.equal(nomes('macaxeira', 1)[0], 'Mandioca cozida');
  assert.equal(nomes('jerimum', 1)[0], 'Abóbora cozida');
});

test('arroz, feijão e ovo: o comum vem antes dos nomes técnicos', () => {
  assert.equal(nomes('arroz', 1)[0], 'Arroz branco cozido');
  assert.equal(nomes('feijao', 1)[0], 'Feijão carioca cozido');
  assert.equal(nomes('ovos', 1)[0], 'Ovo cozido');
  assert.equal(nomes('frango grelhado', 1)[0], 'Peito de frango grelhado');
});

test('o que não é comum continua achável, e sem repetir nomes', () => {
  assert.ok(buscarNoCaldeirao(tabela, 'abadejo').length > 0);
  const lista = buscarNoCaldeirao(tabela, 'pão', 40).map(item => item.nome.toLowerCase());
  assert.equal(new Set(lista).size, lista.length);
});

test('buscarAlimentos segue como antes (a IA e a despensa usam)', () => {
  assert.equal(buscarAlimentos(tabela, 'pão')[0].nome.startsWith('Pão'), true);
  assert.equal(buscarAlimentos(tabela, 'pão').some(item => item.tecnico !== undefined), false);
});

test('buscas que voltavam vazias ou técnicas agora acham o alimento de gente', () => {
  const primeiro = busca => nomes(busca, 1)[0];
  assert.equal(primeiro('esfirra'), 'Esfiha de carne');
  assert.equal(primeiro('pepino japonês'), 'Pepino');
  assert.equal(primeiro('tomate cereja'), 'Tomate');
  assert.equal(primeiro('red bull'), 'Energético');
  assert.equal(primeiro('capuccino'), 'Cappuccino');
  assert.equal(primeiro('canja'), 'Canja');
  assert.equal(primeiro('fígado'), 'Fígado bovino grelhado');
});
