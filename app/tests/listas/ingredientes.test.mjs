import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O ingrediente da receita com nome de mercado, sem repetir o que já está na lista.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/ingredientes';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const lib = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);

test('o nome da tabela vira o nome que se usa no mercado', () => {
  for (const [tabela, mercado] of [
    ['Arroz, tipo 1, cozido', 'Arroz'], ['Arroz integral cozido', 'Arroz integral'], ['Banana prata crua', 'Banana prata'], ['Leite de vaca integral', 'Leite integral'], ['Leite, de coco', 'Leite de coco'],
    ['Carne, bovina, patinho, sem gordura, cru', 'Patinho'], ['Carne, bovina, seca, crua', 'Carne seca'], ['Frango, peito, sem pele, cru', 'Peito de frango'], ['Frango, inteiro, sem pele, assado', 'Frango'],
    ['Porco, lombo, cru', 'Lombo de porco'], ['Ovo frito', 'Ovo'], ['Achocolatado em pó', 'Achocolatado em pó'], ['Leite, em pó', 'Leite em pó'],
    ['Inhame, frito(a) ou refogado(a) ou ensopado', 'Inhame'], ['Torrada', 'Torrada'], ['Cream cheese sem gordura', 'Cream cheese sem gordura'], ['Atum em água escorrido', 'Atum em água'],
  ]) assert.equal(lib.nomeDeMercado(tabela), mercado, tabela);
});

test('a variedade não vira outra compra, o produto diferente sim', () => {
  for (const [um, outro] of [['banana', 'Banana prata crua'], ['leite', 'Leite de vaca integral'], ['Ovos', 'Ovo cozido'], ['batatas', 'Batata, inglesa, cozida'], ['feijão', 'Feijão carioca cozido']]) assert.equal(lib.chaveDeMercado(um), lib.chaveDeMercado(outro), outro);
  for (const [um, outro] of [['leite', 'Leite de coco'], ['batata', 'Batata-doce cozida'], ['arroz', 'Arroz integral'], ['feijão', 'Feijão preto'], ['pão', 'Pão de queijo'], ['leite', 'Leite desnatado']]) assert.notEqual(lib.chaveDeMercado(um), lib.chaveDeMercado(outro), outro);
});

test('a receita pede cada ingrediente uma vez, e diz o que já está na lista', () => {
  const comida = (id, nome, extra = {}) => ({ id, nome, base: 'g', medidas: [], kcal: 1, ...extra }), ing = (alimentoId, nome) => ({ alimentoId, nome, gramas: 10, por100: { kcal: 1 } });
  const aveia = comida('a', 'Aveia da feira'), velho = comida('v', 'Mel antigo', { arquivado: true });
  const calda = comida('c', 'Calda', { receita: { ingredientes: [ing('taco:9', 'Açúcar, cristal'), ing('m', 'Mingau')] } });
  const mingau = comida('m', 'Mingau', { receita: { ingredientes: [ing('a', 'Aveia'), ing('taco:1', 'Banana prata crua'), ing('taco:2', 'Banana nanica crua'), ing('taco:3', 'Leite de vaca integral'), ing('v', 'Mel antigo'), ing('c', 'Calda')] } });
  const lista = lib.ingredientesDaCompra(mingau, [aveia, velho, calda, mingau], ['banana']);
  assert.deepEqual(lista.map(item => [item.nome, item.alimentoId, item.naLista]), [
    ['Aveia da feira', 'a', undefined], ['Banana prata', undefined, 'banana'], ['Leite integral', undefined, undefined], ['Mel antigo', undefined, undefined], ['Açúcar cristal', undefined, undefined],
  ]);
});
