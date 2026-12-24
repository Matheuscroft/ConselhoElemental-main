import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { fixture } from '../backup/load-progress.mjs';

// Reforma (ADR-026, fase 5): etapas, orçamentos por serviço, o dinheiro com o Cofre, os materiais nas Listas, sem pontos, e o servidor.
const out = await build({ stdin: { contents: `export * from './src/lib/morada/reforma'; export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, (await import('node:module')).createRequire(import.meta.url));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value));
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const orca = (servico, quem, valor, extra = {}) => ({ servico, quem, valor, ...extra });

test('a reforma pede só o nome; ajustar não perde o fim nem a lista', () => {
  const { s } = loja();
  assert.throws(() => s().addReforma({ nome: ' ' }), /reformar/);
  assert.throws(() => s().addReforma({ nome: 'Piso', previsto: NaN }), /previsto/);
  const { id } = s().addReforma({ nome: ' Piso  da cozinha ', comodo: '', nota: '' }), atual = () => s().moradaItens.find(item => item.id === id);
  assert.deepEqual(Object.keys(plain(atual())).sort(), ['cadastro', 'id', 'kind', 'nome'], 'campo vazio não é gravado');
  const lista = s().listaDeMateriais(id);
  assert.equal(s().listaDeMateriais(id), lista, 'não cria outra');
  assert.equal(s().listasItens.find(item => item.id === lista).titulo, 'Materiais: Piso da cozinha');
  s().terminarReforma(id, true);
  s().updateReforma(id, { nome: 'Piso', previsto: 500000, prazo: '2027-03-01' });
  assert.deepEqual([atual().nome, atual().previsto, atual().listaId, !!atual().terminou], ['Piso', 500000, lista, true]);
  assert.equal(lib.reformasDe(s().moradaItens).terminadas.length, 1);
  s().terminarReforma(id, false);
  assert.equal(lib.reformasDe(s().moradaItens).emCurso.length, 1);
});

test('etapas seguem a ordem de entrada e contam as prontas', () => {
  const { s } = loja(), reforma = s().addReforma({ nome: 'Banheiro' });
  assert.equal(lib.andamentoDaReforma(reforma, s().moradaItens).texto, 'Sem etapas ainda');
  const [a, b] = ['Quebrar', 'Azulejo'].map(titulo => s().addEtapaDaReforma(reforma.id, titulo));
  assert.throws(() => s().addEtapaDaReforma(reforma.id, ' '), /etapa/);
  s().marcarEtapaDaReforma(a.id, true);
  assert.deepEqual([lib.andamentoDaReforma(reforma, s().moradaItens).texto, lib.andamentoDaReforma(reforma, s().moradaItens).proxima.id], ['1 de 2 etapas prontas', b.id]);
  s().removerDaReforma(a.id);
  assert.equal(s().addEtapaDaReforma(reforma.id, 'Rejunte').ordem, 3);
  assert.deepEqual(lib.etapasDa(s().moradaItens, reforma.id).map(item => item.titulo), ['Azulejo', 'Rejunte']);
});

test('orçamentos: comparam no mesmo serviço, um escolhido por serviço, e o combinado soma os escolhidos', () => {
  const { s } = loja(), reforma = s().addReforma({ nome: 'Sala', previsto: 300000 }), contas = () => plain(lib.contasDaReforma(reforma, s().moradaItens, s().moradaRegistros));
  assert.throws(() => s().addOrcamento(reforma.id, orca('Pintura', 'Ana', 0)), /valor/);
  const caro = s().addOrcamento(reforma.id, orca('Pintura', 'Ana', 200000)), barato = s().addOrcamento(reforma.id, orca(' pintura ', 'Beto', 150000)), luz = s().addOrcamento(reforma.id, orca('Elétrica', 'Caio', 80000));
  const servicos = lib.servicosOrcados(s().moradaItens, reforma.id);
  assert.deepEqual(plain(servicos.map(item => item.orcamentos.map(o => o.quem))), [['Caio'], ['Beto', 'Ana']]);
  s().escolherOrcamento(caro.id, true); s().escolherOrcamento(luz.id, true); s().escolherOrcamento(barato.id, true);
  assert.equal(contas().combinado, 230000, 'escolher outro troca');
  s().updateOrcamento(barato.id, orca('Gesso', 'Beto', 150000));
  assert.equal(contas().combinado, 80000, 'mudou de serviço, a escolha não vai junto');
  s().escolherOrcamento(luz.id, false);
  assert.deepEqual(contas(), { previsto: 300000, sobra: 300000, combinado: 0, gasto: 0 });
});

test('gastos: somam, vão ao Cofre uma vez, passam do previsto, e apagar a reforma não mexe no Cofre nem nas Listas', () => {
  const { s } = loja(), antes = pontos(s), reforma = s().addReforma({ nome: 'Sala', previsto: 100000 }), outra = s().addReforma({ nome: 'Quarto' });
  const gasto = s().registrarGasto(reforma.id, { titulo: 'Tinta', valor: 120000 });
  s().addEtapaDaReforma(reforma.id, 'Lixar'); s().addEtapaDaReforma(outra.id, 'Medir'); s().listaDeMateriais(reforma.id);
  s().marcarEtapaDaReforma(lib.etapasDa(s().moradaItens, reforma.id)[0].id, true); s().terminarReforma(reforma.id, true);
  assert.deepEqual(plain(lib.contasDaReforma(reforma, s().moradaItens, s().moradaRegistros)), { previsto: 100000, sobra: -20000, combinado: 0, gasto: 120000 });
  s().lancarNoCofre(gasto.id);
  assert.throws(() => s().lancarNoCofre(gasto.id), /já está/);
  assert.throws(() => s().registrarGasto('nada', { titulo: 'x', valor: 1 }), /não encontrado/);
  const cofre = JSON.stringify(s().cofreLancamentos ?? s().cofreRegistros), listas = s().listasItens.length;
  assert.match(cofre, /Tinta · Sala/);
  s().removerReforma(reforma.id);
  assert.deepEqual(s().moradaItens.map(item => item.paiId ?? item.id), [outra.id, outra.id]);
  assert.deepEqual([s().moradaRegistros.length, s().listasItens.length, JSON.stringify(s().cofreLancamentos ?? s().cofreRegistros)], [0, listas, cofre]);
  assert.deepEqual(pontos(s), antes, 'nem ponto, nem Prana, nem encargo, nem ciclo');
});

test('viaja nas cópias e o servidor aceita os três tipos novos', async () => {
  const { f, s } = loja(), reforma = s().addReforma({ nome: 'Sala' });
  s().addEtapaDaReforma(reforma.id, 'Lixar'); s().addOrcamento(reforma.id, orca('Pintura', 'Ana', 1000)); s().registrarGasto(reforma.id, { titulo: 'Tinta', valor: 500 });
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).moradaItens), plain(s().moradaItens));
  assert.ok(lib.recordsFaithfully(progresso));
  const linhas = plain(lib.toRecords(progresso)).filter(linha => ['home_items', 'home_records'].includes(linha.table)), db = await createAccountDatabase(), conta = randomUUID();
  try {
    await db.query('insert into auth.users(id) values($1)', [conta]);
    const enviar = lote => userQuery(db, conta, 'select public.sync_push($1,$2,$3::jsonb) as value', [conta, randomUUID(), JSON.stringify(lote.map(linha => ({ ...linha, baseRev: null })))]);
    await enviar(linhas);
    const { rows } = await db.query("select kind from progress_sync.home_items where user_id=$1 union all select kind from progress_sync.home_records where user_id=$1 order by kind", [conta]);
    assert.deepEqual(rows.map(linha => linha.kind), ['etapa', 'gasto', 'orcamento', 'reforma']);
    await assert.rejects(enviar([{ ...linhas.find(linha => linha.kind === 'etapa'), id: 'x', kind: 'qualquer' }]));
  } finally { await db.close(); }
});
