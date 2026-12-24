import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Documentos, fase 2 (ADR-033): fatura e comprovante dos pagamentos, o passaporte na viagem e o caminho para os outros módulos. Nada paga.
const out = await build({ stdin: { contents: `export * from './src/lib/cofre/comprovantes'; export { idDoPeriodo } from './src/lib/cofre/saldo'; export { documentosDaViagem } from './src/lib/documentos/viagem'; export { guardadosEmOutros } from './src/lib/documentos/outros';
  export { conferirPlano } from './src/lib/arcadia/viagens'; export { listasDe } from './src/lib/listas/tipos'; export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { decodeCore, encodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value));
const dia = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const loja = () => { const f = fixture(); return () => f.core.getState(); };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const luz = s => {
  const conta = s().addItemDoCofre({ kind: 'bill', nome: 'Luz', valor: 12000, repeticao: 'mensal', primeira: dia() }), periodo = dia().slice(0, 7);
  return { conta, periodo, alvo: { id: lib.idDoPeriodo(conta.id, periodo), nome: 'Luz', dia: dia(), itemId: conta.id, periodo } };
};

test('a fatura entra antes de pagar; pagar, corrigir e desfazer não mexem nos arquivos; nada paga ponto', () => {
  const s = loja(), { conta, periodo, alvo } = luz(s), antes = pontos(s), ver = () => plain(lib.comprovanteDe(s().listasItens, alvo)?.comprovante ?? null);
  const guardado = () => lib.comprovantesPorMes(s().listasItens, s().cofreItens, s().cofreLancamentos)[0].itens[0];
  s().juntarNoPagamento(alvo, 'faturas', 'documentos:u/fatura.pdf');
  assert.equal(s().cofreLancamentos.length, 0, 'juntar a fatura não marca como pago');
  assert.equal(guardado().emAberto, true);
  s().pagarNoCofre(conta.id, periodo); s().juntarNoPagamento(alvo, 'comprovantes', 'documentos:u/pix.jpg');
  s().pagarNoCofre(conta.id, periodo, { valor: 13000 });
  const cheio = { dia: dia(), itemId: conta.id, periodo, faturas: ['documentos:u/fatura.pdf'], comprovantes: ['documentos:u/pix.jpg'] };
  assert.deepEqual(ver(), cheio);
  assert.deepEqual([guardado().valor, guardado().pago, guardado().arquivos, guardado().emAberto], [13000, dia(), 2, false]);
  s().desfazerPagamento(conta.id, periodo); assert.deepEqual(ver(), cheio);
  assert.equal(s().listasItens.length, 1, 'um registro só por pagamento');
  s().removeItemDoCofre(conta.id);
  assert.equal(guardado().alvo.nome, 'Luz', 'apagar a conta não some com o papel');
  s().tirarDoPagamento(alvo, 'documentos:u/fatura.pdf'); assert.equal('faturas' in ver(), false);
  s().tirarDoPagamento(alvo, 'documentos:u/pix.jpg'); assert.equal(s().listasItens.length, 0, 'sem arquivo, o registro some');
  assert.deepEqual(pontos(s), antes);
});

test('avulso, entrada, limite, semana escrita com outro dia e "Apagar tudo"', () => {
  const s = loja(), saida = s().anotarNoCofre({ kind: 'out', valor: 5000, dia: dia(), descricao: 'Mercado' }), entrada = s().anotarNoCofre({ kind: 'in', valor: 9000, dia: dia(), descricao: 'Salário' });
  const deSaida = { id: saida.id, nome: 'Mercado', dia: dia() }, deEntrada = { id: entrada.id, nome: 'Salário', dia: dia(), entrada: true };
  s().juntarNoPagamento(deSaida, 'comprovantes', 'documentos:u/a.jpg'); s().juntarNoPagamento(deEntrada, 'comprovantes', 'documentos:u/b.pdf');
  assert.deepEqual(lib.listasDe(s().listasItens), [], 'não vira lista');
  assert.throws(() => s().juntarNoPagamento(deEntrada, 'faturas', 'documentos:u/c.pdf'), /só tem comprovante/);
  for (let i = 1; i < lib.ARQUIVOS_POR_PAPEL; i++) s().juntarNoPagamento(deSaida, 'comprovantes', `documentos:u/${i}.jpg`);
  assert.throws(() => s().juntarNoPagamento(deSaida, 'comprovantes', 'documentos:u/x.jpg'), /até 4/);
  s().removeLancamento(saida.id); s().removerComprovante(saida);
  assert.deepEqual(plain(lib.comprovantesDe(s().listasItens).map(item => item.nome)), ['Salário']);
  const semanal = [{ id: 'comprovante:x:2026-12-21', kind: 'item', paiId: 'comprovantes', nome: 'Faxina', cadastro: '2026-12-21', comprovante: { dia: '2026-12-21', itemId: 'x', periodo: '2026-12-21', faturas: ['documentos:u/f.jpg'] } }];
  const daSemana = periodo => lib.comprovanteDe(semanal, { id: `x:${periodo}`, itemId: 'x', periodo });
  assert.ok(daSemana('2026-12-23')); assert.equal(daSemana('2026-12-28'), undefined);
  s().guardarDocumento({ nome: 'RG' }); s().apagarCofre();
  assert.deepEqual([lib.comprovantesDe(s().listasItens).length, s().listasItens.length], [0, 1], 'só sai o que é do Cofre');
});

test('viaja nas cópias e o servidor aceita, uma linha por pagamento, sem SQL novo', async () => {
  const f = fixture(), s = () => f.core.getState(), { alvo } = luz(s);
  s().juntarNoPagamento(alvo, 'faturas', 'documentos:u/f.pdf');
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), plain(s().listasItens)); assert.ok(lib.recordsFaithfully(progresso));
  const linhas = plain(lib.toRecords(progresso)).filter(linha => linha.table === 'list_items'), db = await createAccountDatabase(), conta = randomUUID();
  try {
    await db.query('insert into auth.users(id) values($1)', [conta]);
    await userQuery(db, conta, 'select public.sync_push($1,$2,$3::jsonb) as value', [conta, randomUUID(), JSON.stringify(linhas.map(linha => ({ ...linha, baseRev: null })))]);
    const { rows } = await db.query('select id, parent_id from progress_sync.list_items where user_id=$1', [conta]);
    assert.deepEqual(plain(rows), [{ id: `comprovante:${alvo.id}`, parent_id: 'comprovantes' }]);
  } finally { await db.close(); }
});

test('viagem: só passaporte e visto que não cobrem as datas; some no Brasil, sem data e depois da volta', () => {
  const HOJE = '2026-12-24', plano = { ida: '2027-02-10', volta: '2027-02-20' };
  const doc = (id, nome, vence, ficha) => ({ id, kind: 'item', paiId: 'documentos', nome, documento: { vence, avisar: 30 }, ...(ficha ? { ficha } : {}), cadastro: '2026-01-01' });
  const avisos = (docs, extra = {}) => plain(lib.documentosDaViagem(docs, [], { ...plano, ...extra }, HOJE)).map(item => [item.id, item.falta, item.texto]);
  assert.deepEqual(avisos([doc('a', 'Passaporte', '2027-02-15'), doc('b', 'Visto', '2027-02-01', { dono: 'Lia' }), doc('c', 'Passaporte', '2026-01-01', { dono: 'Rui' }), doc('d', 'RG', '2027-01-01')]), [
    ['c', true, 'Passaporte de Rui: venceu em 01/01/2026.'], ['b', true, 'Visto de Lia: vence em 01/02/2027, antes da ida.'], ['a', true, 'Passaporte: vence em 15/02/2027, antes da volta.']]);
  const [folga] = avisos([doc('a', 'Passaporte', '2027-05-01')]);
  assert.match(folga[2], /menos de 6 meses depois da volta/); assert.equal(folga[1], false);
  assert.deepEqual(avisos([doc('a', 'Passaporte', '2027-10-01'), doc('b', 'Visto', '2027-02-21')]), []);
  assert.deepEqual(avisos([doc('velho', 'Passaporte', '2026-01-01'), doc('novo', 'Passaporte italiano', '2030-01-01')]), [], 'outro passaporte cobre');
  const curto = [doc('a', 'Passaporte', '2027-02-15')];
  assert.equal(avisos(curto, { exterior: true }).length, 1);
  for (const extra of [{ exterior: false }, { ida: undefined, volta: undefined }, { ida: '2026-01-01', volta: '2026-01-05' }]) assert.deepEqual(avisos(curto, extra), []);
  assert.deepEqual(plain(lib.conferirPlano({ exterior: false })), { exterior: false }); assert.deepEqual(plain(lib.conferirPlano({})), {});
});

test('em outros módulos: só o caminho e a conta, e só do que existe', () => {
  const vazio = { registros: [], saude: [], morada: [] };
  assert.deepEqual(plain(lib.guardadosEmOutros(vazio)), []);
  const lugares = plain(lib.guardadosEmOutros({
    ...vazio, saude: [{ id: 'r', kind: 'receita', dia: '2026-01-01', problemas: [], itensDaBotica: [], arquivos: ['arquivo:u/1.pdf', 'arquivo:u/2.jpg'] }, { id: 's', kind: 'atendimento', tipo: 'sessao', arquivos: ['arquivo:u/3.jpg'] }],
    morada: [{ id: 'b', kind: 'bem', nome: 'Geladeira', ficha: { notas: ['morada:u/n.pdf'] } }, { id: 'd', kind: 'documento', paiId: 'c', titulo: 'IPVA' }],
  }));
  assert.deepEqual(lugares.map(lugar => [lugar.id, lugar.rota, lugar.quantos]), [['saude', '/enfermaria?aba=papeis', '1 papel'], ['notas', '/morada?aba=bens', '1 arquivo'], ['veiculos', '/morada?aba=garagem', '1 encargo']]);
  assert.doesNotMatch(JSON.stringify(lugares), /Geladeira|arquivo:u|morada:u/);
});
