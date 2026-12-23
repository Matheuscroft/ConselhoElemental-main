import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// As Listas e o Cofre (ADR-028, fase 2): "Juntar para isso" cria a meta, e o total da compra vira lançamento. O dinheiro mora no Cofre
// e nada disto paga ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/cofre'; export * from './src/lib/cofre/metas'; export * from './src/lib/listas/tipos';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const mod = { exports: {} };
const req = (await import('node:module')).createRequire(import.meta.url);
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, req);
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const total = s => s().user.xp_earth + s().user.xp_water + s().user.xp_fire + s().user.xp_air;
const desejo = (s, id) => lib.desejosDe(s().listasItens).find(item => item.id === id);
const meta = (s, id) => lib.metaDoDesejo(desejo(s, id), s().cofreItens);

test('juntar cria uma meta no Cofre com o nome e o preço, uma só por desejo', () => {
  const { s } = loja(), fone = s().addDesejoDaLista({ nome: 'Fone', querer: 'muito', preco: 30000 });
  const criada = s().juntarParaDesejo(fone.id);
  assert.deepEqual([criada.kind, criada.nome, criada.valor, criada.inicial], ['goal', 'Fone', 30000, undefined]);
  assert.equal(s().juntarParaDesejo(fone.id).id, criada.id);
  assert.equal(s().cofreItens.length, 1);
  assert.equal(s().cofreLancamentos.length, 0, 'criar a meta não mexe em dinheiro');
  s().moverNaMeta(criada.id, 9000, 'guardar');
  assert.equal(lib.situacaoDaMeta(meta(s, fone.id), s().cofreLancamentos, '2026-12-23').fracao, .3);
});

test('sem preço, a pessoa diz quanto custa e o desejo guarda; valor ruim não cria nada', () => {
  const { s } = loja(), viagem = s().addDesejoDaLista({ nome: 'Viagem', querer: 'um-dia' });
  assert.throws(() => s().juntarParaDesejo(viagem.id), /quanto custa/);
  for (const preco of [0, -5, 1.5]) assert.throws(() => s().juntarParaDesejo(viagem.id, preco), /preço/);
  assert.equal(s().cofreItens.length, 0);
  s().juntarParaDesejo(viagem.id, 500000);
  assert.equal(desejo(s, viagem.id).preco, 500000);
  const velho = s().addDesejoDaLista({ nome: 'Velho', querer: 'medio', preco: 100 });
  s().encerrarDesejoDaLista(velho.id, 'desisti');
  assert.throws(() => s().juntarParaDesejo(velho.id), /já saiu/);
});

test('a meta acompanha o nome e o preço do desejo, menos o que a pessoa mudou no Cofre', () => {
  const { s } = loja(), fone = s().addDesejoDaLista({ nome: 'Fone', querer: 'muito', preco: 30000 }), { id } = s().juntarParaDesejo(fone.id);
  s().updateDesejoDaLista(fone.id, { nome: 'Fone novo', querer: 'muito', preco: 40000 });
  assert.deepEqual([meta(s, fone.id).id, meta(s, fone.id).nome, meta(s, fone.id).valor], [id, 'Fone novo', 40000]);
  s().updateItemDoCofre(id, { ...meta(s, fone.id), valor: 45000, prazo: '2027-06-01' });
  s().updateDesejoDaLista(fone.id, { nome: 'Fone azul', querer: 'medio', preco: 50000 });
  assert.deepEqual([meta(s, fone.id).nome, meta(s, fone.id).valor, meta(s, fone.id).prazo], ['Fone azul', 45000, '2027-06-01']);
  s().updateDesejoDaLista(fone.id, { nome: 'Fone azul', querer: 'medio' });
  assert.equal(meta(s, fone.id).valor, 45000, 'tirar o preço do desejo não zera a meta');
});

test('encerrar ou apagar o desejo não mexe na meta nem no dinheiro; apagar a meta no Cofre deixa juntar de novo', () => {
  const { s } = loja(), fone = s().addDesejoDaLista({ nome: 'Fone', querer: 'muito', preco: 30000 }), { id } = s().juntarParaDesejo(fone.id);
  s().moverNaMeta(id, 5000, 'guardar');
  const cofre = plain([s().cofreItens, s().cofreLancamentos]);
  s().encerrarDesejoDaLista(fone.id, 'comprei');
  assert.deepEqual(plain([s().cofreItens, s().cofreLancamentos]), cofre);
  s().reabrirDesejoDaLista(fone.id);
  assert.equal(meta(s, fone.id).id, id, 'voltou com a mesma meta');
  s().removeItemDoCofre(id);
  assert.equal(meta(s, fone.id), undefined);
  const nova = s().juntarParaDesejo(fone.id);
  assert.notEqual(nova.id, id);
  assert.equal(lib.guardadoDe(nova, s().cofreLancamentos), 0, 'a meta nova começa do zero');
  const antes = plain(s().cofreItens);
  s().removerDesejoDaLista(fone.id);
  assert.deepEqual(plain(s().cofreItens), antes);
});

test('o total da compra vira uma saída no Cofre só quando a pessoa anota, e dá para desfazer', () => {
  const { s } = loja();
  s().addItensNaLista('mercado', 'leite');
  s().marcarItemDaLista(s().listasItens.find(item => item.nome === 'leite').id, true);
  s().terminarCompras('mercado');
  assert.equal(s().cofreLancamentos.length, 0, 'terminar as compras não lança nada');
  const lancado = s().anotarCompraNoCofre('mercado', 23050);
  assert.deepEqual([lancado.kind, lancado.valor, lancado.descricao, lancado.itemId], ['out', 23050, 'Compras · Mercado', undefined]);
  for (const valor of [0, -1, 1.5]) assert.throws(() => s().anotarCompraNoCofre('mercado', valor), /valor/);
  s().removeLancamento(lancado.id);
  assert.equal(s().cofreLancamentos.length, 0);
});

test('nada disto paga ponto, e o vínculo com a meta viaja nas cópias e no sync', () => {
  const { f, s } = loja(), antes = total(s), fone = s().addDesejoDaLista({ nome: 'Fone', querer: 'muito', preco: 30000 });
  const { id } = s().juntarParaDesejo(fone.id);
  s().moverNaMeta(id, 30000, 'guardar'); s().anotarCompraNoCofre('mercado', 100); s().encerrarDesejoDaLista(fone.id, 'comprei');
  assert.equal(total(s), antes);
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  assert.equal(lib.decodeCore(plain(lib.encodeCore(salvo))).listasItens.find(item => item.id === fone.id).metaId, id);
  assert.ok(lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }));
});
