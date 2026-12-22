import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Espelho (ADR-024), fase 4: o guarda-roupa. Peças, diário do que vesti, looks, desejos, o encargo de costureira e o recado
// das paradas. Nada paga, fora o encargo (que paga como qualquer encargo).
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/tipos'; export * from './src/lib/espelho/guarda-roupa';
  export { recadosDoEspelho } from './src/lib/recados/fontes/espelho';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const chave = data => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
const ha = dias => { const data = new Date(); data.setHours(12, 0, 0, 0); data.setDate(data.getDate() - dias); return chave(data); };
const HOJE = ha(0);

const roupeiro = () => {
  const f = fixture(), s = () => f.core.getState();
  s().salvarAjustesDoEspelho({ interruptores: { roupas: true } });
  return { f, s };
};
const doId = (s, id) => s().espelhoItens.find(item => item.id === id);
const usos = s => s().espelhoItens.filter(item => item.kind === 'uso');

test('peça, look, uso e desejo não pagam', () => {
  const { s } = roupeiro();
  const antes = s().user.totalScore;
  const peca = s().addPeca({ nome: ' Calça azul ', categoria: 'calca', cor: 'azul', ocasiao: 'trabalho' });
  assert.deepEqual(plain([peca.nome, peca.categoria, peca.cadastro]), ['Calça azul', 'calca', HOJE]);
  s().usei([peca.id]);
  s().salvarLook({ nome: 'Segunda', pecaIds: [peca.id] });
  s().comprarDesejo(s().addDesejo({ nome: 'Tênis', categoria: 'calcado', preco: 25000, link: 'https://loja.exemplo' }).id);
  assert.equal(s().user.totalScore, antes);
  assert.equal(s().cofreLancamentos.length, 0, 'compra não vai sozinha ao Cofre');
  assert.throws(() => s().addPeca({ nome: '', categoria: 'calca' }), /nome/);
  assert.throws(() => s().addPeca({ nome: 'X', categoria: 'nave' }), /categoria/);
  assert.throws(() => s().addPeca({ nome: 'X', categoria: 'calca', compradaEm: '2999-01-01' }), /futuro/);
  assert.throws(() => s().addDesejo({ nome: 'X', categoria: 'calca', link: 'javascript:alert(1)' }), /http/);
});

test('o diário tem um registro por dia e "usei hoje" junta as peças nele', () => {
  const { s } = roupeiro();
  const a = s().addPeca({ nome: 'A', categoria: 'camisa' }), b = s().addPeca({ nome: 'B', categoria: 'calca' });
  s().usei([a.id]); s().usei([b.id, a.id]);
  assert.equal(usos(s).length, 1);
  assert.deepEqual(plain(usos(s)[0].pecaIds), [a.id, b.id]);
  s().salvarUso({ dia: HOJE, pecaIds: [b.id], ocasiao: 'festa', nota: 'bom' });
  assert.deepEqual(plain([usos(s)[0].pecaIds, usos(s)[0].ocasiao]), [[b.id], 'festa']);
  s().salvarUso({ dia: HOJE, pecaIds: [] });
  assert.equal(usos(s).length, 0, 'sem peça, o dia sai');
  assert.throws(() => s().usei([a.id], '2999-01-01'), /futuro/);
  assert.throws(() => s().usei(['nao-existe']), /Peça/);
  assert.throws(() => s().salvarUso({ dia: HOJE, pecaIds: [a.id], momentoId: 'x' }), /Rolê/);
});

test('parada: meio ano sem uso; a recém-cadastrada e a que saiu não contam', () => {
  const { s } = roupeiro();
  const peca = s().addPeca({ nome: 'Casaco', categoria: 'agasalho' });
  const paradas = dia => lib.pecasParadas(s().espelhoItens, dia);
  assert.equal(paradas(HOJE).length, 0);
  const daqui = lib.diasSemUsar(HOJE, '2027-12-01');
  assert.deepEqual(plain(paradas('2027-12-01').map(item => [item.peca.id, item.dias, item.nunca])), [[peca.id, daqui, true]]);
  s().usei([peca.id]);
  assert.equal(paradas('2027-12-01')[0].nunca, false);
  s().darSaidaNaPeca(peca.id, 'doada');
  assert.equal(paradas('2027-12-01').length, 0);
  s().darSaidaNaPeca(peca.id, null);
  assert.equal(doId(s, peca.id).saida, undefined);
});

