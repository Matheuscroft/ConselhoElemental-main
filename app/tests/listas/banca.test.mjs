import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// A banca das Listas: a figura de cada item e o que a cena 3D mostra. Nada aqui grava nem pontua.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/retratos'; export * from './src/lib/listas/banca'; export { CORREDORES } from './src/lib/listas/tipos'; export { corredorSugerido } from './src/lib/listas/corredores';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const lib = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const figura = nome => lib.retratoDoItem({ nome, corredor: lib.corredorSugerido(nome) });

test('a figura vem do nome, sem ligar para acento, caixa ou plural', () => {
  for (const [nome, espera] of [['Banana', 'banana'], ['tomates', 'tomate'], ['Pão de forma', 'pao'], ['LEITE', 'leite'], ['ovos', 'ovo'], ['café', 'cafe'], ['detergente', 'limpeza'], ['papel higiênico', 'papel'], ['ração', 'racao']]) assert.equal(figura(nome), espera, nome);
});

test('o começo do nome ganha, e depois a frase mais longa: o preparo não vira o ingrediente', () => {
  for (const [nome, espera] of [['sabonete de limão', 'sabonete'], ['bolo de cenoura', 'bolo'], ['suco de laranja', 'suco'], ['água sanitária', 'limpeza'], ['molho de tomate', 'molho'], ['molho de pimenta', 'pote'], ['peito de frango', 'carne'], ['pão de queijo', 'pao'], ['iogurte de morango', 'iogurte'], ['carne moída', 'bife'], ['creme de leite', 'leite'], ['sobra do almoço', 'marmita'], ['resto de pizza', 'marmita'], ['manteiga com sal', 'manteiga']]) assert.equal(figura(nome), espera, nome);
});

test('nome desconhecido cai na figura do corredor, e toda figura existe na folha', () => {
  assert.equal(lib.retratoDoItem({ nome: 'xpto', corredor: 'padaria' }), lib.retratoDoCorredor('padaria'));
  assert.equal(new Set(lib.RETRATOS).size, lib.RETRATOS.length);
  assert.equal(lib.RETRATOS.length % lib.COLUNAS_DOS_RETRATOS, 0);
  for (const corredor of lib.CORREDORES) assert.ok(lib.RETRATOS.includes(lib.retratoDoCorredor(corredor.id)), corredor.id);
  for (const titulo of ['Farmácia', 'Pet', 'Material de construção', '', 'Qualquer']) assert.ok(lib.RETRATOS.includes(lib.retratoDaLista({ titulo })), titulo);
  for (const arquivo of ['listas/figuras', 'listas/banca', 'listas/pote', 'painel/listas', 'painel/listas-vazia']) assert.ok(existsSync(`public/${arquivo}.webp`), arquivo);
});

const item = (id, corredor, marcado) => ({ id, kind: 'item', paiId: 'l', nome: id, corredor, ...(marcado ? { marcado: '2026-12-23' } : {}) });
test('um caixote por corredor com itens, na ordem da pessoa, e o marcado vai para a cesta', () => {
  const lista = { id: 'l', kind: 'lista', titulo: 'Mercado', tipo: 'compras', porCorredor: true, corredores: ['pet', 'padaria'] };
  const caixotes = lib.caixotesDaBanca(lista, [item('a', 'padaria', true), item('b', 'pet'), item('c')]);
  assert.deepEqual(new Set(caixotes.map(caixa => caixa.id)), new Set(['pet', 'padaria', 'outros']));
  assert.equal(caixotes.find(caixa => caixa.id === 'padaria').itens[0].naCesta, true);
  assert.deepEqual(lib.caixotesDaBanca(lista, []), []);
});

test('sem corredores, os itens se dividem em até oito caixotes e nenhum se perde', () => {
  const lista = { id: 'l', kind: 'lista', titulo: 'Farmácia', tipo: 'compras' };
  for (const quantos of [1, 4, 5, 33, 200]) {
    const caixotes = lib.caixotesDaBanca(lista, Array.from({ length: quantos }, (_, i) => item(`i${i}`)));
    assert.ok(caixotes.length <= 8, `${quantos}`);
    assert.equal(caixotes.flatMap(caixa => caixa.itens).length, quantos);
  }
});

test('a lousa mostra o dia e não cobra', () => {
  const lousa = (compra, hoje = '2026-12-23') => lib.lousaDaLista({ titulo: 'Mercado' }, compra, hoje)[1];
  assert.equal(lousa(null), 'Que dia?');
  assert.equal(lousa({ tarefaId: 't', dia: null, feito: false }), 'Sem dia');
  assert.equal(lousa({ tarefaId: 't', dia: '2026-12-23', feito: true }), 'Que dia?');
  assert.doesNotMatch(lousa({ tarefaId: 't', dia: '2026-12-20', feito: false }), /atras/i);
});

test('o corredor guarda o marcado no lugar dele: marcar não tira nem reordena nenhuma linha', () => {
  const lista = { id: 'l', kind: 'lista', titulo: 'Mercado', tipo: 'compras', porCorredor: true, corredores: ['pet', 'padaria'] }, solta = { ...lista, porCorredor: false };
  const antes = [item('a', 'padaria'), item('b', 'pet'), item('c', 'padaria'), item('d')], depois = [item('a', 'padaria', true), ...antes.slice(1)];
  const linhas = (de, itens) => lib.corredoresDaLista(de, itens).map(grupo => [grupo.corredor, ...grupo.itens.map(dele => dele.id)]);
  for (const de of [lista, solta]) assert.deepEqual(linhas(de, depois), linhas(de, antes));
  assert.equal(lib.corredoresDaLista(lista, depois).flatMap(grupo => grupo.itens).find(dele => dele.id === 'a').marcado, '2026-12-23');
  assert.deepEqual(lib.corredoresDaLista(lista, []), []);
});

test('o básico sugere só o que falta, some com um item da pessoa e cada um tem a sua figura', () => {
  const mercado = { id: 'mercado', titulo: 'Mercado' }, tudo = lib.O_BASICO.mercado;
  assert.equal(lib.basicoQueFalta(mercado, []).length, tudo.length);
  assert.ok(!lib.basicoQueFalta(mercado, [{ nome: 'leite' }]).includes('leite'));
  assert.deepEqual(lib.basicoQueFalta(mercado, [{ nome: 'leite' }, { nome: 'pilha' }]), []);
  for (const titulo of ['Farmácia', 'Pet', 'Material de construção']) assert.equal(lib.basicoQueFalta({ id: 'x', titulo }, []).length, 4, titulo);
  assert.equal(lib.exemploDaLista({ id: 'x', titulo: 'Farmácia' }), 'curativo, algodão…');
  assert.deepEqual(lib.basicoQueFalta({ id: 'x', titulo: 'Qualquer' }, []), []);
  for (const [tipo, nomes] of Object.entries(lib.O_BASICO)) assert.equal(new Set(nomes.map(figura)).size, nomes.length, tipo);
});
