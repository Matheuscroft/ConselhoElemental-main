import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O guarda-comida do "Em casa": cada alimento no lugar do dia em que vence, e a frase que diz por onde começar.
const out = await build({ entryPoints: ['src/lib/alimentacao/prateleira.ts'], bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const lib = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const HOJE = '2026-12-30', item = (nome, validade, extra = {}) => ({ id: nome, nome, validade, cadastro: HOJE, ...extra });
const nomes = itens => itens.map(i => i.nome);

test('de hoje a daqui a uma semana, atravessando o ano, e o resto embaixo', () => {
  const p = lib.prateleiras([item('Tomate', '2027-01-05'), item('Leite', HOJE), item('Queijo', '2027-01-06'), item('Ovos', '2027-01-07'), item('Requeijão', '2026-12-29')], HOJE);
  assert.deepEqual(p.semana.map(l => l.rotulo), ['Hoje', 'Qui', 'Sex', 'Sáb', 'Dom', 'Seg', 'Ter', 'Qua']);
  assert.deepEqual(nomes(p.semana[7].itens), ['Queijo'], 'o prazo de "1 semana" fica na prateleira de cima');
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
  const tudo = (...itens) => lib.porOndeComecar(lib.prateleiras(itens, HOJE), HOJE), frase = (...itens) => tudo(...itens).frase;
  assert.equal(frase(item('Leite', HOJE), item('Pão', '2027-01-02')), 'Leite vence hoje.');
  assert.equal(frase(item('Alface', '2026-12-31'), item('Iogurte', '2026-12-31')), 'Alface e Iogurte vencem amanhã.');
  assert.equal(frase(item('A', '2027-01-02'), item('B', '2027-01-02'), item('C', '2027-01-02')), 'A e mais 2 vencem sábado.');
  assert.equal(frase(item('Mel', '2027-06-01')), 'Nada vence nos próximos 7 dias.');
  assert.equal(frase(item('iogurte', '2027-01-06')), 'Iogurte vence em 7 dias.');
  assert.equal(frase(item('Requeijão', '2026-12-20'), item('Mel', '2027-06-01')), 'Requeijão já passou da data.');
  assert.equal(frase(item('A', '2026-12-20'), item('B', '2026-12-21')), '2 alimentos já passaram da data.');
  assert.deepEqual(tudo(item('Leite', HOJE), item('A', '2026-12-20'), item('B', '2026-12-21')), { frase: 'Leite vence hoje.', tambem: 'E 2 já passaram da data.' });
  assert.equal(tudo(item('Leite', HOJE), item('Presunto', '2026-12-29')).tambem, 'Presunto já passou da data.');
  assert.equal(frase(), '');
});

test('número solto ganha "unidades"; com unidade ou uma só, fica como está', () => {
  assert.equal(lib.quantoTem({ quantidade: 12 }), '12 unidades');
  assert.equal(lib.quantoTem({ quantidade: 4, unidade: 'potes' }), '4 potes');
  assert.equal(lib.quantoTem({ quantidade: 1 }), '');
  assert.equal(lib.quantoTem({}), '');
});

test('a receita vem do nome inteiro do ingrediente ou da despensa, e nunca do que passou da data', () => {
  const receita = (nome, ...partes) => ({ nome, receita: { ingredientes: partes.map(([alimentoId, parte]) => ({ alimentoId, nome: parte, gramas: 100 })) } });
  const despensa = [receita('Mingau', ['taco:1', 'Leite, de vaca, integral']), receita('Brigadeiro', ['taco:2', 'Leite condensado']), { ...receita('Bolo antigo', ['taco:1', 'Leite']), arquivado: true }, receita('Vitamina', ['p1', 'Iogurte da marca']), { nome: 'Leite' }];
  assert.deepEqual(lib.receitasCom({ nome: 'Leite' }, despensa), ['Mingau']);
  assert.deepEqual(lib.receitasCom({ nome: 'Iogurte natural', alimentoId: 'p1' }, despensa), ['Vitamina']);
  assert.deepEqual(lib.receitasCom({ nome: 'Pão' }, despensa), []);
  assert.deepEqual(lib.receitaParaUsar(lib.prateleiras([item('Pão', HOJE), item('Leite', '2027-01-02')], HOJE), despensa), { alimento: 'Leite', receita: 'Mingau' });
  assert.equal(lib.receitaParaUsar(lib.prateleiras([item('Leite', '2026-12-20'), item('Leite', '2027-05-02', { id: 'b' })], HOJE), despensa), null);
});

test('a lista curta mostra o urgente e conta o resto; um só escondido não vale o botão', () => {
  const muitos = (n, dia, prefixo) => Array.from({ length: n }, (_, i) => item(`${prefixo}${i}`, dia));
  const conta = c => [c.vencidos.length, c.semana.length, c.depois.length, c.escondidos];
  const curta = (...itens) => conta(lib.linhasCurtas(lib.prateleiras(itens, HOJE)));
  assert.deepEqual(curta(...muitos(3, '2026-12-20', 'v'), ...muitos(6, HOJE, 's'), ...muitos(4, '2027-04-01', 'd')), [2, 4, 0, 7]);
  assert.deepEqual(curta(...muitos(2, '2026-12-20', 'v'), ...muitos(4, HOJE, 's'), ...muitos(1, '2027-04-01', 'd')), [2, 4, 1, 0]);
  assert.deepEqual(curta(...muitos(7, '2027-04-01', 'd')), [0, 0, 4, 3]);
  assert.deepEqual(curta(), [0, 0, 0, 0]);
});
