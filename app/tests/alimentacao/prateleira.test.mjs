import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O guarda-comida do "Em casa": cada alimento no lugar do dia em que vence, e a frase que diz por onde começar.
const out = await build({ entryPoints: ['src/lib/alimentacao/prateleira.ts'], bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const lib = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const HOJE = '2026-12-30', item = (nome, validade, extra = {}) => ({ id: nome, nome, validade, cadastro: HOJE, ...extra });
const nomes = itens => itens.map(i => i.nome);

test('sete lugares a partir de hoje, atravessando o ano, e o resto embaixo', () => {
  const p = lib.prateleiras([item('Tomate', '2027-01-05'), item('Leite', HOJE), item('Ovos', '2027-01-06'), item('Requeijão', '2026-12-29')], HOJE);
  assert.deepEqual(p.semana.map(l => l.rotulo), ['Hoje', 'Qui', 'Sex', 'Sáb', 'Dom', 'Seg', 'Ter']);
  assert.deepEqual(nomes(p.semana[0].itens), ['Leite']);
  assert.deepEqual(nomes(p.semana[6].itens), ['Tomate']);
  assert.deepEqual([nomes(p.vencidos), nomes(p.depois)], [['Requeijão'], ['Ovos']]);
});

test('aberto fica no dia do prazo novo, e nenhum alimento some nem aparece duas vezes', () => {
  const itens = [item('Suco', '2027-03-01', { aberto: { dia: HOJE, ate: '2026-12-31' } }), item('Mel', '2027-09-01'), item('Pão', '2026-12-31')];
  const p = lib.prateleiras(itens, HOJE), todos = [...p.semana.flatMap(l => l.itens), ...p.vencidos, ...p.depois];
  assert.deepEqual(nomes(p.semana[1].itens), ['Pão', 'Suco']);
  assert.equal(todos.length, itens.length);
});

test('a frase fala só do primeiro dia que vem', () => {
  const frase = (...itens) => lib.porOndeComecar(lib.prateleiras(itens, HOJE), HOJE);
  assert.equal(frase(item('Leite', HOJE), item('Pão', '2027-01-02')), 'Leite vence hoje.');
  assert.equal(frase(item('Alface', '2026-12-31'), item('Iogurte', '2026-12-31')), 'Alface e Iogurte vencem amanhã.');
  assert.equal(frase(item('A', '2027-01-02'), item('B', '2027-01-02'), item('C', '2027-01-02')), 'A e mais 2 vencem sábado.');
  assert.equal(frase(item('Requeijão', '2026-12-20')), 'Nada vence nos próximos 7 dias.');
  assert.equal(frase(), '');
});

test('número solto ganha "unidades"; com unidade ou uma só, fica como está', () => {
  assert.equal(lib.quantoTem({ quantidade: 12 }), '12 unidades');
  assert.equal(lib.quantoTem({ quantidade: 4, unidade: 'potes' }), '4 potes');
  assert.equal(lib.quantoTem({ quantidade: 1 }), '');
  assert.equal(lib.quantoTem({}), '');
});