test('apagar a peça tira dos looks e do diário e devolve as fotos; arquivar não apaga', () => {
  const { s } = roupeiro();
  const a = s().addPeca({ nome: 'A', categoria: 'camisa', foto: 'foto:u/a.jpg' }), b = s().addPeca({ nome: 'B', categoria: 'calca' });
  s().salvarLook({ nome: 'Só a A', pecaIds: [a.id], foto: 'foto:u/l.jpg' });
  s().salvarLook({ nome: 'As duas', pecaIds: [a.id, b.id] });
  s().usei([a.id, b.id]);
  assert.deepEqual(plain(s().removerPeca(a.id).sort()), ['foto:u/a.jpg', 'foto:u/l.jpg']);
  const looks = s().espelhoItens.filter(item => item.kind === 'look');
  assert.deepEqual(plain(looks.map(item => [item.nome, item.pecaIds])), [['As duas', [b.id]]]);
  assert.deepEqual(plain(usos(s)[0].pecaIds), [b.id]);
});

test('costureira vira um encargo comum com a peça anotada; um aberto por vez', () => {
  const { s } = roupeiro();
  const peca = s().addPeca({ nome: 'Calça', categoria: 'calca' }), antes = s().user.totalScore;
  s().pedirCuidadoDaPeca(peca.id, 'costureira', HOJE);
  const tarefa = s().tasks.find(item => item.id === doId(s, peca.id).encargoId);
  assert.deepEqual(plain([tarefa.title, tarefa.areaId, tarefa.subareaId]), ['Costureira · Calça', lib.AREA_CUIDADO, lib.SUBAREA_ROUPAS]);
  assert.equal(s().user.totalScore, antes, 'criar o encargo não paga');
  assert.throws(() => s().pedirCuidadoDaPeca(peca.id, 'lavanderia', HOJE), /aberto/);
  assert.throws(() => s().pedirCuidadoDaPeca(peca.id, 'costureira', '2000-01-01'), /hoje/);
  s().updatePeca(peca.id, { nome: 'Calça', categoria: 'calca' });
  assert.equal(doId(s, peca.id).encargoId, tarefa.id, 'ajustar não perde o encargo');
});

test('recado das paradas: uma vez por mês, sem nome de peça, só com roupas ligado', () => {
  const { s } = roupeiro();
  s().addPeca({ nome: 'Jaqueta Secreta', categoria: 'agasalho' });
  const itens = plain(s().espelhoItens).map(item => item.kind === 'peca' ? { ...item, cadastro: ha(200) } : item);
  const recados = lista => lib.recadosDoEspelho({ espelhoItens: lista, habits: [] }, new Date(), { nomes: true, hemisferio: 'south' });
  const [recado] = recados(itens);
  assert.deepEqual(plain([recado.id, recado.tipo, recado.acao.rota]), [`espelho:paradas:${HOJE.slice(0, 7)}`, 'convite', '/espelho?aba=guarda-roupa']);
  assert.ok(!JSON.stringify(plain(recado)).includes('Secreta'));
  assert.equal(recados(itens.map(item => item.kind === 'ajustes' ? { ...item, interruptores: { ...item.interruptores, roupas: false } } : item)).length, 0);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('os registros do guarda-roupa viajam nas linhas do servidor e a tabela aceita os tipos novos', async () => {
  const { f, s } = roupeiro();
  const peca = s().addPeca({ nome: 'A', categoria: 'camisa' });
  s().usei([peca.id]); s().salvarLook({ nome: 'L', pecaIds: [peca.id] }); s().addDesejo({ nome: 'D', categoria: 'outro' });
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  const tipos = ['peca', 'look', 'uso', 'desejo'];
  for (const tipo of tipos) assert.ok(linhas.some(linha => linha.table === 'self_care_items' && linha.kind === tipo), tipo);
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  for (const tipo of tipos) await db.query(`insert into progress_sync.self_care_items(user_id, id, kind, rev, data) values($1, $2, $2, 1, '{}'::jsonb)`, [userId, tipo]);
});
