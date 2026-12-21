import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Morada (ADR-026), fase 2: ritmo por item, rodízio dos itens longos e faxina rápida. Nada disso muda a conta B.
const out = await build({ stdin: { contents: `export * from './src/lib/morada/pontos'; export * from './src/lib/morada/tipos'; export * from './src/lib/morada/registros'; export * from './src/lib/morada/ritmo';`,
  resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const INICIO = '2026-01-01', HOJE = '2026-03-10';
const faxina = (listaId, dia, marcados, minutos = 0) => ({ id: `${listaId}-${dia}-${marcados.join('')}`, kind: 'faxina', paiId: listaId, dia, minutos, marcados, total: 9 });
const umaLista = (id, itens, extra = {}) => ({ id, kind: 'lista', titulo: id, comodo: id, subarea: 'sub-casa-limpeza', esforco: 3, cadastro: INICIO, itens, ...extra });

test('ritmo por item: sem ritmo próprio o item aparece sempre; com ritmo só quando venceu', () => {
  const lista = umaLista('banheiro', [{ id: 'a', titulo: 'Box' }, { id: 'v', titulo: 'Vidros', cadaDias: 30 }]);
  // Vidros nunca feito: vence desde o cadastro, entra.
  assert.deepEqual(plain(lib.itensDaFaxina(lista, [], HOJE).itens.map(item => item.id)), ['a', 'v']);
  // Vidros feito há 5 dias: está em dia, fica de fora e a tela mostra por quê.
  const feito = [faxina('banheiro', '2026-03-05', ['a', 'v'])];
  const { itens, guardados } = lib.itensDaFaxina(lista, feito, HOJE);
  assert.deepEqual(itens.map(item => item.id), ['a']);
  assert.equal(guardados.length, 1);
  assert.equal(guardados[0].motivo, 'em-dia');
  assert.match(guardados[0].texto, /Último há 5 dias · próximo por volta do/);
  // Feito há 30 dias: venceu hoje, volta.
  assert.deepEqual(lib.itensDaFaxina(lista, [faxina('banheiro', '2026-02-08', ['v'])], HOJE).itens.map(item => item.id), ['a', 'v']);
});

test('o ritmo do item vem do item, depois do "a cada N dias" da lista, depois de uma semana', () => {
  const item = { id: 'x', titulo: 'X' };
  assert.equal(lib.ritmoEfetivo({}, { ...item, cadaDias: 45 }), 45);
  assert.equal(lib.ritmoEfetivo({ ritmo: { tipo: 'cada', cadaDias: 10 } }, item), 10);
  assert.equal(lib.ritmoEfetivo({ ritmo: { tipo: 'semana', dias: [6] } }, item), 7);
  assert.equal(lib.ritmoEfetivo({}, item), 7);
});

test('rodízio: itens longos vencidos entram até 2 por faxina, os mais atrasados primeiro; o resto espera', () => {
  const longos = ['p', 'q', 'r', 's'].map((id, i) => ({ id, titulo: id.toUpperCase(), cadaDias: 30 + i }));
  const lista = umaLista('casa', [{ id: 'a', titulo: 'Varrer' }, ...longos]);
  // Todos feitos há 40 dias: atraso 10, 9, 8, 7 → entram p e q.
  const registros = [faxina('casa', '2026-01-30', ['p', 'q', 'r', 's'])];
  const { itens, guardados } = lib.itensDaFaxina(lista, registros, HOJE);
  assert.deepEqual(itens.map(item => item.id).sort(), ['a', 'p', 'q']);
  assert.deepEqual(guardados.map(guardado => [guardado.item.id, guardado.motivo]).sort(), [['r', 'proxima'], ['s', 'proxima']]);
  // Na faxina seguinte, p e q já foram: r e s têm vez, sem acumular tudo num dia.
  const depois = [...registros, faxina('casa', '2026-03-10', ['p', 'q'])];
  assert.deepEqual(lib.itensDaFaxina(lista, depois, '2026-03-11').itens.map(item => item.id).sort(), ['a', 'r', 's']);
});

test('item com ritmo curto (menos de 30 dias) vencido entra sempre; o limite é só dos longos', () => {
  const curtos = ['p', 'q', 'r'].map(id => ({ id, titulo: id, cadaDias: 7 }));
  const lista = umaLista('casa', curtos);
  assert.equal(lib.itensDaFaxina(lista, [], HOJE).itens.length, 3);
});

test('faxina rápida: os mais atrasados de todas as listas, o que cabe em 15 minutos (7 itens)', () => {
  const a = umaLista('a', Array.from({ length: 5 }, (_, i) => ({ id: `a${i}`, titulo: `A${i}` })), { cadastro: '2026-02-01' });
  const b = umaLista('b', Array.from({ length: 5 }, (_, i) => ({ id: `b${i}`, titulo: `B${i}` })), { cadastro: '2026-03-01' });
  const registros = [faxina('a', '2026-03-09', ['a0', 'a1'])];
  const rapida = lib.montarRapida([a, b], registros, HOJE);
  assert.equal(lib.MINUTOS_DA_RAPIDA, 15);
  assert.equal(rapida.length, 7, 'floor(15 / 2)');
  // a0 e a1 foram ontem (em dia, ritmo de uma semana): ficam de fora. Os da lista antiga (mais atrasados) vêm antes.
  assert.ok(!rapida.some(item => ['a0', 'a1'].includes(item.itemId)));
  assert.deepEqual(rapida.slice(0, 3).map(item => item.listaId), ['a', 'a', 'a']);
  assert.equal(rapida.filter(item => item.listaId === 'b').length, 4);
  assert.equal(lib.montarRapida([a, b], registros, HOJE, 4).length, 2);
  assert.equal(lib.montarRapida([a, b], registros, HOJE, 1).length, 1, 'sempre ao menos um item');
});

test('faxina rápida: lista arquivada fica de fora; nada atrasado devolve vazio; longos seguem o rodízio', () => {
  const a = umaLista('a', [{ id: 'x', titulo: 'X' }], { arquivado: true });
  assert.deepEqual(lib.montarRapida([a], [], HOJE), []);
  const b = umaLista('b', [{ id: 'y', titulo: 'Y' }]);
  assert.deepEqual(lib.montarRapida([b], [faxina('b', HOJE, ['y'])], HOJE), []);
  const c = umaLista('c', ['1', '2', '3', '4'].map(id => ({ id, titulo: id, cadaDias: 60 })));
  assert.equal(lib.montarRapida([c], [], HOJE).length, 2, 'só 2 itens longos por lista');
});

test('repartirMinutos: não perde nem cria minuto; sem cronômetro ninguém ganha tempo', () => {
  assert.deepEqual(lib.repartirMinutos(15, [5, 3, 2]), [8, 4, 3], '7,5 · 4,5 · 3: o resto vai para o primeiro empate');
  for (const [minutos, partes] of [[15, [5, 3, 2]], [7, [1, 1, 1]], [1, [3, 4]], [90, [2]], [10, [1, 1, 1, 1, 1, 1, 1]]]) {
    assert.equal(lib.repartirMinutos(minutos, partes).reduce((s, v) => s + v, 0), minutos, `${minutos} em ${partes}`);
  }
  assert.deepEqual(lib.repartirMinutos(0, [4, 2]), [0, 0]);
  assert.deepEqual(lib.repartirMinutos(10, []), []);
});

// ---------- A loja ----------
function casa() {
  const f = fixture(), s = () => f.core.getState();
  const nova = (titulo, itens) => {
    const feita = s().addLista({ titulo, esforco: 3, itens });
    f.core.setState(state => ({ moradaItens: state.moradaItens.map(item => item.id === feita.id ? { ...item, cadastro: INICIO } : item) }));
    return s().moradaItens.find(item => item.id === feita.id);
  };
  return { f, s, nova };
}
const DIA = '2026-03-04';

test('item com ritmo próprio: grava, edita e valida de 2 a 365 dias', () => {
  const { s, nova } = casa();
  const lista = nova('Banheiro', [{ titulo: 'Box' }, { titulo: 'Vidros', cadaDias: 30 }]);
  assert.deepEqual(lista.itens.map(item => item.cadaDias ?? null), [null, 30]);
  assert.throws(() => s().addLista({ titulo: 'X', esforco: 2, itens: [{ titulo: 'Y', cadaDias: 1 }] }), /2 a 365/);
  assert.throws(() => s().addLista({ titulo: 'X', esforco: 2, itens: [{ titulo: 'Y', cadaDias: Number.NaN }] }), /2 a 365/);
  s().updateLista(lista.id, { titulo: 'Banheiro', esforco: 3, subarea: lista.subarea, itens: [{ id: lista.itens[0].id, titulo: 'Box', cadaDias: 14 }, { id: lista.itens[1].id, titulo: 'Vidros' }] });
  const editada = s().moradaItens.find(item => item.id === lista.id);
  assert.equal(editada.itens[0].id, lista.itens[0].id, 'o item mantém o id');
  assert.equal(editada.itens[0].cadaDias, 14);
  assert.equal('cadaDias' in editada.itens[1], false, 'tirar o ritmo tira a chave');
});

test('faxina rápida: vira uma faxina em cada lista, com os minutos repartidos, e paga como as listas pagam', () => {
  const { s, nova } = casa();
  const a = nova('Cozinha', ['A1', 'A2', 'A3']), b = nova('Quarto', ['B1', 'B2', 'B3']);
  const marcados = [...a.itens.slice(0, 2).map(item => ({ listaId: a.id, itemId: item.id })), { listaId: b.id, itemId: b.itens[0].id }];
  const antes = s().user.totalScore;
  const feitas = s().registrarFaxinaRapida({ dia: DIA, minutos: 6, marcados });
  assert.equal(feitas.length, 2);
  assert.deepEqual(feitas.map(feita => [feita.paiId === a.id ? 'a' : 'b', feita.marcados.length, feita.minutos]), [['a', 2, 4], ['b', 1, 2]]);
  // O mesmo que duas faxinas normais: a conta B vale lista a lista.
  const esperado = lib.pontosDaFaxina(2, 4, 3).total + lib.pontosDaFaxina(1, 2, 3).total;
  assert.equal(Math.round((s().user.totalScore - antes) * 100) / 100, Math.round(esperado * 100) / 100);
  assert.equal(s().moradaRegistros.filter(registro => registro.kind === 'faxina').length, 2);
});

test('faxina rápida sem cronômetro paga só os itens; lista que já pagou no dia só soma os itens novos', () => {
  const { s, nova } = casa();
  const a = nova('Cozinha', ['A1', 'A2', 'A3']);
  s().registrarFaxina(a.id, { dia: DIA, minutos: 0, marcados: [a.itens[0].id] });
  const antes = s().user.totalScore;
  s().registrarFaxinaRapida({ dia: DIA, minutos: 0, marcados: [{ listaId: a.id, itemId: a.itens[0].id }, { listaId: a.id, itemId: a.itens[1].id }] });
  const dia = lib.diaDeLista(s().moradaRegistros, s().moradaItens.find(item => item.id === a.id), DIA);
  assert.equal(dia.marcados, 2, 'o item repetido paga uma vez só');
  assert.equal(Math.round((s().user.totalScore - antes) * 100) / 100, 1, 'só o item novo rende 1 ponto');
});

test('faxina rápida: valida o que chega e ignora o que não existe', () => {
  const { s, nova } = casa();
  const a = nova('Cozinha', ['A1']);
  assert.throws(() => s().registrarFaxinaRapida({ dia: DIA, minutos: 5, marcados: [] }), /Marque ao menos um item/);
  assert.throws(() => s().registrarFaxinaRapida({ dia: DIA, minutos: 5, marcados: [{ listaId: 'nao-existe', itemId: 'x' }, { listaId: a.id, itemId: 'fantasma' }] }), /Marque ao menos um item/);
  assert.throws(() => s().registrarFaxinaRapida({ dia: '2999-01-01', minutos: 5, marcados: [{ listaId: a.id, itemId: a.itens[0].id }] }), /já chegou/);
  assert.equal(s().moradaRegistros.length, 0, 'nada gravado quando falha');
});
