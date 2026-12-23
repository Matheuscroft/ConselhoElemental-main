import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Listas (ADR-028), fase 2: o que o Espelho, a Botica, o Caldeirão e a Morada pedem para comprar, e as roupas do Espelho em Desejos.
// O item e o estoque continuam no módulo; a lista guarda só o pedido. Nada aqui paga.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/tipos'; export * from './src/lib/listas/origens'; export { osDeSempre } from './src/lib/listas/regras';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { encodeCore, decodeCore } from './src/lib/domain/format2';
  export { readBoticaSettings, estoqueDe } from './src/lib/botica/itens';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const mod = { exports: {} };
const req = (await import('node:module')).createRequire(import.meta.url);
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, req);
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const fontes = s => ({ espelhoItens: s().espelhoItens, botica: s().boticaSettings(), pantryFoods: s().pantryFoods, moradaItens: s().moradaItens });
const mercado = s => plain(lib.itensComPedidos(s().listasItens, 'mercado', fontes(s)));
const nomes = s => mercado(s).map(item => item.nome).sort();
const achar = (s, nome) => mercado(s).find(item => item.nome === nome);
const total = s => s().user.xp_earth + s().user.xp_water + s().user.xp_fire + s().user.xp_air;
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const ligarEspelho = s => s().salvarAjustesDoEspelho({ interruptores: { pele: true, cabelo: true, roupas: true } });
const remedio = (s, extra = {}) => s().saveBoticaItem({
  nome: 'Vitamina D', forma: 'capsula', categoria: 'suplemento', necessario: false, horarios: [{ hora: '08:00', dose: 1 }],
  recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, inicio: '2026-01-01', ...extra,
});
const alimento = (s, nome = 'Aveia em flocos') => s().savePantryFood({ nome, base: 'g', medidas: [], kcal: 380, proteina: 14, carbo: 66, gordura: 7, fibra: 9, sodio: 5, acucares: 1 });

test('Espelho: a marca "na lista" é uma só; o pedido aparece no mercado sem cópia e some quando ela sai', () => {
  const { s } = loja();
  ligarEspelho(s);
  const protetor = s().addProduto({ nome: 'Protetor', tipo: 'protetor' });
  assert.deepEqual(nomes(s), []);
  s().porNaListaDeCompras(protetor.id, true);
  assert.equal(achar(s, 'Protetor').corredor, 'higiene');
  assert.equal(lib.seloDaOrigem(fontes(s), achar(s, 'Protetor')), 'Do Espelho');
  assert.equal(s().listasItens.length, 0, 'nada foi copiado');
  s().updateProduto(protetor.id, { nome: 'Protetor FPS 60', tipo: 'protetor' });
  assert.deepEqual(nomes(s), ['Protetor FPS 60'], 'o nome vem de lá');
  s().removerItemDaLista(achar(s, 'Protetor FPS 60').id);
  assert.equal(s().espelhoItens.find(item => item.id === protetor.id).naLista, undefined, 'tirar aqui tira lá');
  assert.deepEqual(nomes(s), []);
});

test('Espelho: comprar tira a marca e não abre o pote; o que faltou segue pedido; abrir o pote lá esquece o carrinho', () => {
  const { s } = loja();
  ligarEspelho(s);
  const a = s().addProduto({ nome: 'Shampoo', tipo: 'shampoo' }), b = s().addProduto({ nome: 'Protetor', tipo: 'protetor' });
  s().porNaListaDeCompras(a.id, true); s().porNaListaDeCompras(b.id, true);
  s().updateItemDaLista(achar(s, 'Shampoo').id, { nome: 'outro nome', quantidade: 2 });
  assert.equal(achar(s, 'Shampoo').quantidade, 2, 'a quantidade é da lista; o nome, não');
  s().marcarItemDaLista(achar(s, 'Shampoo').id, true);
  s().quantoTrouxe(achar(s, 'Shampoo').id, 1);
  s().marcarItemDaLista(achar(s, 'Protetor').id, true);
  const compra = s().terminarCompras('mercado');
  assert.equal(compra.comprados, 2);
  assert.deepEqual(plain(compra.faltaram.map(item => item.nome)), ['Shampoo']);
  assert.equal(achar(s, 'Shampoo').quantidade, 1);
  assert.equal(achar(s, 'Shampoo').marcado, undefined);
  const produto = id => s().espelhoItens.find(item => item.id === id);
  assert.equal(produto(b.id).naLista, undefined);
  assert.equal(produto(b.id).potes.length, 0, 'abrir o pote é gesto do Espelho');
  assert.equal(produto(a.id).naLista, true);
  s().marcarItemDaLista(achar(s, 'Shampoo').id, true);
  s().abrirPote(a.id);
  assert.deepEqual(nomes(s), []);
  s().porNaListaDeCompras(a.id, true);
  assert.equal(achar(s, 'Shampoo').marcado, undefined, 'pedir de novo recomeça fora do carrinho');
  assert.equal(lib.osDeSempre(s().listasItens, 'mercado').length, 0, 'produto do Espelho volta por lá');
});

