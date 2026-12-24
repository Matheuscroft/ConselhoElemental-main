import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { fixture } from '../backup/load-progress.mjs';

// "Para doar" (ADR-028): separar sem tirar do lugar, entregar pagando um encargo por dia e lugar, desfazer e chegar ao servidor sem SQL novo.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/doacoes'; export { itensDaLista, listasDe } from './src/lib/listas/tipos';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, (await import('node:module')).createRequire(import.meta.url));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value));
const dia = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const casaco = { id: 'casaco', kind: 'peca', nome: 'Casaco', categoria: 'agasalho', cadastro: dia(-300) }, sofa = { id: 'sofa', kind: 'bem', nome: 'Sofá', tipo: 'movel', cadastro: dia(-300) };
const loja = () => { const f = fixture(); f.core.setState({ espelhoItens: [casaco], moradaItens: [sofa] }); const s = () => f.core.getState(); s().addBook({ titulo: 'Duna', autores: [], paginas: 600, genero: 'ficcao', estado: 'lido' }); return { f, s, livro: s().books[0] }; };
const espera = s => lib.aindaParaDoar(s().listasItens, s()).map(item => lib.nomeDaDoacao(item, s()));
const xp = s => { const u = s().user; return u.xp_earth + u.xp_fire + u.xp_water + u.xp_air; };

test('separar não tira do lugar nem repete, e a lista acompanha o nome de lá', () => {
  const { f, s, livro } = loja(), origem = { modulo: 'espelho', id: 'casaco' };
  s().separarParaDoar('', origem); s().separarParaDoar('', origem);
  s().separarParaDoar('', { modulo: 'morada', id: 'sofa' }); s().separarParaDoar('', { modulo: 'biblioteca', id: livro.id });
  s().separarParaDoar('  Cobertor  azul '); s().separarParaDoar('cobertor azul');
  assert.deepEqual(espera(s), ['Casaco', 'Sofá', 'Duna', 'Cobertor azul']);
  assert.equal(s().espelhoItens[0].saida, undefined, 'continua no armário');
  f.core.setState({ espelhoItens: [{ ...casaco, nome: 'Casaco marrom' }] });
  assert.equal(espera(s)[0], 'Casaco marrom');
  assert.throws(() => s().separarParaDoar(' '), /o que é/);
  assert.throws(() => s().separarParaDoar('', { modulo: 'espelho', id: 'sumiu' }), /não está mais/);
  s().tirarDaDoacao(lib.idDaDoacaoDe(origem));
  assert.deepEqual([espera(s).length, s().espelhoItens.length], [3, 1], 'desistir só tira da lista');
  assert.deepEqual(lib.listasDe(s().listasItens), [], 'não aparece entre as listas da pessoa');
});

test('entregar: a peça sai como doada, o bem é arquivado, o livro fica; desfazer volta tudo', () => {
  const { s, livro } = loja(), antes = xp(s);
  const ids = [s().separarParaDoar('', { modulo: 'espelho', id: 'casaco' }), s().separarParaDoar('', { modulo: 'morada', id: 'sofa' }), s().separarParaDoar('', { modulo: 'biblioteca', id: livro.id })].map(item => item.id);
  const resto = s().separarParaDoar('Panela');
  assert.throws(() => s().entregarDoacao(ids, { dia: dia(1) }), /já passou/);
  assert.throws(() => s().entregarDoacao([], { dia: dia(0) }), /Marque/);
  s().entregarDoacao(ids, { dia: dia(0), para: ' Bazar ' });
  assert.deepEqual([s().espelhoItens[0].saida, s().moradaItens[0].arquivado, s().books.length], ['doada', true, 1]);
  assert.deepEqual(espera(s), ['Panela']);
  assert.deepEqual(plain(lib.entregas(s().listasItens)).map(e => [e.dia, e.para, e.itens.map(i => i.nome)]), [[dia(0), 'Bazar', ['Casaco', 'Sofá', 'Duna']]]);
  assert.equal(s().tasks.length, 1, 'três coisas, um encargo');
  s().voltarDoacao(ids);
  assert.deepEqual([s().espelhoItens[0].saida, s().moradaItens[0].arquivado, espera(s).length, lib.entregas(s().listasItens).length], [undefined, undefined, 4, 0]);
  assert.deepEqual([xp(s), s().tasks.length], [antes, 0], 'desfazer desmarca o encargo');
  s().entregarDoacao([resto.id], { dia: dia(-1) });
  assert.equal(lib.entregas(s().listasItens)[0].para, undefined);
});

