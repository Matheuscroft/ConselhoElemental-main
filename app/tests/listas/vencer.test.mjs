import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// "Para vencer" (ADR-028, fase 2): junta a validade do Caldeirão, dos Elixires e do Espelho. Só lê; os remédios ficam à parte.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/vencer';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const lib = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);

const HOJE = '2026-12-23';
const comida = (nome, validade, extra = {}) => ({ id: nome, nome, validade, cadastro: '2026-12-01', ...extra });
const produto = (nome, aberto, extra = {}) => ({ id: nome, kind: 'produto', nome, tipo: 'protetor', validadeMeses: 6, potes: aberto ? [{ id: `p-${nome}`, aberto }] : [], ...extra });
const ajustes = (interruptores = { pele: true, cabelo: true }) => ({ id: 'ajustes', kind: 'ajustes', interruptores });
const remedio = (nome, validade, extra = {}) => ({ id: nome, nome, ...(validade ? { validade } : {}), ...extra });
const ver = ({ espelho = [], botica = [], casa = [] } = {}) => lib.paraVencer({ espelhoItens: espelho, botica: { itens: botica } }, casa, HOJE);
const nomes = visao => visao.faixas.map(faixa => [faixa.id, faixa.itens.map(item => item.nome)]);

test('alimentos e produtos juntos, em ordem de data, nas três faixas', () => {
  const visao = ver({
    casa: [comida('Arroz', '2027-06-01'), comida('Iogurte', '2026-12-22'), comida('Molho', '2027-05-01', { aberto: { dia: '2026-12-22', ate: '2026-12-25' } })],
    espelho: [ajustes(), produto('Protetor', '2026-06-24'), produto('Hidratante', '2026-06-01'), produto('Creme', '2026-12-01')],
  });
  assert.deepEqual(nomes(visao), [['vencidos', ['Hidratante', 'Iogurte']], ['semana', ['Protetor', 'Molho']], ['depois', ['Arroz', 'Creme']]]);
  assert.deepEqual(visao.faixas[1].itens.map(item => [item.modulo, item.dia, item.aberto]), [['espelho', '2026-12-24', true], ['caldeirao', '2026-12-25', true]]);
});

test('do Espelho, só o pote aberto, com validade, em uso e de interruptor ligado', () => {
  const visao = ver({ espelho: [ajustes(), produto('Fechado', null), produto('Sem prazo', '2026-06-01', { validadeMeses: undefined }), produto('Arquivado', '2026-06-01', { arquivado: true }),
    produto('Acabou', null, { potes: [{ id: 'x', aberto: '2026-01-01', acabou: '2026-05-01' }] })] });
  assert.deepEqual(nomes(visao), []);
  assert.deepEqual(nomes(ver({ espelho: [ajustes({ pele: false, cabelo: false }), produto('Protetor', '2026-06-24')] })), []);
});

test('os remédios nunca entram nas faixas: ficam no grupo deles, em ordem, sem os arquivados e os sem validade', () => {
  const visao = ver({ botica: [remedio('B', '2027-01-10'), remedio('A', '2026-12-20'), remedio('Sem data'), remedio('Data ruim', '2026-02-31'), remedio('Velho', '2026-01-01', { arquivado: true })] });
  assert.deepEqual(nomes(visao), []);
  assert.deepEqual(visao.remedios.map(item => item.nome), ['A', 'B']);
});

test('cada item leva para a tela onde mora', () => {
  assert.deepEqual(lib.ROTA_DE_ORIGEM, { caldeirao: '/caldeirao?ver=em-casa', espelho: '/espelho?aba=prateleira', botica: '/botica?aba=meus' });
  assert.equal(lib.rotaDoItem({ modulo: 'caldeirao', id: 'a b' }), '/caldeirao?ver=em-casa&item=a%20b');
  assert.equal(lib.rotaDoItem({ modulo: 'espelho', id: 'x' }), '/espelho?aba=prateleira');
});

test('o varal vai do mais urgente ao mais distante, com só o vencido mais recente e no máximo oito etiquetas', () => {
  const item = dia => ({ id: dia, modulo: 'caldeirao', nome: dia, dia, aberto: false });
  const passados = ['2026-12-01', '2026-12-20', '2026-12-22'].map(item), futuros = Array.from({ length: 9 }, (_, i) => item(`2027-01-0${i + 1}`));
  assert.deepEqual(lib.noVaral([...passados, item(HOJE)], HOJE).map(i => i.dia), ['2026-12-22', HOJE]);
  assert.deepEqual(lib.noVaral(passados, HOJE), passados, 'só vencidos: aparecem todos');
  assert.equal(lib.noVaral([...passados, ...futuros], HOJE).length, 8);
  assert.deepEqual(lib.noVaral([], HOJE), []);
});
