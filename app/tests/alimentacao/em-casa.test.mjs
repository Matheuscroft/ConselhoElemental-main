import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// "Em casa" (ADR-011): os alimentos por validade, no Caldeirão. A data é sempre a da pessoa, nada paga e nenhuma refeição desconta.
const out = await build({ stdin: { contents: `export * from './src/lib/alimentacao/em-casa'; export { recadosDoCaldeirao } from './src/lib/recados/fontes/caldeirao';
  export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const mod = { exports: {} };
const req = (await import('node:module')).createRequire(import.meta.url);
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, req);
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const agora = new Date(), HOJE = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
const daqui = dias => lib.somarDiasNaChave(HOJE, dias);
const total = s => s().user.xp_earth + s().user.xp_water + s().user.xp_fire + s().user.xp_air;
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const casa = s => plain(s().alimentosEmCasa);
const alimento = (s, nome) => s().savePantryFood({ nome, base: 'g', medidas: [], kcal: 60, proteina: 4, carbo: 5, gordura: 3, fibra: 0, sodio: 50, acucares: 5 });

test('prazos prontos: 3 dias, 1 semana e 1 mês, sem pular fevereiro', () => {
  assert.equal(lib.diaDoPrazo('3-dias', '2026-12-30'), '2027-01-02');
  assert.equal(lib.diaDoPrazo('1-semana', '2026-12-23'), '2026-12-30');
  assert.equal(lib.diaDoPrazo('1-mes', '2027-01-31'), '2027-02-28');
});

test('a data é dita sem julgamento', () => {
  const hoje = '2026-12-23'; // quarta
  assert.deepEqual(['2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-29', '2026-12-30', '2027-02-14'].map(dia => lib.prazoFalado(dia, hoje)),
    ['venceu há 3 dias', 'venceu ontem', 'vence hoje', 'vence amanhã', 'vence sexta', 'vence terça', 'vence em 7 dias', 'vence em 14 de fevereiro']);
  assert.deepEqual(['2027-01-23', '2027-01-24', '2026-11-01', '2028-03-01'].map(dia => lib.prazoFalado(dia, hoje)), ['vence em 31 dias', 'vence em 24 de janeiro', 'venceu em 1º de novembro', 'vence em 1º de março de 2028']);
  assert.deepEqual(['2027-01-04', '2027-02-14'].map(dia => lib.prazoComData(dia, hoje)), ['vence em 12 dias, 4 de janeiro', 'vence em 14 de fevereiro']);
  assert.deepEqual(['2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-30', '2027-02-14'].map(dia => lib.prazoNaEtiqueta(dia, hoje)), ['Há 3 dias', 'Ontem', 'Hoje', 'Amanhã', 'Sexta', '7 dias', '14 fev']);
});

test('ordem: vencidos, esta semana (hoje e mais seis dias) e depois; faixa vazia não aparece', () => {
  const item = (nome, validade, aberto) => ({ id: nome, nome, validade, cadastro: '2026-12-01', ...(aberto ? { aberto } : {}) });
  const itens = [item('arroz', '2027-06-01'), item('leite', '2026-12-29'), item('iogurte', '2026-12-22'), item('queijo', '2026-12-30'), item('molho', '2027-05-01', { dia: '2026-12-22', ate: '2026-12-24' })];
  assert.deepEqual(plain(lib.porValidade(itens, '2026-12-23').map(faixa => [faixa.nome, faixa.itens.map(i => i.nome)])),
    [['Vencidos', ['iogurte']], ['Esta semana', ['molho', 'leite']], ['Depois', ['queijo', 'arroz']]]);
  assert.deepEqual(plain(lib.porValidade([itens[0]], '2026-12-23').map(faixa => faixa.id)), ['depois']);
});

test('anotar: nome e validade são obrigatórios, a quantidade não; a mesma compra repetida são dois registros', () => {
  const { s } = loja();
  assert.throws(() => s().porEmCasa({ nome: '  ', validade: HOJE }), /qual é o alimento/);
  for (const validade of ['', 'amanhã', '2026-02-31']) assert.throws(() => s().porEmCasa({ nome: 'Leite', validade }), /até quando/);
  for (const quantidade of [0, -1, 100000]) assert.throws(() => s().porEmCasa({ nome: 'Leite', validade: HOJE, quantidade }), /quantidade/);
  assert.equal(casa(s).length, 0);
  const leite = alimento(s, 'Leite integral');
  s().porEmCasa({ nome: ' leite  integral ', validade: daqui(5), quantidade: 2, unidade: 'caixas' });
  s().porEmCasa({ nome: 'Leite integral', validade: daqui(20) });
  const [a, b] = casa(s);
  assert.deepEqual([a.nome, a.quantidade, a.unidade, a.alimentoId, a.cadastro], ['leite integral', 2, 'caixas', leite.id, HOJE]);
  assert.notEqual(a.id, b.id);
  assert.equal('quantidade' in b, false);
  s().ajustarEmCasa(a.id, { nome: 'Leite de aveia', validade: daqui(6) });
  assert.deepEqual(plain(casa(s)[0]), { id: a.id, nome: 'Leite de aveia', validade: daqui(6), cadastro: HOJE }, 'outro alimento, sem o vínculo antigo');
});

test('"Abri": vale o que vencer primeiro, e de duas caixas só uma é aberta', () => {
  const { s } = loja();
  const molho = s().porEmCasa({ nome: 'Molho', validade: daqui(90) });
  s().abrirEmCasa(molho.id, daqui(3));
  assert.equal(lib.venceEm(casa(s)[0]), daqui(3));
  const curto = s().porEmCasa({ nome: 'Creme', validade: daqui(2) });
  s().abrirEmCasa(curto.id, daqui(7));
  assert.equal(lib.venceEm(casa(s).find(item => item.nome === 'Creme')), daqui(2), 'a validade vem antes');
  assert.throws(() => s().abrirEmCasa(curto.id, daqui(-1)), /ainda vem/);

  const leite = s().porEmCasa({ nome: 'Leite', validade: daqui(30), quantidade: 3, unidade: 'caixas' });
  s().abrirEmCasa(leite.id, daqui(3));
  assert.deepEqual(casa(s).filter(item => item.nome === 'Leite').map(item => [item.quantidade, !!item.aberto, lib.venceEm(item)]), [[2, false, daqui(30)], [1, true, daqui(3)]]);
  const carne = s().porEmCasa({ nome: 'Carne', validade: daqui(30), quantidade: 2, unidade: 'kg' });
  s().abrirEmCasa(carne.id, daqui(2));
  assert.equal(casa(s).filter(item => item.nome === 'Carne').length, 1, 'peso não é embalagem');
  assert.deepEqual([{ quantidade: 1, unidade: 'caixas' }, { quantidade: 2, unidade: 'caixas' }, { quantidade: 1, unidade: 'kg' }, {}].map(lib.quantoDizer), ['', '2 caixas', '1 kg', '']);
});

test('"Usei" e "Joguei fora" tiram tudo ou uma parte, e dá para desfazer', () => {
  const { s } = loja();
  const leite = s().porEmCasa({ nome: 'Leite', validade: daqui(5), quantidade: 2, unidade: 'caixas' }), antes = casa(s);
  assert.equal(s().tirarDeCasa(leite.id, 1).acabou, false);
  assert.equal(casa(s)[0].quantidade, 1);
  assert.throws(() => s().tirarDeCasa(leite.id, 2), /quantidade/);
  assert.equal(s().tirarDeCasa(leite.id, 1).acabou, true);
  assert.equal(casa(s).length, 0);
  s().voltarParaCasa(antes[0]);
  assert.deepEqual(casa(s), antes);
  assert.equal(s().tirarDeCasa(leite.id).acabou, true);
  assert.throws(() => s().tirarDeCasa(leite.id), /não está mais/);
});

test('fim da compra: só comida e bebida que vieram são oferecidas, com o que foi trazido, e nada entra sozinho', () => {
  const { s } = loja();
  s().addItensNaLista('mercado', '3 caixas de leite\npão\ndetergente\nxyzabc\nbanana');
  const mercado = nome => s().listasItens.find(item => item.nome === nome);
  for (const nome of ['leite', 'pão', 'detergente', 'xyzabc']) s().marcarItemDaLista(mercado(nome).id, true);
  s().quantoTrouxe(mercado('leite').id, 2);
  const granola = alimento(s, 'Granola da casa');
  s().pedirNaLista({ modulo: 'caldeirao', id: granola.id });
  s().marcarItemDaLista(s().listasItens.find(item => item.origem?.id === granola.id).id, true);
  const { deComer } = s().terminarCompras('mercado');
  assert.deepEqual(plain(deComer).map(({ nome, quantidade }) => [nome, quantidade ?? null]).sort(), [['Granola da casa', null], ['leite', 2], ['pão', null]]);
  assert.equal(casa(s).length, 0);
});

test('nada em casa paga, e lançar uma refeição não desconta', () => {
  const { s } = loja();
  const leite = alimento(s, 'Leite'), antes = total(s), eventos = s().user.xp_earth;
  const item = s().porEmCasa({ nome: 'Leite', validade: daqui(3), quantidade: 2 });
  s().abrirEmCasa(item.id, daqui(2));
  const guardado = casa(s);
  s().addFood({ dia: HOJE, refeicaoId: s().alimentacaoSettings().refeicoes?.[0]?.id ?? 'almoco' }, leite, 'despensa', { quantidade: 100 });
  assert.deepEqual(casa(s), guardado);
  guardado.forEach(outro => s().tirarDeCasa(outro.id));
  assert.equal(total(s), antes);
  assert.equal(s().user.xp_earth, eventos);
});

test('recado: um só, agrupado e sem nomes; some quando não há nada para vencer', () => {
  const recados = itens => plain(lib.recadosDoCaldeirao({ foodEntries: [], alimentosEmCasa: itens }, agora, { nomes: true }));
  const item = (id, dias) => ({ id, nome: `Nome ${id}`, validade: daqui(dias), cadastro: HOJE });
  assert.equal(recados([]).length, 0);
  assert.equal(recados([item('a', 30)]).length, 0);
  assert.equal(recados([item('a', 0)])[0].titulo, '1 alimento vence hoje');
  const [um, ...resto] = recados([item('a', 1), item('b', 3), item('c', 6), item('d', -2), item('e', 40)]);
  assert.equal(resto.length, 0);
  assert.deepEqual([um.titulo, um.apoio, um.acao.rota], ['3 alimentos vencem esta semana', '1 alimento já passou da data', '/caldeirao?ver=em-casa']);
  assert.ok(!JSON.stringify(um).includes('Nome'));
  assert.equal(recados([item('d', -2), item('e', -1)])[0].titulo, '2 alimentos passaram da validade');
});

test('cópias e sync: o que está em casa é salvo, volta igual, e "Apagar tudo do Caldeirão" leva junto', () => {
  const { f, s } = loja();
  const molho = s().porEmCasa({ nome: 'Molho', validade: daqui(9), quantidade: 1.5, unidade: 'kg' });
  s().abrirEmCasa(molho.id, daqui(3));
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  assert.deepEqual(plain(lib.decodeCore(plain(lib.encodeCore(salvo))).alimentosEmCasa), casa(s));
  assert.ok(lib.SYNC_TABLES.includes('pantry_stock'));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.equal(linhas.filter(linha => linha.table === 'pantry_stock').length, 1);
  s().removeAllFood();
  assert.equal(casa(s).length, 0);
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

test('dois aparelhos: anotar, abrir e usar chegam ao outro, e desfazer traz de volta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho(), porNome = s => casa(s).map(item => item.nome).sort();
  const leite = celular.s().porEmCasa({ nome: 'Leite', validade: daqui(5) });
  await celular.sync();
  note.s().porEmCasa({ nome: 'Queijo', validade: daqui(9) });
  await note.sync(); await celular.sync();
  for (const { s } of [celular, note]) assert.deepEqual(porNome(s), ['Leite', 'Queijo']);
  note.s().abrirEmCasa(leite.id, daqui(2));
  await note.sync(); await celular.sync();
  const aberto = casa(celular.s).find(item => item.id === leite.id);
  assert.equal(lib.venceEm(aberto), daqui(2));
  celular.s().tirarDeCasa(leite.id);
  await celular.sync(); await note.sync();
  assert.deepEqual(porNome(note.s), ['Queijo']);
  celular.s().voltarParaCasa(aberto);
  await celular.sync(); await note.sync();
  assert.deepEqual(porNome(note.s), ['Leite', 'Queijo']);
});

test('o servidor guarda a tabela só para a própria conta e mantém as dos outros módulos', async () => {
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  for (const tabela of ['pantry_stock', 'pantry_foods', 'food_entries', 'list_items', 'self_care_items', 'home_items']) assert.ok(tabelas.includes(tabela), tabela);
  assert.deepEqual([...tabelas].sort(), [...lib.SYNC_TABLES].sort(), 'o app e o servidor conhecem as mesmas tabelas');
  const acesso = (await db.query(`select has_table_privilege('authenticated', 'progress_sync.pantry_stock', 'select') as logado, has_table_privilege('anon', 'progress_sync.pantry_stock', 'select') as anonimo`)).rows[0];
  assert.deepEqual([acesso.logado, acesso.anonimo], [false, false]);
  const rls = (await db.query(`select relrowsecurity as ligada from pg_class where oid = 'progress_sync.pantry_stock'::regclass`)).rows[0];
  assert.equal(rls.ligada, true);
});
