import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Cofre (ADR-016), fase 2: extrato lido no aparelho, sugestões de assinatura, metas e reserva.
process.env.TZ = 'America/Recife';

const out = await build({ stdin: { contents: `export * from './src/lib/cofre/extrato'; export * from './src/lib/cofre/metas'; export * from './src/lib/cofre/saldo'; export * from './src/lib/cofre/itens';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { lerExtrato, decodificar, limparDescricao, repetidas, sugerirAssinaturas, guardadoDe, situacaoDaMeta, gastoFixoPorMes, movimentos, saldoEm, validarItem } = mod.exports;

const OFX = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203120000[-3:BRT]<TRNAMT>-21.90<FITID>a1<MEMO>Pagamento - Musica
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261205<TRNAMT>1500,00<FITID>a2<MEMO>Pix recebido - Ana - •••.123.456-•• - Banco 0001 conta 1234567-8
</STMTTRN>
</BANKTRANLIST><LEDGERBAL><BALAMT>2350.10<DTASOF>20261210</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

test('OFX: valores em centavos, saldo do banco e descrição sem CPF nem número de conta', () => {
  const e = lerExtrato(OFX);
  assert.deepEqual(e.linhas.map(l => [l.dia, l.valor]), [['2026-12-03', -2190], ['2026-12-05', 150000]]);
  assert.deepEqual(e.saldo, { valor: 235010, dia: '2026-12-10' });
  assert.equal(e.cartao, false);
  assert.doesNotMatch(e.linhas[1].descricao, /\d{5}|123|•/);
  assert.match(e.linhas[1].descricao, /Pix recebido - Ana/);
  assert.equal(limparDescricao('Compra CPF 123.456.789-00 loja'), 'Compra CPF loja');
  assert.deepEqual(lerExtrato(OFX).linhas.map(l => l.id), e.linhas.map(l => l.id), 'o mesmo arquivo dá os mesmos ids');
});

test('CSV de conta e de fatura, com aspas, ponto e vírgula e linhas antes do cabeçalho', () => {
  const conta = lerExtrato('Extrato\nPeríodo;01/12 a 10/12\nData Lançamento;Histórico;Descrição;Valor;Saldo\n03/12/2026;Pix enviado;"Padaria; do Zé";-1.234,56;10,00\n');
  assert.deepEqual([conta.linhas[0].dia, conta.linhas[0].valor, conta.cartao], ['2026-12-03', -123456, false]);
  assert.match(conta.linhas[0].descricao, /Padaria; do Zé/);
  const fatura = lerExtrato('date,title,amount\n2026-12-01,Musica,21.90\n2026-12-02,Mercado,80\n');
  assert.equal(fatura.cartao, true);
  assert.deepEqual(fatura.linhas.map(l => l.valor), [-2190, -8000]);
  assert.throws(() => lerExtrato('a;b\n1;2'), /colunas/);
  assert.throws(() => lerExtrato('Data;Valor\n31/02/2026;10'), /nenhum lançamento/);
  assert.equal(decodificar(new Uint8Array([0x5A, 0xE9]).buffer), 'Zé');
});

test('o que já está no Cofre não volta, uma vez para cada', () => {
  const linhas = lerExtrato('Data;Valor;Descrição\n03/12/2026;-10;Cafe\n03/12/2026;-10;Cafe\n').linhas;
  assert.equal(new Set(linhas.map(l => l.id)).size, 2);
  assert.equal(repetidas(linhas, [{ id: 'x', kind: 'out', valor: 1000, dia: '2026-12-04' }]).size, 1);
  assert.equal(repetidas(linhas, linhas.map(l => ({ id: l.id, kind: 'out', valor: 1000, dia: l.dia }))).size, 2);
});

test('assinatura sugerida só quando se repete por mês, com valor parecido, e ainda não cadastrada', () => {
  const linhas = lerExtrato('Data;Valor;Descrição\n05/10/2026;-21,90;Musica\n05/11/2026;-21,90;Musica\n05/12/2026;-22,90;Musica\n01/12/2026;-30;Mercado\n08/12/2026;-30;Mercado\n').linhas;
  assert.deepEqual(sugerirAssinaturas(linhas, [], '2026-12-16'), [{ nome: 'Musica', valor: 2290, proxima: '2027-01-05', vezes: 3 }]);
  assert.deepEqual(sugerirAssinaturas(linhas, [{ kind: 'subscription', nome: 'Música' }], '2026-12-16'), []);
});

const meta = (dados = {}) => validarItem({ kind: 'goal', nome: 'Viagem', valor: 100000, repeticao: 'mensal', primeira: '2026-12-16', ...dados }, 'm', '2026-12-16T12:00:00Z');
const mov = (id, kind, valor) => ({ id, kind, valor, dia: '2026-12-16', registradoEm: '2026-12-16T13:00:00Z', itemId: 'm' });

test('meta: guardado é o inicial mais o guardado menos o retirado; com prazo, quanto por mês', () => {
  const m = meta({ inicial: 10000, prazo: '2027-03-31' }), lancamentos = [mov('a', 'out', 30000), mov('b', 'in', 10000)];
  assert.equal(guardadoDe(m, lancamentos), 30000);
  assert.deepEqual(situacaoDaMeta(m, lancamentos, '2026-12-16'), { guardado: 30000, falta: 70000, fracao: 0.3, porMes: 17500, prazoPassou: false });
  assert.equal(situacaoDaMeta(m, lancamentos, '2027-04-01').prazoPassou, true);
});

test('guardar sai do saldo e aparece com o nome; a meta não vira vencimento nem gasto fixo', () => {
  const m = meta(), saldo = { id: 's', kind: 'balance', valor: 50000, dia: '2026-12-16', registradoEm: '2026-12-16T12:00:00Z' };
  assert.equal(saldoEm([m], [saldo, mov('a', 'out', 20000)], '2026-12-16'), 30000);
  assert.equal(movimentos([m], [mov('a', 'out', 20000)], '2026-12-01', '2026-12-31')[0].descricao, 'Guardado: Viagem');
  const conta = { kind: 'bill', valor: 12000, repeticao: 'mensal' }, anual = { kind: 'subscription', valor: 12000, repeticao: 'anual' }, fatura = { kind: 'subscription', valor: 999, repeticao: 'mensal', cobradaEm: 'x' };
  assert.equal(gastoFixoPorMes([m, conta, anual, fatura]), 13000);
});