test('Espelho: produto arquivado, apagado ou de interruptor desligado não aparece no mercado', () => {
  const { s } = loja();
  ligarEspelho(s);
  const a = s().addProduto({ nome: 'Shampoo', tipo: 'shampoo' });
  s().porNaListaDeCompras(a.id, true);
  s().marcarItemDaLista(achar(s, 'Shampoo').id, true);
  s().salvarAjustesDoEspelho({ interruptores: { cabelo: false } });
  assert.deepEqual(nomes(s), []);
  s().salvarAjustesDoEspelho({ interruptores: { cabelo: true } });
  assert.deepEqual(nomes(s), ['Shampoo']);
  s().arquivarProduto(a.id, true);
  assert.deepEqual(nomes(s), []);
  s().removerProduto(a.id);
  assert.ok(!s().listasItens.some(item => item.kind === 'item'), 'não sobra pedido de produto apagado');
  s().addItensNaLista('mercado', 'leite');
  s().porNaListaDeCompras(s().addProduto({ nome: 'Creme', tipo: 'hidratante' }).id, true);
  s().marcarItemDaLista(achar(s, 'Creme').id, true);
  s().apagarTudoDoEspelho();
  assert.deepEqual(plain(s().listasItens.filter(item => item.kind === 'item').map(item => item.nome)), ['leite'], 'apagar tudo do Espelho leva os pedidos dele e só eles');
});

test('Botica: o pedido aponta para o item, a compra oferece o estoque e só soma se a pessoa disser quanto', () => {
  const { s } = loja(), item = remedio(s), estoque = () => lib.estoqueDe(item, s().boticaSettings(), []);
  assert.equal(s().pedirNaLista({ modulo: 'botica', id: item.id }).jaEstava, false);
  assert.equal(s().pedirNaLista({ modulo: 'botica', id: item.id }).jaEstava, true, 'não repete');
  assert.equal(mercado(s).length, 1);
  assert.equal(lib.seloDaOrigem(fontes(s), achar(s, 'Vitamina D')), 'Dos Elixires');
  remedioRenomeado(s, item);
  assert.deepEqual(nomes(s), ['Vitamina D3']);
  s().marcarItemDaLista(achar(s, 'Vitamina D3').id, true);
  const antes = estoque(), compra = s().terminarCompras('mercado');
  assert.deepEqual(plain(compra.daBotica), [{ itemId: item.id, nome: 'Vitamina D3' }]);
  assert.equal(estoque(), antes, 'a lista não mexe no estoque');
  s().addBoticaPurchase(item.id, 30);
  assert.equal(estoque(), antes + 30);
  assert.ok(!s().listasItens.some(outro => outro.kind === 'sempre'), 'remédio não fica guardado em "os de sempre"');
  assert.equal(s().pedirNaLista({ modulo: 'botica', id: item.id }).jaEstava, false, 'dá para pedir de novo');
});
const remedioRenomeado = (s, item) => s().saveBoticaItem({ ...item, nome: 'Vitamina D3' }, item.id);

test('Botica: item que não se conta não oferece estoque, e o arquivado fica com o último nome', () => {
  const { s } = loja(), pomada = remedio(s, { nome: 'Pomada', forma: 'pomada', categoria: 'cuidado' }), item = remedio(s);
  s().pedirNaLista({ modulo: 'botica', id: pomada.id }); s().pedirNaLista({ modulo: 'botica', id: item.id });
  s().setBoticaItemArchived(item.id, true);
  assert.deepEqual(nomes(s), ['Pomada', 'Vitamina D']);
  assert.throws(() => s().pedirNaLista({ modulo: 'botica', id: 'nao-existe' }), /não encontrado/);
  for (const nome of ['Pomada', 'Vitamina D']) s().marcarItemDaLista(achar(s, nome).id, true);
  assert.deepEqual(plain(s().terminarCompras('mercado').daBotica), []);
});

