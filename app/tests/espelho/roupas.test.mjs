import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// O guarda-roupa vivo (22/12/2026): que roupa e que cor cada peça mostra, a ordem do varão e os dias do diário.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/roupas'; export { CATEGORIAS_DE_PECA } from './src/lib/espelho/guarda-roupa';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const peca = (nome, categoria, mais = {}) => ({ id: nome, kind: 'peca', nome, categoria, cadastro: '2026-01-01', ...mais });
const uso = (dia, pecaIds) => ({ id: `u${dia}`, kind: 'uso', dia, pecaIds });

test('toda categoria tem uma roupa, e todo tipo tem os dois retratos', () => {
  for (const { id } of lib.CATEGORIAS_DE_PECA) assert.ok(lib.TIPOS_DE_ROUPA.includes(lib.roupaDaPeca({ nome: 'Peça', categoria: id })), id);
  for (const tipo of lib.TIPOS_DE_ROUPA) for (const caminho of Object.values(lib.retratoDaRoupa(tipo))) assert.ok(existsSync(`public${caminho}`), caminho);
});

test('o nome escolhe o desenho só dentro da categoria certa', () => {
  for (const [nome, categoria, tipo] of [['Saia longa', 'vestido', 'saia'], ['Vestido azul', 'vestido', 'vestido'], ['Bota marrom', 'calcado', 'bota'], ['Tênis', 'calcado', 'tenis'], ['Botão de punho', 'calcado', 'tenis'], ['Boné', 'acessorio', 'chapeu'],
    ['Bolsa de couro', 'acessorio', 'bolsa'], ['Lenço', 'acessorio', 'cachecol'], ['Relógio', 'acessorio', 'caixinha'], ['Camiseta com gravata', 'camiseta', 'camiseta'], ['Qualquer', 'inventada', 'dobrada']]) assert.equal(lib.roupaDaPeca({ nome, categoria }), tipo, nome);
});

test('regata, jaqueta e moletom têm desenho próprio e entram no lugar certo do look', () => {
  for (const [nome, categoria, tipo, lugar] of [['Regata branca', 'camiseta', 'regata', 'corpo'], ['Jaqueta jeans', 'agasalho', 'jaqueta', 'casaco'], ['Moletom cinza', 'agasalho', 'moletom', 'casaco'], ['Blazer', 'agasalho', 'agasalho', 'casaco']]) {
    assert.equal(lib.roupaDaPeca({ nome, categoria }), tipo, nome); assert.equal(lib.lugarNoLook(tipo), lugar, nome);
  }
});

test('a cor escrita vence a do nome; sem pista, linho cru', () => {
  const hex = nome => lib.CORES_DE_ROUPA.find(cor => cor.nome === nome).hex;
  for (const cor of lib.CORES_DE_ROUPA) assert.equal(lib.corEscrita({ nome: 'Peça', cor: cor.nome }), cor.hex, cor.nome);
  assert.equal(lib.corDaRoupa({ nome: 'Camisa branca', cor: 'Azul' }), hex('Azul'));
  assert.equal(lib.corDaRoupa({ nome: 'Camisa branca' }), hex('Branco'));
  assert.equal(lib.corDaRoupa({ nome: 'Camisa', cor: 'azul-marinho' }), hex('Azul-marinho'));
  assert.equal(lib.corEscrita({ nome: 'Camisa' }), null);
  assert.equal(lib.corDaRoupa({ nome: 'Camisa' }), lib.LINHO_CRU);
});

test('o varão segue as categorias e, dentro delas, o nome, sem mexer na lista original', () => {
  const pecas = [peca('Tênis', 'calcado'), peca('Blusa B', 'camisa'), peca('Água', 'camisa'), peca('Preta', 'camiseta')];
  assert.deepEqual(lib.arrumarNoVarao(pecas).map(item => item.nome), ['Preta', 'Água', 'Blusa B', 'Tênis']);
  assert.equal(pecas[0].nome, 'Tênis');
});

test('o diário: dias em que tudo foi usado junto e a semana terminando em hoje', () => {
  const itens = [uso('2026-12-10', ['a', 'b']), uso('2026-12-21', ['a']), uso('2026-12-22', ['b', 'a', 'c'])];
  assert.deepEqual(lib.diasComPecas(itens, ['a', 'b']), ['2026-12-22', '2026-12-10']);
  assert.deepEqual(lib.diasComPecas(itens, []), []);
  const semana = lib.seteDiasDoDiario(itens, '2026-12-22');
  assert.deepEqual([semana.length, semana[0].dia, semana[6].dia], [7, '2026-12-16', '2026-12-22']);
  assert.deepEqual(semana.filter(({ uso: anotado }) => anotado).map(({ dia }) => dia), ['2026-12-21', '2026-12-22']);
  assert.equal(lib.seteDiasDoDiario([], '2027-01-03')[0].dia, '2026-12-28', 'vira o ano');
});
