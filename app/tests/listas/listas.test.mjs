import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Listas (ADR-028), fase 1: mercado por corredor, "os de sempre", o dia da compra como encargo (o único que paga), a compra
// incompleta, lista livre, desejos, cópias e sincronização por registro.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/tipos'; export * from './src/lib/listas/corredores'; export * from './src/lib/listas/regras';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';
  export { encargosDoDia } from './src/components/temporal/EncargosDoDia'; export { CARTOES } from './src/lib/santuario/painel'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const mod = { exports: {} };
const req = (await import('node:module')).createRequire(import.meta.url);
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, req);
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);
const total = s => s().user.xp_earth + s().user.xp_water + s().user.xp_fire + s().user.xp_air;

const HOJE = lib.dailyDateKey(new Date());
const mais = (dias, de = HOJE) => { const d = new Date(`${de}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const listas = (f = fixture()) => ({ f, s: () => f.core.getState() });
const doMercado = s => lib.itensDaLista(s().listasItens, 'mercado');
const mercado = s => lib.listaPorId(s().listasItens, 'mercado');
const achar = (s, nome) => s().listasItens.find(item => item.kind === 'item' && item.nome === nome);
const marcar = (s, ...nomes) => nomes.forEach(nome => s().marcarItemDaLista(achar(s, nome).id, true));
const encargo = s => s().tasks.find(task => task.sourceModule === 'modulo_listas');

// ---------- Ler o que foi digitado ----------

test('acrescentar lê quantidade e unidade, e o que não casa fica inteiro no nome', () => {
  const casos = [
    ['leite', { nome: 'leite' }], ['2 leite', { nome: 'leite', quantidade: 2 }], ['1 kg de tomate', { nome: 'tomate', quantidade: 1, unidade: 'kg' }],
    ['1,5 kg carne moída', { nome: 'carne moída', quantidade: 1.5, unidade: 'kg' }], ['3x pão', { nome: 'pão', quantidade: 3 }], ['500g de queijo', { nome: 'queijo', quantidade: 500, unidade: 'g' }],
    ['2 pacotes de café', { nome: 'café', quantidade: 2, unidade: 'pacotes' }], ['- arroz', { nome: 'arroz' }], ['[ ] sal', { nome: 'sal' }], ['0 açúcar', { nome: '0 açúcar' }],
    ['suco 100% uva', { nome: 'suco 100% uva' }], ['2 limões', { nome: 'limões', quantidade: 2 }], ['2 garrafas d’água', { nome: 'd’água', quantidade: 2, unidade: 'garrafas' }],
  ];
  for (const [texto, esperado] of casos) assert.deepEqual(plain(lib.lerItem(texto)), esperado, texto);
  assert.equal(lib.lerItem('   '), null);
  assert.deepEqual(plain(lib.lerItens('leite\r\n\n2 pão\n- café').map(item => item.nome)), ['leite', 'pão', 'café']);
  assert.equal(lib.lerItens(Array.from({ length: 500 }, (_, i) => `item ${i}`).join('\n')).length, 100, 'colar tem limite');
});

test('corredores: a frase mais longa vence, sem acento e no plural; o desconhecido vai para Outros', () => {
  const casos = { leite: 'laticinios', 'Leite de coco': 'mercearia', 'creme de leite': 'mercearia', 'Creme dental': 'higiene', água: 'bebidas', 'Água sanitária': 'limpeza', Pães: 'padaria', 'pão de queijo': 'congelados', LIMÕES: 'hortifruti',
    'papel higiênico': 'higiene', 'papel toalha': 'limpeza', 'Peito de frango': 'carnes', ração: 'pet', ovos: 'laticinios', 'sabão em pó': 'limpeza', 'batata doce': 'hortifruti', parafuso: 'outros', salada: 'hortifruti' };
  for (const [nome, corredor] of Object.entries(casos)) assert.equal(lib.corredorSugerido(nome), corredor, nome);
});

// ---------- Mercado ----------

test('o mercado existe antes do primeiro item, tem id fixo e agrupa por corredor na ordem da pessoa', () => {
  const { s } = listas();
  assert.equal(s().listasItens.length, 0);
  assert.equal(mercado(s).titulo, 'Mercado');
  s().addItensNaLista('mercado', '2 leite\nbanana\ndetergente');
  assert.equal(s().listasItens.filter(item => item.kind === 'lista').length, 1);
  assert.deepEqual(plain(lib.gruposDaLista(mercado(s), doMercado(s)).map(grupo => grupo.nome)), ['Hortifrúti', 'Laticínios', 'Limpeza']);
  s().ordenarCorredores('mercado', ['limpeza', 'laticinios']);
  assert.deepEqual(plain(lib.gruposDaLista(mercado(s), doMercado(s)).map(grupo => grupo.nome)), ['Limpeza', 'Laticínios', 'Hortifrúti']);
  assert.equal(lib.ordemDosCorredores(mercado(s)).length, lib.CORREDORES.length, 'nenhum corredor se perde');
  assert.throws(() => s().removerListaPessoal('mercado'), /não pode/);
});

test('o que já está na lista não entra de novo', () => {
  const { s } = listas();
  s().addItensNaLista('mercado', 'Pão');
  const { novos, repetidos } = s().addItensNaLista('mercado', 'pães\ncafé\nCafé');
  assert.deepEqual(plain(novos.map(item => item.nome)), ['café']);
  assert.deepEqual(plain(repetidos), ['pães', 'Café']);
  assert.throws(() => s().addItensNaLista('mercado', '  '), /Escreva/);
  assert.throws(() => s().addItensNaLista('nao-existe', 'x'), /não encontrada/);
});

test('trocar o corredor vale para as próximas vezes e não conta como compra', () => {
  const { s } = listas();
  s().addItensNaLista('mercado', 'ovos');
  const ovos = achar(s, 'ovos');
  s().updateItemDaLista(ovos.id, { nome: 'ovos', corredor: 'mercearia', quantidade: 12, nota: 'caipira' });
  assert.equal(lib.osDeSempre(s().listasItens, 'mercado').length, 0);
  s().removerItemDaLista(ovos.id);
  s().addItensNaLista('mercado', 'Ovo');
  assert.equal(achar(s, 'Ovo').corredor, 'mercearia');
  assert.throws(() => s().updateItemDaLista(achar(s, 'Ovo').id, { nome: ' ' }), /nome/);
  assert.throws(() => s().updateItemDaLista(achar(s, 'Ovo').id, { nome: 'Ovo', quantidade: -1 }), /quantidade/);
});

// ---------- O dia da compra e os pontos ----------

test('escolher o dia cria um encargo em Terra › Logística › Compras, que aparece nos Ciclos e abre a lista', () => {
  const { s } = listas(), sabado = mais(3);
  s().addItensNaLista('mercado', 'leite');
  s().escolherDiaDaCompra('mercado', sabado);
  const tarefa = encargo(s);
  assert.equal(tarefa.title, 'Fazer compras · Mercado');
  assert.deepEqual(plain([tarefa.areaId, tarefa.subareaId, tarefa.elementId]), ['area-logistica', 'sub-logistica-compras', 'terra']);
  assert.ok(lib.AREAS_WITH_SUBAREAS.find(area => area.id === tarefa.areaId).subareas.some(sub => sub.id === tarefa.subareaId));
  const { linhas } = lib.encargosDoDia(s().tasks, sabado, HOJE);
  assert.deepEqual(plain(linhas.map(linha => [linha.titulo, linha.listaId])), [['Fazer compras · Mercado', 'mercado']]);
  s().escolherDiaDaCompra('mercado', mais(5));
  assert.equal(s().tasks.filter(task => task.sourceModule === 'modulo_listas').length, 1, 'trocar o dia muda o mesmo encargo');
  assert.equal(lib.diaDaCompra(mercado(s), s().tasks).dia, mais(5));
  s().escolherDiaDaCompra('mercado', null);
  assert.equal(encargo(s), undefined, 'tirar o dia tira o encargo aberto');
  assert.throws(() => s().escolherDiaDaCompra('mercado', mais(-1)), /ainda vem/);
});

test('só o encargo paga: o mesmo que um encargo comum igual, uma vez só', () => {
  const { s } = listas(), comum = listas();
  comum.s().addTask({ title: 'Fazer compras · Mercado', dueDate: HOJE, areaId: 'area-logistica', subareaId: 'sub-logistica-compras', elementId: 'terra' });
  const esperado = comum.s().completeTask(comum.s().tasks[0].id);
  assert.ok(esperado > 0);

  s().addItensNaLista('mercado', 'leite\npão\ncafé');
  marcar(s, 'leite', 'pão');
  s().escolherDiaDaCompra('mercado', HOJE);
  const antes = total(s);
  const compra = s().terminarCompras('mercado');
  assert.equal(compra.concluiu, true);
  assert.equal(centavos(compra.pontos), centavos(esperado));
  assert.ok(encargo(s).isCompleted);
  const depois = total(s);
  assert.ok(centavos(depois) > centavos(antes));
  marcar(s, 'café');
  assert.deepEqual(plain([s().terminarCompras('mercado')].map(({ concluiu, pontos }) => [concluiu, pontos])), [[false, 0]], 'sem outro dia escolhido, não paga de novo');
  assert.equal(centavos(total(s)), centavos(depois));
  s().recomputeUserProgress();
  assert.equal(centavos(total(s)), centavos(depois), 'recalcular não muda nada');
});

test('dia futuro rende o mesmo ponto de planejamento de um encargo comum, e tirar o dia devolve', () => {
  const { s } = listas(), comum = listas(), dia = mais(3);
  comum.s().addTask({ title: 'x', dueDate: dia, areaId: 'area-logistica', subareaId: 'sub-logistica-compras', elementId: 'terra' });
  for (let i = 0; i < 3; i++) {
    s().escolherDiaDaCompra('mercado', dia);
    assert.equal(centavos(total(s)), centavos(total(comum.s)));
    s().escolherDiaDaCompra('mercado', null);
    assert.equal(centavos(total(s)), 0, 'escolher e tirar não acumula');
  }
});

test('sem dia escolhido, nada nas listas paga', () => {
  const { s } = listas(), antes = plain(s().user);
  s().addItensNaLista('mercado', 'leite\npão');
  marcar(s, 'leite', 'pão');
  const compra = s().terminarCompras('mercado');
  assert.deepEqual(plain([compra.concluiu, compra.pontos, compra.comprados]), [false, 0, 2]);
  const desejo = s().addDesejoDaLista({ nome: 'Fone', querer: 'muito' });
  s().encerrarDesejoDaLista(desejo.id, 'comprei');
  const livre = s().criarListaPessoal({ titulo: 'Lembrar', tipo: 'livre' });
  s().addItensNaLista(livre.id, 'a');
  marcar(s, 'a');
  assert.deepEqual(plain(s().user), antes);
  assert.equal(s().tasks.length, 0);
});

test('concluir pelos Ciclos vale o mesmo: a lista não paga de novo e os itens ficam', () => {
  const { s } = listas();
  s().addItensNaLista('mercado', 'leite');
  s().escolherDiaDaCompra('mercado', HOJE);
  s().completeTask(encargo(s).id);
  const depois = total(s);
  assert.equal(doMercado(s).length, 1);
  assert.equal(lib.diaDaCompra(mercado(s), s().tasks).feito, true);
  marcar(s, 'leite');
  assert.equal(s().terminarCompras('mercado').concluiu, false);
  assert.equal(centavos(total(s)), centavos(depois));
  s().escolherDiaDaCompra('mercado', mais(7));
  assert.equal(s().tasks.filter(task => task.sourceModule === 'modulo_listas').length, 2, 'outro dia é outro encargo');
});

test('apagar o encargo em Encargos não quebra a lista', () => {
  const { s } = listas();
  s().escolherDiaDaCompra('mercado', HOJE);
  s().deleteTask(encargo(s).id);
  assert.equal(lib.diaDaCompra(mercado(s), s().tasks), null);
  s().escolherDiaDaCompra('mercado', mais(1));
  assert.ok(encargo(s));
});

// ---------- Compra incompleta ----------

test('ter ido conta: faltou item, o encargo é concluído, o que faltou fica e o que veio vai para "os de sempre"', () => {
  const { s } = listas();
  s().addItensNaLista('mercado', '2 leite\npão\ncafé');
  s().escolherDiaDaCompra('mercado', HOJE);
  assert.throws(() => s().terminarCompras('mercado'), /ao menos um item/);
  marcar(s, 'leite', 'pão');
  s().quantoTrouxe(achar(s, 'leite').id, 1);
  const compra = s().terminarCompras('mercado');
  assert.deepEqual(plain(compra.faltaram.map(item => item.nome)), ['leite', 'café']);
  assert.ok(encargo(s).isCompleted);
  const leite = achar(s, 'leite');
  assert.deepEqual([leite.quantidade, leite.marcado, leite.trouxe], [1, undefined, undefined], 'trouxe 1 de 2: falta 1');
  assert.equal(mercado(s).ultimaCompra, HOJE);
  assert.deepEqual(plain(lib.osDeSempre(s().listasItens, 'mercado').map(item => item.nome)), ['pão'], 'o leite ainda está na lista');
});

test('"quanto trouxe" só vale em quantidade inteira a partir de 2, e desmarcar esquece', () => {
  const { s } = listas();
  s().addItensNaLista('mercado', '1,5 kg de carne\n3 leite');
  marcar(s, 'carne', 'leite');
  assert.throws(() => s().quantoTrouxe(achar(s, 'carne').id, 1), /dividir/);
  assert.throws(() => s().quantoTrouxe(achar(s, 'leite').id, 4), /válida/);
  s().quantoTrouxe(achar(s, 'leite').id, 2);
  s().marcarItemDaLista(achar(s, 'leite').id, false);
  assert.equal(achar(s, 'leite').trouxe, undefined);
});

test('os de sempre: conta as vezes, volta só o que a pessoa escolhe e pode esquecer', () => {
  const { s } = listas();
  for (let i = 0; i < 2; i++) { s().addItensNaLista('mercado', i ? 'leite' : 'leite\npão'); doMercado(s).forEach(item => s().marcarItemDaLista(item.id, true)); s().terminarCompras('mercado'); }
  const sempre = lib.osDeSempre(s().listasItens, 'mercado');
  assert.deepEqual(plain(sempre.map(item => [item.nome, item.vezes])), [['leite', 2], ['pão', 1]]);
  assert.equal(doMercado(s).length, 0, 'nada volta sozinho');
  assert.equal(s().voltarOsDeSempre('mercado', [sempre[0].id, sempre[0].id]), 1, 'o mesmo id duas vezes entra uma vez');
  assert.deepEqual(plain(doMercado(s).map(item => [item.nome, item.corredor])), [['leite', 'laticinios']]);
  s().esquecerDeSempre(sempre[1].id);
  assert.equal(lib.osDeSempre(s().listasItens, 'mercado').length, 0);
});

// ---------- Outras listas ----------

test('outra lista de compras tem dia próprio, sem corredor; tirá-la leva os itens e o encargo aberto', () => {
  const { s } = listas();
  const farmacia = s().criarListaPessoal({ titulo: 'Farmácia', tipo: 'compras' });
  s().addItensNaLista(farmacia.id, 'curativo');
  assert.equal(achar(s, 'curativo').corredor, undefined);
  assert.equal(lib.gruposDaLista(farmacia, lib.itensDaLista(s().listasItens, farmacia.id)).length, 1);
  s().escolherDiaDaCompra(farmacia.id, mais(1)); s().escolherDiaDaCompra('mercado', mais(2));
  assert.equal(s().tasks.length, 2);
  s().removerListaPessoal(farmacia.id);
  assert.deepEqual(plain(s().tasks.map(task => task.title)), ['Fazer compras · Mercado']);
  assert.equal(s().listasItens.some(item => item.id === farmacia.id || item.paiId === farmacia.id), false);
  assert.throws(() => s().criarListaPessoal({ titulo: ' ', tipo: 'livre' }), /nome/);
});

test('lista livre: marcar, desmarcar tudo, limpar, e o item que vira encargo é marcado só por lá', () => {
  const { s } = listas(), livre = s().criarListaPessoal({ titulo: 'Ideias', tipo: 'livre' });
  s().addItensNaLista(livre.id, 'a\nb\nc');
  marcar(s, 'a', 'b');
  s().desmarcarTudo(livre.id);
  assert.equal(achar(s, 'a').marcado, undefined);
  const tarefa = s().itemViraEncargo(achar(s, 'c').id, mais(2));
  assert.equal(tarefa.title, 'c');
  assert.throws(() => s().marcarItemDaLista(achar(s, 'c').id, true), /encargo/);
  assert.throws(() => s().itemViraEncargo(achar(s, 'c').id), /já virou/);
  s().completeTask(tarefa.id);
  marcar(s, 'a');
  s().limparMarcados(livre.id);
  assert.deepEqual(plain(lib.itensDaLista(s().listasItens, livre.id).map(item => item.nome)), ['b']);
  assert.ok(s().tasks.some(task => task.id === tarefa.id), 'limpar a lista não apaga o encargo');
  assert.throws(() => s().terminarCompras(livre.id), /não é de compras/);
  assert.throws(() => s().escolherDiaDaCompra(livre.id, HOJE), /listas de compras/);
  s().addItensNaLista('mercado', 'leite');
  assert.throws(() => s().itemViraEncargo(achar(s, 'leite').id), /lista livre/);
});

// ---------- Desejos ----------

test('desejos: só o nome é obrigatório, link só http(s), três ordens, saídas no histórico e volta', () => {
  const { s } = listas();
  const fone = s().addDesejoDaLista({ nome: 'Fone', querer: 'medio', preco: 30000, link: 'loja.com.br/fone' });
  assert.equal(fone.link, 'https://loja.com.br/fone');
  s().addDesejoDaLista({ nome: 'Viagem', querer: 'um-dia' }); s().addDesejoDaLista({ nome: 'Livro', querer: 'muito', preco: 5000 });
  const nomes = ordem => plain(lib.ordenarDesejos(lib.desejosDe(s().listasItens), ordem).map(item => item.nome));
  assert.deepEqual(nomes('querer'), ['Livro', 'Fone', 'Viagem']);
  assert.deepEqual(nomes('preco'), ['Livro', 'Fone', 'Viagem'], 'sem preço fica no fim');
  s().encerrarDesejoDaLista(fone.id, 'desisti');
  assert.deepEqual(nomes('querer'), ['Livro', 'Viagem']);
  s().reabrirDesejoDaLista(fone.id);
  assert.equal(nomes('data').length, 3);
  assert.throws(() => s().addDesejoDaLista({ nome: '', querer: 'muito' }), /quer/);
  assert.throws(() => s().addDesejoDaLista({ nome: 'x', querer: 'muito', link: 'javascript:alert(1)' }), /link/);
  assert.throws(() => s().addDesejoDaLista({ nome: 'x', querer: 'muito', preco: 0 }), /preço/);
});

test('tempo na lista e dia falado', () => {
  assert.equal(lib.tempoNaLista('2026-12-22', '2026-12-22'), 'Na lista desde hoje');
  assert.equal(lib.tempoNaLista('2026-12-21', '2026-12-22'), 'Na lista há 1 dia');
  assert.equal(lib.tempoNaLista('2026-09-22', '2026-12-22'), 'Na lista há 3 meses');
  assert.equal(lib.tempoNaLista('2024-12-01', '2026-12-22'), 'Na lista há 2 anos');
  assert.deepEqual(['2026-12-22', '2026-12-23', '2026-12-26', '2026-12-29', '2026-12-20'].map(dia => lib.diaFalado(dia, '2026-12-22')), ['hoje', 'amanhã', 'sábado', '29/12', '20/12']);
});

test('o Santuário mostra só quantidades', () => {
  assert.ok(lib.CARTOES.some(cartao => cartao.id === 'listas'));
  assert.deepEqual([0, 1, 8].map(lib.resumoDoMercado), ['Mercado: nada na lista', 'Mercado: 1 item', 'Mercado: 8 itens']);
});

// ---------- Cópias e sincronização ----------

const cheio = s => {
  s().addItensNaLista('mercado', 'leite\npão'); marcar(s, 'pão'); s().terminarCompras('mercado');
  s().escolherDiaDaCompra('mercado', mais(1)); s().addDesejoDaLista({ nome: 'Fone', querer: 'muito' });
};
test('cópias e sync: as Listas entram no que é salvo e nas linhas do servidor', () => {
  const { f, s } = listas();
  cheio(s);
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  assert.equal(salvo.listasItens.length, 4);
  assert.equal(lib.decodeCore(plain(lib.encodeCore(salvo))).listasItens.length, 4);
  assert.ok(lib.SYNC_TABLES.includes('list_items'));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.deepEqual(plain(linhas.filter(linha => linha.table === 'list_items').map(linha => [linha.kind, linha.parentId]).sort()), [['desejo', null], ['item', 'mercado'], ['lista', null], ['sempre', 'mercado']]);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: (name, args) => (async () => {
    try {
      const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
      const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
      return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
    } catch (error) { return { data: null, error: { message: error.message } }; }
  })(),
});

test('dois aparelhos: cada um marca um item, e os dois ficam marcados; o encargo viaja e paga uma vez', async () => {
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
  celular.s().addItensNaLista('mercado', 'leite\npão\ncafé');
  celular.s().escolherDiaDaCompra('mercado', HOJE);
  await celular.sync(); await note.sync();
  assert.equal(doMercado(note.s).length, 3);
  marcar(celular.s, 'leite'); marcar(note.s, 'pão');
  await celular.sync(); await note.sync(); await celular.sync();
  for (const { s } of [celular, note]) assert.deepEqual(plain(doMercado(s).filter(item => item.marcado).map(item => item.nome).sort()), ['leite', 'pão']);
  celular.s().terminarCompras('mercado');
  await celular.sync(); await note.sync();
  assert.deepEqual(plain(doMercado(note.s).map(item => item.nome)), ['café']);
  assert.ok(encargo(note.s).isCompleted);
  assert.equal(centavos(total(celular.s)), centavos(total(note.s)), 'os dois chegam ao mesmo XP');
});

test('o servidor guarda a tabela das Listas só para a própria conta e mantém as dos outros módulos', async () => {
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  for (const tabela of ['list_items', 'self_care_items', 'leisure_items', 'leisure_records', 'home_items', 'home_records', 'art_items', 'health_records']) assert.ok(tabelas.includes(tabela), tabela);
  const acesso = (await db.query(`select has_table_privilege('authenticated', 'progress_sync.list_items', 'select') as logado, has_table_privilege('anon', 'progress_sync.list_items', 'select') as anonimo`)).rows[0];
  assert.deepEqual([acesso.logado, acesso.anonimo], [false, false]);
  const rls = (await db.query(`select relrowsecurity as ligada from pg_class where oid = 'progress_sync.list_items'::regclass`)).rows[0];
  assert.equal(rls.ligada, true);
});
