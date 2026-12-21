import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Cofre vivo: o dinheiro enquanto se digita e a frase que confirma o cadastro antes de salvar.
process.env.TZ = 'America/Recife';
const out = await build({ stdin: { contents: `
export * from './src/lib/cofre/digitar'; export * from './src/lib/cofre/dinheiro'; export * from './src/lib/cofre/frase'; export * from './src/lib/cofre/itens';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const c = mod.exports;

const teclar = (teclas, inicio = '') => [...teclas].reduce((texto, tecla) => c.digitarDinheiro(texto + tecla, texto), inicio);
const liso = texto => texto.replace(/\u00a0/g, ' ');

test('digitar dinheiro põe o ponto do milhar e lê o mesmo valor', () => {
  for (const [teclas, tela, centavos] of [['1234567,89', '1.234.567,89', 123456789], ['1200', '1.200', 120000], ['99.90', '99,90', 9990], ['0,5', '0,5', 50], ['10,999', '10,99', 1099], ['1,2,3', '1,23', 123], ['-1500', '-1.500', -150000], ['007', '7', 700]]) {
    assert.equal(teclar(teclas), tela, teclas);
    assert.equal(c.lerCentavos(tela), centavos, teclas);
  }
});

test('o valor colado é lido inteiro, e o que não é número fica como veio', () => {
  for (const [colado, tela] of [['R$ 1.500', '1.500'], ['99.90', '99,90'], ['1234,5', '1.234,50'], ['2500', '2.500'], ['1,234.56', '1,234.56'], ['abc', 'abc']]) assert.equal(c.digitarDinheiro(colado, ''), tela, colado);
  assert.equal(c.digitarDinheiro('99.90', '1.200,00'), '99,90');
  assert.equal(c.lerCentavos('1,234.56'), null);
  // Um trecho que entra de uma vez depois do que já estava escrito.
  assert.equal(c.digitarDinheiro('1.239.567.5', '1.239.567'), '1.239.567,5');
  assert.equal(c.digitarDinheiro('12,3045', '12,30'), '12,30');
});

test('apagar não troca milhar por centavo, e o cursor não prende no ponto', () => {
  assert.equal(c.digitarDinheiro('1.23', '1.234'), '123');
  assert.equal(c.digitarDinheiro('1.23', '1.234,56'), '123');
  assert.equal(c.digitarDinheiro('', '1.234'), '');
  // Apagar logo depois do ponto: o ponto volta, mas o cursor fica antes dele.
  assert.equal(c.digitarDinheiro('1234', '1.234'), '1.234');
  assert.equal(c.cursorDepois('1234', 1, '1.234'), 1);
  assert.equal(c.cursorDepois('1.2345', 6, '12.345'), 6);
  assert.equal(c.mostrarDigitado('1200,00'), '1.200,00');
});

test('a frase usa as contas do Cofre', () => {
  const hoje = '2026-12-21', frase = entrada => liso(c.fraseDoItem(c.validarItem({ nome: 'x', repeticao: 'mensal', primeira: '2027-01-10', ...entrada }, 'a', ''), [], hoje, v => c.emReais(v)));
  assert.equal(frase({ kind: 'bill', valor: 12000 }), 'Todo mês, R$ 120,00. Vence em 10 de janeiro de 2027.');
  assert.equal(frase({ kind: 'bill', valor: 12000, estimado: true, primeira: hoje }), 'Todo mês, cerca de R$ 120,00. Vence hoje.');
  assert.equal(frase({ kind: 'income', valor: 350000, primeira: '2027-01-01' }), 'Todo mês, entram R$ 3.500,00. Próxima vez em 1º de janeiro de 2027.');
  assert.equal(frase({ kind: 'subscription', valor: 2990 }), 'Todo mês, R$ 29,90 (R$ 358,80 por ano). Próxima cobrança em 10 de janeiro de 2027.');
  assert.equal(frase({ kind: 'subscription', valor: 12000, repeticao: 'anual', testeAte: '2027-01-10' }), 'Todo ano, R$ 120,00 (cerca de R$ 10,00 por mês). Grátis até lá: primeira cobrança em 10 de janeiro de 2027.');
  assert.equal(frase({ kind: 'subscription', valor: 2990, estado: 'pausada' }), 'Pausada: não é cobrada enquanto estiver assim.');
  assert.equal(frase({ kind: 'debt', valor: 30000, tipo: 'parcelada', restantes: 8 }), 'Faltam 8 parcelas, R$ 2.400,00. Quita em agosto de 2027.');
  assert.equal(frase({ kind: 'debt', valor: 30000, tipo: 'parcelada', restantes: 1 }), 'Falta 1 parcela, R$ 300,00. Quita em janeiro de 2027.');
  assert.match(frase({ kind: 'debt', valor: 1000, tipo: 'saldo', saldo: 100000, juros: 5 }), /não cobre os juros/);
  assert.equal(frase({ kind: 'goal', valor: 120000, prazo: '2027-03-15' }), 'Faltam R$ 1.200,00. São R$ 300,00 por mês até março de 2027.');
});