test('Caldeirão: o alimento da despensa entra uma vez, e o que já estava escrito à mão só ganha a origem', () => {
  const { s } = loja(), aveia = alimento(s), leite = alimento(s, 'Leite');
  s().addItensNaLista('mercado', '2 leite');
  const escrito = achar(s, 'leite').id;
  assert.equal(s().pedirNaLista({ modulo: 'caldeirao', id: leite.id }).jaEstava, true);
  assert.equal(mercado(s).length, 1);
  assert.equal(achar(s, 'Leite').id, escrito);
  assert.equal(achar(s, 'Leite').quantidade, 2);
  s().pedirNaLista({ modulo: 'caldeirao', id: aveia.id });
  assert.deepEqual(plain(s().addItensNaLista('mercado', 'aveia em flocos').repetidos), ['aveia em flocos']);
  assert.notEqual(achar(s, 'Aveia em flocos').corredor, 'outros');
  s().marcarItemDaLista(achar(s, 'Aveia em flocos').id, true);
  s().terminarCompras('mercado');
  assert.deepEqual(plain(lib.osDeSempre(s().listasItens, 'mercado').map(item => item.nome)), ['Aveia em flocos']);
});

test('Morada: a peça mostra o bem, a casa vai para Limpeza e o mesmo bem não repete a peça', () => {
  const { s } = loja(), filtro = s().addBem({ nome: 'Filtro da cozinha', tipo: 'filtro' }), geladeira = s().addBem({ nome: 'Geladeira', tipo: 'eletrodomestico' });
  assert.equal(s().pedirNaLista({ modulo: 'morada', id: filtro.id }, ' Refil ').jaEstava, false);
  assert.equal(s().pedirNaLista({ modulo: 'morada', id: filtro.id }, 'refil').jaEstava, true);
  assert.equal(s().pedirNaLista({ modulo: 'morada', id: geladeira.id }, 'Refil').jaEstava, false, 'outro bem, outra peça');
  s().pedirNaLista({ modulo: 'morada' }, 'Pó mágico');
  assert.deepEqual(mercado(s).map(item => lib.seloDaOrigem(fontes(s), item)), ['Da Morada · Filtro da cozinha', 'Da Morada · Geladeira', 'Da Morada']);
  assert.equal(achar(s, 'Pó mágico').corredor, 'limpeza');
  assert.throws(() => s().pedirNaLista({ modulo: 'morada' }, '  '), /Escreva/);
  assert.throws(() => s().pedirNaLista({ modulo: 'morada', id: 'nao-existe' }, 'Refil'), /Bem não encontrado/);
  s().updateItemDaLista(achar(s, 'Pó mágico').id, { nome: 'Pó de limpeza' });
  assert.ok(achar(s, 'Pó de limpeza'), 'na Morada o nome é da lista');
});

test('Boca: a escova só entra na lista quando a pessoa pede; comprar não conta como troca e não paga', () => {
  const { s } = loja(), troca = s().addManutencaoDoCatalogo('troca-da-escova', '2026-01-01'), origem = { modulo: 'boca', id: troca.id }, antes = [total(s), s().user.prana];
  assert.deepEqual(nomes(s), [], 'atrasada, continua só um aviso');
  assert.equal(s().pedirNaLista(origem).jaEstava, false);
  assert.equal(s().pedirNaLista(origem).jaEstava, true, 'pedir duas vezes não repete');
  assert.deepEqual(nomes(s), ['Escova de dente']);
  assert.equal(achar(s, 'Escova de dente').corredor, 'higiene');
  assert.equal(lib.seloDaOrigem(fontes(s), achar(s, 'Escova de dente')), 'Da Boca');
  s().marcarItemDaLista(achar(s, 'Escova de dente').id, true);
  assert.equal(s().terminarCompras('mercado').pontos, 0);
  assert.deepEqual(nomes(s), []);
  assert.equal(s().espelhoItens.find(item => item.id === troca.id).ultimaVez, '2026-01-01', 'a troca é o "Troquei" da Boca');
  assert.deepEqual([total(s), s().user.prana], antes);
  assert.equal(lib.osDeSempre(s().listasItens, 'mercado').length, 0, 'ela é pedida de novo na Boca');
});

