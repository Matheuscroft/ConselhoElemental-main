import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { fixture } from '../backup/load-progress.mjs';

// Mala de viagem (ADR-028, fase 3): os modelos, a cópia de cada viagem, a ida e a volta, e o servidor sem SQL novo.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/mala'; export { itensDaLista, listasDe } from './src/lib/listas/tipos';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const mod = { exports: {} };
const req = (await import('node:module')).createRequire(import.meta.url);
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, req);
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const loja = () => {
  const f = fixture(), s = () => f.core.getState();
  const itens = id => lib.itensDaLista(s().listasItens, id), lista = id => lib.listasDe(s().listasItens).find(outra => outra.id === id);
  return { f, s, itens, lista, nomes: id => plain(itens(id).map(item => item.nome)), resumo: id => lib.resumoDaMala(lista(id), itens(id)), acha: (id, nome) => itens(id).find(item => item.nome === nome) };
};

test('modelos prontos: nada é gravado até a pessoa usar, e nenhum item se repete dentro do modelo', () => {
  const { s } = loja();
  assert.deepEqual(plain(lib.modelosDeMala(s().listasItens).map(modelo => [modelo.titulo, modelo.gravado])), [['Praia', false], ['Trabalho', false], ['Fim de semana', false], ['Frio', false]]);
  assert.equal(s().listasItens.length, 0);
  for (const modelo of lib.MALAS_PRONTAS) assert.equal(new Set(modelo.itens.map(nome => lib.idDoItemPronto(modelo.id, nome))).size, modelo.itens.length, modelo.titulo);
});

test('fazer a mala copia o modelo com as quantidades; mexer na mala não muda o modelo, nem o contrário', () => {
  const { s, nomes, lista, acha } = loja(), mala = s().fazerMala('mala:fim-de-semana', '  Sítio  '), outra = s().fazerMala('mala:fim-de-semana');
  assert.deepEqual([mala.titulo, outra.titulo], ['Sítio', 'Fim de semana']);
  assert.equal(nomes(mala.id).length, lib.malaPronta('mala:fim-de-semana').itens.length);
  assert.equal(acha(mala.id, 'camisetas').quantidade, 2);
  assert.equal(lista('mala:fim-de-semana'), undefined, 'usar não grava o modelo');
  s().removerItemDaLista(acha(mala.id, 'Tênis').id);
  assert.ok(!nomes(mala.id).includes('Tênis') && nomes(outra.id).includes('Tênis'));
  s().addItensNaLista(mala.id, 'Violão');
  assert.ok(!nomes(outra.id).includes('Violão'));
  s().ajustarModeloDeMala('mala:fim-de-semana');
  s().addItensNaLista('mala:fim-de-semana', 'Repelente');
  assert.ok(!nomes(mala.id).includes('Repelente'));
  assert.ok(nomes(s().fazerMala('mala:fim-de-semana').id).includes('Repelente'));
  assert.throws(() => s().fazerMala('mala:lua'), /não encontrado/);
});

test('ajustar grava uma vez só, com ids fixos; dois aparelhos chegam ao mesmo e tirar traz o original', () => {
  const a = loja(), b = loja();
  for (const { s } of [a, b]) { s().ajustarModeloDeMala('mala:praia'); s().ajustarModeloDeMala('mala:praia'); }
  assert.deepEqual(plain(a.s().listasItens), plain(b.s().listasItens));
  assert.equal(a.itens('mala:praia').length, lib.malaPronta('mala:praia').itens.length);
  a.s().addItensNaLista('mala:praia', 'Prancha');
  assert.equal(lib.itensDoModelo(a.s().listasItens, 'mala:praia').at(-1).nome, 'Prancha');
  a.s().removerListaPessoal('mala:praia');
  assert.equal(a.s().listasItens.length, 0);
  assert.ok(!lib.itensDoModelo(a.s().listasItens, 'mala:praia').some(item => item.nome === 'Prancha'));
});

test('modelo da pessoa: pede nome, aparece depois dos prontos e apagar não leva as malas feitas', () => {
  const { s, nomes } = loja();
  assert.throws(() => s().criarModeloDeMala('  '), /nome/);
  const modelo = s().criarModeloDeMala('Acampamento');
  s().addItensNaLista(modelo.id, 'Barraca\nLanterna');
  assert.equal(lib.modelosDeMala(s().listasItens).at(-1).titulo, 'Acampamento');
  const mala = s().fazerMala(modelo.id);
  assert.deepEqual(plain(lib.viagensDe(s().listasItens).map(viagem => viagem.id)), [mala.id], 'modelo não é viagem');
  s().removerListaPessoal(modelo.id);
  assert.deepEqual(nomes(mala.id), ['Barraca', 'Lanterna']);
});

test('ida e volta: na volta só o que foi, desmarcado; voltar para a ida traz tudo como estava', () => {
  const { s, resumo, lista, itens, acha } = loja(), modelo = s().criarModeloDeMala('Curta');
  s().addItensNaLista(modelo.id, 'Escova\nMeias\nLivro');
  const { id } = s().fazerMala(modelo.id);
  assert.throws(() => s().virarMala(id, true), /Marque/);
  assert.throws(() => s().virarMala(modelo.id, true), /não é a mala/);
  s().marcarItemDaLista(acha(id, 'Escova').id, true); s().marcarItemDaLista(acha(id, 'Meias').id, true);
  assert.equal(resumo(id).texto, '2 de 3 na mala');
  const ida = plain(itens(id));
  s().virarMala(id, true);
  assert.deepEqual([lista(id).volta, resumo(id).texto], [true, '0 de 2 de volta na mala']);
  s().virarMala(id, true);
  assert.equal(resumo(id).total, 2, 'virar de novo não muda nada');
  s().virarMala(id, false);
  assert.deepEqual(plain(itens(id)), ida);
  s().virarMala(id, true); s().addItensNaLista(id, 'Lembrancinha');
  for (const nome of ['Escova', 'Meias', 'Lembrancinha']) s().marcarItemDaLista(acha(id, nome).id, true);
  assert.equal(resumo(id).texto, 'Tudo de volta');
  s().removerListaPessoal(id);
  assert.equal(itens(id).length, 0);
  assert.ok(lista(modelo.id));
});

test('nada paga, viaja nas cópias e o servidor aceita como está', async () => {
  const { f, s, acha } = loja(), xp = () => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel]; }, antes = xp();
  s().ajustarModeloDeMala('mala:frio');
  const { id } = s().fazerMala('mala:frio');
  s().marcarItemDaLista(acha(id, 'Casaco').id, true); s().virarMala(id, true);
  assert.deepEqual(xp(), antes);
  const salvo = plain(f.core.persist.getOptions().partialize(s())), core = plain(lib.encodeCore(salvo)), volta = lib.decodeCore(core).listasItens;
  assert.deepEqual(plain(volta), plain(s().listasItens));
  const progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.ok(lib.recordsFaithfully(progresso));
  const linhas = lib.toRecords(progresso).filter(registro => registro.table === 'list_items');
  assert.equal(linhas.length, s().listasItens.length);
  const db = await createAccountDatabase();
  try {
    const conta = randomUUID();
    await db.query('insert into auth.users(id) values($1)', [conta]);
    await userQuery(db, conta, 'select public.sync_push($1,$2,$3::jsonb) as value', [conta, randomUUID(), JSON.stringify(linhas.map(linha => ({ ...plain(linha), baseRev: null })))]);
    assert.equal((await db.query('select count(*)::int as n from progress_sync.list_items where user_id=$1', [conta])).rows[0].n, linhas.length);
  } finally { await db.close(); }
});