test('a entrega paga como um encargo comum em Comunidade, um por dia e lugar; separar e apagar não mexem nos pontos', () => {
  const { s } = loja(), agua = () => s().user.xp_water, separar = (...nomes) => nomes.map(nome => s().separarParaDoar(nome).id);
  // A régua: um encargo comum na mesma área, criado e concluído à mão.
  const comum = loja(), feito = comum.s().addTask({ title: 'x', dueDate: dia(0), areaId: 'area-comunidade', subareaId: 'sub-comunidade-voluntariado' }), vale = comum.s().completeTask(feito.id);
  assert.ok(vale > 0);
  const [a, b, c, d] = separar('Panela', 'Cobertor', 'Prato', 'Copo'), zero = agua();
  assert.deepEqual([s().tasks.length, agua()], [0, zero], 'separar não paga');
  assert.equal(s().entregarDoacao([a], { dia: dia(0), para: 'Bazar' }), vale);
  const [tarefa] = s().tasks;
  assert.deepEqual([tarefa.title, tarefa.areaId, tarefa.subareaId, tarefa.elementId, tarefa.isCompleted], ['Entregar doação · Bazar', 'area-comunidade', 'sub-comunidade-voluntariado', 'agua', true]);
  assert.equal(s().entregarDoacao([b], { dia: dia(0), para: 'Bazar' }), 0, 'mesmo dia e lugar: já pagou');
  assert.equal(s().entregarDoacao([c], { dia: dia(0), para: 'Vizinha' }), vale, 'outro lugar é outra entrega');
  assert.deepEqual([s().tasks.length, agua()], [2, zero + 2 * vale]);
  s().voltarDoacao([a]);
  assert.equal(agua(), zero + 2 * vale, 'ainda há algo naquela entrega');
  s().voltarDoacao([b]);
  assert.deepEqual([s().tasks.length, agua()], [1, zero + vale]);
  s().tirarDaDoacao(c);
  assert.equal(agua(), zero + vale, 'apagar do histórico não tira pontos');
  assert.equal(s().entregarDoacao([d], { dia: dia(0), para: 'Vizinha' }), 0, 'nem abre caminho para pagar de novo');
  assert.throws(() => s().entregarDoacao([a], { dia: dia(1) }), /já passou/);
  assert.equal(s().tasks.length, 1, 'erro não cria encargo');
});

test('a peça que saiu por outro caminho não espera entrega; se voltar ao armário, volta para a lista', () => {
  const { s } = loja(), origem = { modulo: 'espelho', id: 'casaco' };
  s().separarParaDoar('', origem);
  s().darSaidaNaPeca('casaco', 'vendida');
  assert.deepEqual(espera(s), []);
  s().darSaidaNaPeca('casaco', null);
  assert.deepEqual(espera(s), ['Casaco']);
  s().entregarDoacao([lib.idDaDoacaoDe(origem)], { dia: dia(0) });
  s().darSaidaNaPeca('casaco', null);
  s().separarParaDoar('', origem);
  assert.deepEqual([espera(s), lib.entregas(s().listasItens).length], [['Casaco'], 0], 'separar outra vez recomeça no mesmo registro');
});

test('vai e volta do servidor na tabela das Listas, sem SQL novo', async () => {
  const { f, s } = loja(), db = await createAccountDatabase(), conta = randomUUID();
  s().separarParaDoar('', { modulo: 'espelho', id: 'casaco' }); s().entregarDoacao([s().separarParaDoar('Panela').id], { dia: dia(0), para: 'Vizinha' });
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), plain(s().listasItens));
  assert.ok(lib.recordsFaithfully(progresso));
  const linhas = lib.toRecords(progresso).filter(registro => registro.table === 'list_items');
  try {
    await db.query('insert into auth.users(id) values($1)', [conta]);
    await userQuery(db, conta, 'select public.sync_push($1,$2,$3::jsonb) as value', [conta, randomUUID(), JSON.stringify(plain(linhas).map(linha => ({ ...linha, baseRev: null })))]);
    const { rows } = await db.query("select kind, parent_id, data->'entregue'->>'para' as para from progress_sync.list_items where user_id=$1 order by para nulls last", [conta]);
    assert.deepEqual(plain(rows), [{ kind: 'item', parent_id: 'doacao', para: 'Vizinha' }, { kind: 'item', parent_id: 'doacao', para: null }]);
  } finally { await db.close(); }
});
