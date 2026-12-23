import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Espelho (ADR-024), fase 3: a prateleira (validade depois de aberto, quando acaba, lista de compras, Cofre) e os recados.
// Nada aqui paga.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/tipos'; export * from './src/lib/espelho/prateleira';
  export { recadosDoEspelho } from './src/lib/recados/fontes/espelho'; export { MODULOS_DE_RECADO } from './src/lib/recados/tipos';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const chave = data => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
const ha = dias => { const data = new Date(); data.setHours(12, 0, 0, 0); data.setDate(data.getDate() - dias); return chave(data); };
const HOJE = ha(0);

const espelho = (...ligados) => {
  const f = fixture(), s = () => f.core.getState();
  s().salvarAjustesDoEspelho({ interruptores: Object.fromEntries((ligados.length ? ligados : ['pele', 'cabelo']).map(id => [id, true])) });
  return { f, s };
};
const doId = (s, id) => s().espelhoItens.find(item => item.id === id);
const recados = (s, nomes = true) => lib.recadosDoEspelho({ espelhoItens: s().espelhoItens, habits: s().habits }, new Date(), { nomes, hemisferio: 'south' });

test('produto: nome e tipo são obrigatórios; validade só as do potinho; nada paga', () => {
  const { s } = espelho();
  const antes = s().user.totalScore;
  const produto = s().addProduto({ nome: ' Protetor da manhã ', tipo: 'protetor', ativo: 'óxido de zinco', validadeMeses: 12, duracaoDias: 60 });
  assert.deepEqual(plain([produto.nome, produto.kind, produto.validadeMeses, produto.duracaoDias, produto.potes]), ['Protetor da manhã', 'produto', 12, 60, []]);
  assert.throws(() => s().addProduto({ nome: '', tipo: 'protetor' }), /nome/);
  assert.throws(() => s().addProduto({ nome: 'X', tipo: 'pocao' }), /tipo/);
  assert.throws(() => s().addProduto({ nome: 'X', tipo: 'protetor', validadeMeses: 7 }), /potinho/);
  assert.throws(() => s().addProduto({ nome: 'X', tipo: 'protetor', duracaoDias: 0 }), /duração/);
  s().abrirPote(produto.id);
  s().acabarPote(produto.id);
  assert.equal(s().user.totalScore, antes, 'produto e pote não pagam');
});

test('quem não liga um item não vê o tipo dele; perfume só com o interruptor', () => {
  const nenhum = lib.SEM_INTERRUPTORES;
  assert.deepEqual(plain(lib.tiposVisiveis(nenhum).map(tipo => tipo.id)), ['higiene', 'outro']);
  assert.ok(lib.tiposVisiveis({ ...nenhum, perfume: true }).some(tipo => tipo.id === 'perfume'));
  assert.equal(lib.produtoVisivel({ tipo: 'oleo-de-barba' }, nenhum), false);
});

test('validade depois de aberto e previsão de fim contam do dia em que abriu', () => {
  assert.equal(lib.somarMeses('2026-08-31', 6), '2027-02-28', 'não pula de mês');
  const { s } = espelho();
  const produto = s().addProduto({ nome: 'Sérum', tipo: 'serum', validadeMeses: 3, duracaoDias: 60 });
  s().abrirPote(produto.id, '2026-01-10');
  const atual = lib.situacaoDoProduto(doId(s, produto.id), '2026-03-05');
  assert.deepEqual(plain([atual.fim, atual.faltam, atual.perto, atual.validade, atual.vencido]), ['2026-03-11', 6, true, '2026-04-10', false]);
  assert.equal(lib.situacaoDoProduto(doId(s, produto.id), '2026-04-11').vencido, true);
});

test('com dois potes acabados, a duração real passa na frente do que a pessoa disse', () => {
  const { s } = espelho();
  const produto = s().addProduto({ nome: 'Shampoo', tipo: 'shampoo', duracaoDias: 90 });
  s().abrirPote(produto.id, '2026-01-01');
  s().abrirPote(produto.id, '2026-02-01');
  assert.equal(doId(s, produto.id).potes[0].acabou, '2026-02-01', 'abrir outro fecha o anterior');
  assert.equal(lib.duracaoEmDias(doId(s, produto.id)), 90, 'um pote só ainda não basta');
  s().acabarPote(produto.id, '2026-03-11');
  assert.equal(lib.duracaoReal(doId(s, produto.id)), 35);
  assert.equal(lib.duracaoEmDias(doId(s, produto.id)), 35);
  assert.throws(() => s().acabarPote(produto.id), /pote aberto/);
  assert.throws(() => s().abrirPote(produto.id, '2999-01-01'), /futuro/);
});

test('lista de compras: entra, sai ao abrir um pote novo e ao arquivar', () => {
  const { s } = espelho();
  const produto = s().addProduto({ nome: 'Hidratante', tipo: 'hidratante', funcionou: 'nao' });
  s().porNaListaDeCompras(produto.id, true);
  assert.equal(doId(s, produto.id).naLista, true);
  s().updateProduto(produto.id, { nome: 'Hidratante', tipo: 'hidratante', funcionou: 'nao' });
  assert.equal(doId(s, produto.id).naLista, true, 'ajustar não tira da lista');
  s().abrirPote(produto.id);
  assert.equal(doId(s, produto.id).naLista, undefined);
  s().porNaListaDeCompras(produto.id, true);
  s().arquivarProduto(produto.id, true);
  assert.equal(doId(s, produto.id).naLista, undefined);
  s().removerProduto(produto.id);
  assert.equal(doId(s, produto.id), undefined);
});