test('Boca: a escova escrita à mão só ganha a origem, e só a troca da escova em uso pode pedir', () => {
  const { s } = loja(), troca = s().addManutencaoDoCatalogo('troca-da-escova');
  s().addItensNaLista('mercado', 'escova de dente');
  assert.equal(s().pedirNaLista({ modulo: 'boca', id: troca.id }).jaEstava, true);
  assert.equal(mercado(s).length, 1);
  s().removerItemDaLista(mercado(s)[0].id);
  assert.deepEqual(nomes(s), []);
  s().arquivarManutencao(troca.id, true);
  assert.throws(() => s().pedirNaLista({ modulo: 'boca', id: troca.id }), /Item não encontrado/);
  assert.throws(() => s().pedirNaLista({ modulo: 'boca', id: 'nao-existe' }), /Item não encontrado/);
});

test('pedir, marcar e comprar o que os módulos pedem não paga nada', () => {
  const { s } = loja();
  ligarEspelho(s);
  const item = remedio(s), comida = alimento(s), produto = s().addProduto({ nome: 'Shampoo', tipo: 'shampoo' });
  const roupa = s().addDesejo({ nome: 'Jaqueta', categoria: 'outro' }), antes = [total(s), s().user.prana];
  s().pedirNaLista({ modulo: 'botica', id: item.id }); s().pedirNaLista({ modulo: 'caldeirao', id: comida.id });
  s().pedirNaLista({ modulo: 'espelho', id: produto.id }); s().pedirNaLista({ modulo: 'morada' }, 'Esponja');
  for (const outro of mercado(s)) s().marcarItemDaLista(outro.id, true);
  const compra = s().terminarCompras('mercado');
  s().comprarDesejo(roupa.id);
  assert.equal(compra.comprados, 4);
  assert.equal(compra.pontos, 0);
  assert.deepEqual([total(s), s().user.prana], antes);
});

test('roupas que quero: aparecem em Desejos só com o interruptor ligado e viram peça ao comprar', () => {
  const { s } = loja(), roupas = () => plain(lib.roupasDesejadas(s().espelhoItens).map(item => item.nome));
  ligarEspelho(s);
  const jaqueta = s().addDesejo({ nome: 'Jaqueta', categoria: 'outro' });
  s().addDesejoDaLista({ nome: 'Fone', querer: 'muito' });
  assert.deepEqual(roupas(), ['Jaqueta']);
  assert.ok(!s().listasItens.some(item => item.nome === 'Jaqueta'), 'sem cópia nas Listas');
  s().salvarAjustesDoEspelho({ interruptores: { roupas: false } });
  assert.deepEqual(roupas(), []);
  s().salvarAjustesDoEspelho({ interruptores: { roupas: true } });
  s().comprarDesejo(jaqueta.id);
  assert.deepEqual(roupas(), []);
  assert.ok(s().espelhoItens.some(item => item.kind === 'peca' && item.nome === 'Jaqueta'));
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(() => db?.close());
const clientFor = userId => ({ rpc: async (name, args) => {
  const named = Object.keys(args ?? {});
  try {
    const { rows } = await userQuery(db, userId, `select public.${name}(${named.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, named.map(k => args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]));
    return { data: rows[0].r, error: null };
  } catch (error) { return { data: null, error: { message: error.message } }; }
} });

test('dois aparelhos: o mesmo pedido chega a um só, marcar num vale no outro, e pedir de novo depois de comprar volta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  ligarEspelho(celular.s);
  const produto = celular.s().addProduto({ nome: 'Shampoo', tipo: 'shampoo' }), comida = alimento(celular.s);
  await celular.sync(); await note.sync();
  celular.s().pedirNaLista({ modulo: 'caldeirao', id: comida.id }); note.s().pedirNaLista({ modulo: 'caldeirao', id: comida.id });
  celular.s().porNaListaDeCompras(produto.id, true);
  await celular.sync(); await note.sync(); await celular.sync();
  for (const { s } of [celular, note]) assert.deepEqual(nomes(s), ['Aveia em flocos', 'Shampoo']);
  note.s().marcarItemDaLista(achar(note.s, 'Shampoo').id, true);
  await note.sync(); await celular.sync();
  assert.equal(achar(celular.s, 'Shampoo').marcado, true);
  celular.s().terminarCompras('mercado');
  await celular.sync(); await note.sync();
  assert.deepEqual(nomes(note.s), ['Aveia em flocos']);
  note.s().porNaListaDeCompras(produto.id, true);
  await note.sync(); await celular.sync();
  assert.deepEqual(nomes(celular.s), ['Aveia em flocos', 'Shampoo']);
  assert.equal(achar(celular.s, 'Shampoo').marcado, undefined, 'volta fora do carrinho');
});
