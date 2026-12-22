import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// A casa viva: que cômodo é cada lista e quanta luz ele tem. Só desenho: nada aqui paga ou grava.
const out = await build({ stdin: { contents: `export * from './src/lib/morada/casa'; export * from './src/lib/morada/tipos'; export { pausarOuVoltar, segundosDaAtiva } from './src/components/morada/faxina-ativa';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const HOJE = '2026-03-10';
const lista = (itens, extra = {}) => ({ id: 'l', kind: 'lista', titulo: 'Faxina', subarea: 'sub-casa-limpeza', esforco: 2, cadastro: '2026-01-01', itens, ...extra });
const faxina = (dia, marcados) => ({ id: dia, kind: 'faxina', paiId: 'l', dia, minutos: 0, marcados, total: 2 });
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('a luz do item é cheia no dia, cai até a hora de fazer de novo e apaga depois de dois ritmos', () => {
  assert.equal(lib.luzDoItem(null, 7), 0);
  assert.equal(lib.luzDoItem(0, 7), 1);
  perto(lib.luzDoItem(7, 7), 0.4);
  assert.equal(lib.luzDoItem(14, 7), 0);
  assert.equal(lib.luzDoItem(400, 7), 0);
  for (let dia = 1; dia <= 14; dia += 1) assert.ok(lib.luzDoItem(dia, 7) < lib.luzDoItem(dia - 1, 7));
});

test('a luz do cômodo é a média dos itens, e o que está marcado agora já acende', () => {
  const casa = lista([{ id: 'a', titulo: 'Box' }, { id: 'v', titulo: 'Vidros', cadaDias: 30 }]);
  assert.equal(lib.luzDoComodo(casa, [], HOJE), 0);
  assert.equal(lib.luzDoComodo(casa, [faxina(HOJE, ['a'])], HOJE), 0.5);
  assert.equal(lib.luzDoComodo(casa, [], HOJE, ['a', 'v']), 1);
  // Há 7 dias: o item comum chegou na hora (0,4) e o vidro, de 30 dias, ainda está quase cheio (0,86).
  perto(lib.luzDoComodo(casa, [faxina('2026-03-03', ['a', 'v'])], HOJE), (0.4 + 0.86) / 2);
  assert.equal(lib.luzDoComodo(lista([]), [], HOJE), 0);
});

test('itens em dia: feito e dentro do ritmo; nunca feito não conta', () => {
  const casa = lista([{ id: 'a', titulo: 'Box' }, { id: 'v', titulo: 'Vidros', cadaDias: 30 }]);
  assert.equal(lib.itensEmDia(casa, [], HOJE), 0);
  assert.equal(lib.itensEmDia(casa, [faxina('2026-03-01', ['a', 'v'])], HOJE), 1);
});

test('o cômodo sai do texto da pessoa, com ou sem acento, e o campo Cômodo vale mais que o nome', () => {
  const tipo = (titulo, comodo) => lib.tipoDoComodo({ titulo, comodo });
  assert.equal(tipo('Faxina do banheiro'), 'banheiro');
  assert.equal(tipo('Sábado', 'Área de Serviço'), 'servico');
  assert.equal(tipo('Faxina da sala', 'Cozinha'), 'cozinha');
  assert.equal(tipo('Dia pesado', 'ESCRITÓRIO'), 'escritorio');
  assert.equal(tipo('Suíte da Ana'), 'quarto');
  assert.equal(tipo('Corredor'), 'outro');
  for (const modelo of lib.MODELOS_DE_LISTA) assert.notEqual(tipo(modelo.titulo, modelo.comodo), 'outro', modelo.id);
});

test('todo cômodo sugere itens sem repetir, com ritmo aceito pela loja', () => {
  for (const comodo of lib.COMODOS) {
    const todos = [...comodo.itens, ...comodo.extras];
    assert.ok(comodo.itens.length >= 3, comodo.id);
    assert.equal(new Set(todos.map(item => item.titulo)).size, todos.length, comodo.id);
    for (const item of todos) assert.ok(item.cadaDias === undefined || (item.cadaDias >= 2 && item.cadaDias <= 365));
  }
});

test('pausar para o relógio, e voltar não conta o tempo parado', () => {
  const inicio = 1_000_000, nova = { listaId: 'l', inicio, marcados: ['a'] };
  const parada = lib.pausarOuVoltar(nova, inicio + 60_000);
  assert.equal(lib.segundosDaAtiva(parada, inicio + 600_000), 60);
  const devolta = lib.pausarOuVoltar(parada, inicio + 600_000);
  assert.equal('pausadaEm' in devolta, false);
  assert.deepEqual(devolta.marcados, ['a']);
  assert.equal(lib.segundosDaAtiva(devolta, inicio + 630_000), 90);
  const semRelogio = { listaId: 'l', inicio: null, marcados: [] };
  assert.equal(lib.pausarOuVoltar(semRelogio, 5), semRelogio);
  assert.equal(lib.segundosDaAtiva(semRelogio, 5), 0);
});

test('a referência da vela é a última faxina cronometrada, sem as curtas demais', () => {
  const com = (dia, minutos, paiId = 'l') => ({ id: dia + minutos, kind: 'faxina', paiId, dia, minutos, marcados: [], total: 3 });
  assert.equal(lib.minutosDaUltima('l', []), undefined);
  assert.equal(lib.minutosDaUltima('l', [com('2026-03-01', 25), com('2026-03-08', 0), com('2026-03-09', 1), com('2026-03-05', 40), com('2026-03-09', 90, 'outra')]), 40);
});