test('o preço do pote vai ao Cofre uma vez só', () => {
  const { s } = espelho();
  const produto = s().addProduto({ nome: 'Protetor', tipo: 'protetor' });
  const sem = s().abrirPote(produto.id, '2026-02-01'), com = s().abrirPote(produto.id, '2026-03-01', 5990);
  assert.throws(() => s().lancarPoteNoCofre(produto.id, sem.id), /não tem valor/);
  const antes = s().cofreLancamentos.length, pontos = s().user.totalScore;
  const id = s().lancarPoteNoCofre(produto.id, com.id);
  const entrada = s().cofreLancamentos.find(item => item.id === id);
  assert.deepEqual(plain([entrada.kind, entrada.valor, entrada.dia, entrada.descricao]), ['out', 5990, '2026-03-01', 'Protetor']);
  assert.throws(() => s().lancarPoteNoCofre(produto.id, com.id), /já está no Cofre/);
  assert.equal(s().cofreLancamentos.length, antes + 1);
  assert.equal(s().user.totalScore, pontos);
});

test('recados: acabando e vencido, com o nome só quando a pessoa deixa', () => {
  const { s } = espelho();
  assert.ok(lib.MODULOS_DE_RECADO.some(item => item.id === 'espelho'));
  const produto = s().addProduto({ nome: 'Ácido Secreto', tipo: 'serum', validadeMeses: 3, duracaoDias: 100 });
  s().abrirPote(produto.id, ha(98));
  const com = recados(s);
  assert.deepEqual(plain(com.map(item => item.id.split(':')[1]).sort()), ['acabando', 'validade']);
  assert.ok(com.every(item => item.modulo === 'espelho' && item.acao.rota === '/espelho?aba=prateleira'));
  assert.match(JSON.stringify(plain(com)), /Ácido Secreto/);
  assert.ok(!JSON.stringify(plain(recados(s, false))).includes('Ácido'), 'nomes desligados: texto genérico');
  s().salvarAjustesDoEspelho({ interruptores: { pele: false } });
  assert.equal(recados(s).length, 0, 'desligou a pele: o sérum some dos recados');
});

test('recados: a manutenção que passou do prazo vira convite, sem nome de profissional', () => {
  const { s } = espelho('cabelo');
  const pro = s().addProfissional({ nome: 'Zé Segredo', funcao: 'barbeiro' });
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo', ha(40));
  s().definirProfissionalDaManutencao(corte.id, pro.id);
  const [recado] = recados(s);
  assert.deepEqual(plain([recado.tipo, recado.titulo]), ['convite', 'Corte de cabelo: faz 40 dias']);
  assert.ok(!JSON.stringify(plain(recados(s))).includes('Segredo'));
  s().fazerManutencao(corte.id, HOJE);
  assert.equal(recados(s).length, 0, 'feito: o recado some');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o produto viaja nas linhas do servidor e a tabela aceita o tipo novo', async () => {
  const { f, s } = espelho();
  s().abrirPote(s().addProduto({ nome: 'Protetor', tipo: 'protetor' }).id);
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas.some(linha => linha.table === 'self_care_items' && linha.kind === 'produto'));
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  await db.query(`insert into progress_sync.self_care_items(user_id, id, kind, rev, data) values($1, 'p', 'produto', 1, '{}'::jsonb)`, [userId]);
});

// ---------- A prateleira viva (22/12/2026) ----------

test('a prateleira viva: quanto resta no frasco, a frase, a ordem fixa e quem aparece primeiro', () => {
  const { s } = espelho();
  const por = (nome, tipo, extra, aberto) => { const { id } = s().addProduto({ nome, tipo, ...extra }); if (aberto !== undefined) s().abrirPote(id, ha(aberto)); return id; };
  const shampoo = por('Menta', 'shampoo', { duracaoDias: 40 }, 30), serum = por('Noite', 'serum', {}, 5), protetor = por('Sol', 'protetor', { duracaoDias: 50 }), limpador = por('Bruma', 'limpador', { validadeMeses: 3 }, 200);
  const ver = id => { const produto = doId(s, id), situacao = lib.situacaoDoProduto(produto, HOJE); return [lib.restaNoPote(produto, situacao), lib.comoEsta(situacao)]; };
  assert.deepEqual(plain(ver(shampoo)), [.25, 'Dá para mais 10 dias']);
  assert.deepEqual(plain(ver(serum)), [null, 'Aberto, sem previsão de fim'], 'sem duração, não se inventa conta');
  assert.deepEqual(plain(ver(protetor)), [0, 'Nenhum pote aberto']);
  assert.equal(ver(limpador)[1], 'Passou da validade depois de aberto');
  const produtos = [shampoo, serum, protetor, limpador].map(id => doId(s, id)), ordem = lib.TIPOS_DE_PRODUTO.map(tipo => tipo.id);
  const lugares = plain(lib.naPrateleira(produtos)).map(produto => ordem.indexOf(produto.tipo));
  assert.deepEqual(lugares, [...lugares].sort((a, b) => a - b), 'por tipo, sempre no mesmo lugar');
  assert.equal(lib.quemOlharPrimeiro(produtos, HOJE), limpador, 'o vencido vem primeiro');
  assert.equal(lib.quemOlharPrimeiro(produtos.filter(produto => produto.id !== limpador), HOJE), shampoo, 'depois o que acaba antes');
  assert.equal(lib.quemOlharPrimeiro([], HOJE), undefined);
});
