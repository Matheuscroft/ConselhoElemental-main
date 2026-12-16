import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Cofre (ADR-016), fase 1: as regras puras. Datas, saldo, totais, dívidas e simulador.
process.env.TZ = 'America/Recife';

const out = await build({ stdin: { contents: `
export * from './src/lib/cofre/datas'; export * from './src/lib/cofre/saldo'; export * from './src/lib/cofre/dividas';
export * from './src/lib/cofre/itens'; export * from './src/lib/cofre/dinheiro'; export * from './src/lib/cofre/ciclos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const c = mod.exports;

let n = 0;
const item = (dados) => c.validarItem({ repeticao: 'mensal', primeira: '2026-12-05', ...dados }, dados.id ?? `i${++n}`, '2026-12-01T12:00:00.000Z');
const saldo = (valor, dia, hora = '09:00') => ({ id: `s${++n}`, kind: 'balance', valor, dia, registradoEm: `${dia}T${hora}:00.000Z` });
const lancar = (kind, valor, dia, hora = '12:00', extra = {}) => ({ id: `l${++n}`, kind, valor, dia, registradoEm: `${dia}T${hora}:00.000Z`, ...extra });
const pagar = (conta, periodo, valor, dia) => lancar('out', valor, dia, '12:00', { id: `${conta.id}:${periodo}`, itemId: conta.id, periodo });

test('vencimentos em meses curtos e na virada do ano: o dia 31 vira o último do mês sem perder o dia', () => {
  const conta = item({ kind: 'bill', nome: 'Aluguel', valor: 100000, primeira: '2026-11-30' });
  const trinta_e_um = item({ kind: 'bill', nome: 'Cartão', valor: 1, primeira: '2026-12-31' });
  assert.deepEqual(c.ocorrencias(trinta_e_um, '2026-12-01', '2027-04-30').map(o => o.vencimento), ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(c.ocorrencias(conta, '2027-02-01', '2027-02-28').map(o => [o.vencimento, o.periodo]), [['2027-02-28', '2027-02']]);
  assert.equal(c.dataNumero('2028-01-31', 'mensal', 1), '2028-02-29');
  const anual = item({ kind: 'bill', nome: 'IPTU', valor: 1, repeticao: 'anual', primeira: '2028-02-29' });
  assert.deepEqual(c.ocorrencias(anual, '2028-01-01', '2030-12-31').map(o => [o.vencimento, o.periodo]), [['2028-02-29', '2028'], ['2029-02-28', '2029'], ['2030-02-28', '2030']]);
  const semanal = item({ kind: 'bill', nome: 'Feira', valor: 1, repeticao: 'semanal', primeira: '2026-12-28' });
  assert.deepEqual(c.ocorrencias(semanal, '2026-12-01', '2027-01-12').map(o => o.vencimento), ['2026-12-28', '2027-01-04', '2027-01-11']);
});

test('saldo: acerto, lançamento anterior ao saldo informado, renda que entra sozinha e "não aconteceu"', () => {
  const salario = item({ kind: 'income', id: 'sal', nome: 'Salário', valor: 500000, primeira: '2026-12-05' });
  const itens = [salario];
  assert.equal(c.saldoEm(itens, [], '2026-12-16'), null, 'sem saldo informado não há saldo');
  const inicial = saldo(100000, '2026-12-01');
  assert.equal(c.saldoEm(itens, [inicial], '2026-12-04'), 100000);
  assert.equal(c.saldoEm(itens, [inicial], '2026-12-05'), 600000, 'no dia, soma sozinho');
  assert.equal(c.saldoEm(itens, [inicial, lancar('out', 3000, '2026-11-28'), lancar('in', 500, '2026-12-03'), lancar('out', 200, '2026-12-03')], '2026-12-16'), 600300);
  const naoVeio = { id: 'sal:2026-12', kind: 'in', valor: 500000, dia: '2026-12-05', registradoEm: '2026-12-06T10:00:00.000Z', itemId: 'sal', periodo: '2026-12', automatico: true, naoAconteceu: true };
  assert.equal(c.saldoEm(itens, [inicial, naoVeio], '2026-12-16'), 100000);
  const veioMenor = { ...naoVeio, valor: 450000, naoAconteceu: undefined };
  assert.equal(c.saldoEm(itens, [inicial, veioMenor], '2026-12-16'), 550000);
  // Acerto no dia 16: o que ele já contava não volta a somar; o que foi anotado depois, no mesmo dia, soma.
  const antes = lancar('out', 700, '2026-12-16', '08:00'), acerto = saldo(400000, '2026-12-16', '09:00'), depois = lancar('out', 1000, '2026-12-16', '10:00');
  const todos = [inicial, antes, acerto, depois];
  assert.equal(c.saldoEm(itens, todos, '2026-12-16'), 399000);
  assert.deepEqual(c.naoAnotado(itens, todos, '2026-12-16').map(l => l.diferenca), [null, 400000 - (600000 - 700)]);
});

test('visão do mês: saldo + ainda entra − ainda sai = sobra, com atrasada dentro e a anual inteira no mês dela', () => {
  const itens = [
    item({ kind: 'income', nome: 'Salário', valor: 500000, primeira: '2026-12-20' }),
    item({ kind: 'bill', id: 'luz', nome: 'Luz', valor: 12000, primeira: '2026-11-10', estimado: true }),
    item({ kind: 'bill', nome: 'IPTU', valor: 90000, repeticao: 'anual', primeira: '2026-12-28' }),
    item({ kind: 'subscription', nome: 'Música', valor: 2000, primeira: '2026-12-22' }),
  ];
  const lancamentos = [saldo(100000, '2026-12-16'), lancar('out', 3000, '2026-12-02'), lancar('in', 5000, '2026-12-03')];
  const visao = c.visaoDoMes(itens, lancamentos, '2026-12-16');
  assert.deepEqual(visao, { saldo: 100000, aindaEntra: 500000, aindaSai: 24000 + 90000 + 2000, sobra: 100000 + 500000 - 116000, entrou: 5000, saiu: 3000 });
  assert.deepEqual(c.proximos(itens, lancamentos, '2026-12-16').map(p => [p.nome, p.dia, p.atrasado]), [['Luz', '2026-11-10', true], ['Luz', '2026-12-10', true], ['Música', '2026-12-22', false]]);
});

test('cartão: o que está numa fatura não soma nem debita de novo', () => {
  const fatura = item({ kind: 'bill', id: 'fat', nome: 'Cartão', valor: 80000, primeira: '2026-12-20' });
  const streaming = item({ kind: 'subscription', nome: 'Streaming', valor: 4000, primeira: '2026-12-18', cobradaEm: 'fat' });
  const compra = item({ kind: 'debt', id: 'tv', nome: 'TV', valor: 10000, primeira: '2026-12-20', tipo: 'parcelada', restantes: 3, cobradaEm: 'fat' });
  const itens = [fatura, streaming, compra], inicial = saldo(200000, '2026-12-16');
  const visao = c.visaoDoMes(itens, [inicial], '2026-12-16');
  assert.equal(visao.aindaSai, 80000);
  assert.deepEqual(c.movimentos(itens, [inicial], '2026-12-01', '2026-12-31'), []);
  assert.equal(c.saldoEm(itens, [inicial], '2026-12-31'), 200000);
  const pago = pagar(fatura, '2026-12', 80000, '2026-12-20');
  assert.equal(c.saldoEm(itens, [inicial, pago], '2026-12-20'), 120000);
  // Pagar a fatura paga também a parcela que está nela.
  assert.equal(c.situacaoDaDivida(compra, [], '2026-12-16').parcelas, 3);
  assert.equal(c.situacaoDaDivida(compra, [pago], '2026-12-20').parcelas, 2);
  // Totais de assinaturas continuam contando o que elas custam.
  assert.equal(c.totaisDeAssinaturas(itens).mes, 4000);
});

test('assinaturas: totais por mês e por ano, mudança de preço, pausa, teste grátis e avisos', () => {
  const anual = item({ kind: 'subscription', nome: 'Jogos', valor: 24000, repeticao: 'anual', primeira: '2026-12-28' });
  const mensal = item({ kind: 'subscription', id: 'm', nome: 'Música', valor: 2000, primeira: '2026-10-10' });
  const cancelada = item({ kind: 'subscription', nome: 'Revista', valor: 9999, estado: 'cancelada' });
  assert.deepEqual(c.totaisDeAssinaturas([anual, mensal, cancelada]), { mes: 4000, ano: 48000, temMedia: true });
  const cara = c.mudarItem(mensal, { ...mensal, valor: 2500, primeira: '2027-01-10' }, '2026-12-16');
  assert.deepEqual(c.ocorrencias(cara, '2026-11-01', '2027-01-31').map(o => o.valor), [2000, 2000, 2500]);
  assert.equal(cara.historico[0].valor, 2000, 'o preço antigo fica guardado');
  const pausada = c.mudarItem(cara, { ...cara, primeira: '2027-01-10', estado: 'pausada' }, '2026-12-16');
  assert.deepEqual(c.ocorrencias(pausada, '2026-10-01', '2027-06-30').map(o => o.vencimento), ['2026-10-10', '2026-11-10', '2026-12-10']);
  const teste = item({ kind: 'subscription', nome: 'Nuvem', valor: 1000, primeira: '2026-12-19', testeAte: '2026-12-19' });
  assert.deepEqual(c.avisoDaAssinatura(teste, '2026-12-16'), { tipo: 'teste', dia: '2026-12-19', dias: 3 });
  assert.equal(c.avisoDaAssinatura(teste, '2026-12-15'), null);
  assert.deepEqual(c.avisoDaAssinatura(anual, '2026-12-16'), { tipo: 'renovacao', dia: '2026-12-28', dias: 12 });
  assert.equal(c.avisoDaAssinatura(anual, '2026-12-12'), null);
});

const trio = [
  { id: 'cartao', saldo: 300000, juros: 12, pagamento: 45000 },
  { id: 'emprestimo', saldo: 800000, juros: 3, pagamento: 40000 },
  { id: 'loja', saldo: 90000, juros: 5, pagamento: 15000 },
];

test('o exemplo do simulador do ADR-016, com R$ 200 a mais por mês', () => {
  const resumo = r => [r.meses, r.juros, r.primeira];
  assert.deepEqual(resumo(c.simular(trio, 0, 'juro')), [19, 642183, 8]);
  assert.deepEqual(resumo(c.simular(trio, 20000, 'juro')), [14, 419195, 8]);
  assert.deepEqual(resumo(c.simular(trio, 20000, 'saldo')), [14, 446742, 3]);
});

test('a dívida que não diminui não tem data', () => {
  assert.equal(c.projetar(100000, 10, 10000), null);
  assert.equal(c.simular([{ id: 'x', saldo: 100000, juros: 10, pagamento: 9000 }], 0, 'juro'), null);
  const divida = item({ kind: 'debt', nome: 'Rotativo', tipo: 'saldo', saldo: 100000, juros: 10, valor: 10000, primeira: '2026-12-20' });
  const situacao = c.situacaoDaDivida(divida, [], '2026-12-16');
  assert.deepEqual([situacao.falta, situacao.quitaEm, situacao.juros], [100000, null, null]);
});

test('dívidas: pagar a parcela diminui; a de saldo sem juros quita na data e a última parcela é só o que falta', () => {
  const familia = item({ kind: 'debt', id: 'fam', nome: 'Mãe', tipo: 'saldo', saldo: 25000, valor: 10000, primeira: '2026-12-10' });
  assert.deepEqual([c.situacaoDaDivida(familia, [], '2026-12-05').quitaEm, c.situacaoDaDivida(familia, [], '2026-12-05').falta], ['2027-02', 25000]);
  const pagos = [pagar(familia, '2026-12', 10000, '2026-12-10'), pagar(familia, '2027-01', 10000, '2027-01-10')];
  assert.equal(c.situacaoDaDivida(familia, pagos, '2027-01-15').falta, 5000);
  assert.equal(c.vencimentos([familia], pagos, '2027-02-01', '2027-02-28').find(v => !v.pagamento).valor, 5000);
  const fim = [...pagos, pagar(familia, '2027-02', 5000, '2027-02-10')];
  assert.equal(c.situacaoDaDivida(familia, fim, '2027-03-01').quitada, true);
  assert.equal(c.vencimentos([familia], fim, '2027-03-01', '2027-03-31').filter(v => !v.pagamento).length, 0);
  const tv = item({ kind: 'debt', id: 'tv', nome: 'TV', tipo: 'parcelada', restantes: 2, valor: 10000, primeira: '2026-12-10' });
  assert.deepEqual(c.vencimentos([tv], [], '2027-06-01', '2027-06-30').map(v => v.periodo), ['2026-12', '2027-01']);
});

test('dinheiro em centavos inteiros', () => {
  for (const [texto, valor] of [['99,90', 9990], ['1.234,56', 123456], ['R$ 1.500', 150000], ['99.9', 9990], ['0,1', 10], ['-5', -500]]) assert.equal(c.lerCentavos(texto), valor, texto);
  for (const texto of ['', 'abc', '1,2,3', '10,999']) assert.equal(c.lerCentavos(texto), null, texto);
  assert.throws(() => c.validarItem({ kind: 'bill', nome: 'x', valor: 1.5, repeticao: 'mensal', primeira: '2026-12-01' }, 'a', 'b'), /valor/);
});

test('o ciclo de cada conta e o período que ele paga', () => {
  const mensal = item({ kind: 'bill', nome: 'Internet', valor: 9990, primeira: '2026-12-03' });
  assert.deepEqual(c.agendaDaConta(mensal), { per: 'month', windowFrom: 1, windowTo: 3 });
  assert.equal(c.periodoDoCiclo(mensal, new Date(2027, 0, 28, 12)), '2027-01');
  const semanal = item({ kind: 'bill', nome: 'Feira', valor: 1, repeticao: 'semanal', primeira: '2026-12-17' });
  assert.equal(c.periodoDoCiclo(semanal, new Date(2026, 11, 26, 12)), '2026-12-24');
  assert.equal(c.agendaDaConta(item({ kind: 'bill', nome: 'Seguro', valor: 1, repeticao: 'trimestral' })), null);
});
