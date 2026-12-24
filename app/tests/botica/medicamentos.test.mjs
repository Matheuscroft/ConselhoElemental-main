import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { compor, lerCsv, montar, nomeProprio, substancia } from '../../scripts/importar-medicamentos.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const lib = loadComponent('src/lib/botica/medicamentos.ts');
const arquivo = JSON.parse(readFileSync('public/dados/medicamentos.json', 'utf8'));
const lista = lib.lerLista(arquivo);
const nomes = texto => compor(texto).map(c => c.nome);
const de = (digitado, limite) => lib.buscarMedicamentos(lista, digitado, limite);

test('a mesma substância escrita de vários jeitos entra uma vez só', () => {
  assert.deepEqual(nomes('dipirona monoidratada, dipirona, cafeína'), ['dipirona monoidratada', 'cafeína']);
  assert.deepEqual(nomes('cafeína anidra, mucato de isometepteno, cloridrato de isometepteno'), ['cafeína anidra', 'isometepteno'], 'com dois sais fica o nome que vale para os dois');
  assert.deepEqual(nomes('amoxicilina, ácido clavulânico, clavulanato de potássio'), ['amoxicilina', 'ácido clavulânico']);
  assert.deepEqual(nomes('cloreto de sódio, cloreto de potássio, bicarbonato de sódio'), ['cloreto de sódio', 'cloreto de potássio', 'bicarbonato de sódio'], 'sais simples são substâncias diferentes');
  assert.deepEqual(nomes('carbonato de cálcio, carbonato de magnésio'), ['carbonato de cálcio', 'carbonato de magnésio']);
  assert.equal(substancia('cloridrato de metformina'), 'metformina');
  assert.equal(substancia('losartana potássica'), 'losartana');
});

test('o importador fica só com o que está ativo e tem composição', () => {
  const linha = (produto, categoria, registro, situacao, principio) => `"MEDICAMENTO";"${produto}";"01/01/2020";"${categoria}";${registro};"012030";"1";"CLASSE";"EMPRESA";"${situacao}";"${principio}"`;
  const saida = montar(lerCsv(['CABECALHO', linha('MARCA XR', 'Novo', 1, 'Ativo', 'cloridrato de metformina'), linha('MARCA XR', 'Novo', 1, 'Ativo', 'cloridrato de metformina'),
    linha('ANTIGA', 'Novo', 2, 'Inativo', 'x'), linha('CHA', 'BAIXO RISCO', 3, 'Ativo', ''), linha('GOTAS', 'DINAMIZADO', 4, 'Ativo', 'y'),
    linha('CLORIDRATO DE METFORMINA', 'Similar', 5, 'Ativo', 'cloridrato de metformina')].join('\r\n')));
  assert.deepEqual(saida, { substancias: ['cloridrato de metformina'], itens: [['', 0], ['Marca XR', 0]] });
  assert.equal(nomeProprio('PURAN T4'), 'Puran T4');
  assert.equal(nomeProprio('DORFLEX DOR DE CABEÇA'), 'Dorflex Dor de Cabeça');
});

test('o arquivo do app é pequeno, tem data e só aponta para substâncias que existem', () => {
  assert.ok(statSync('public/dados/medicamentos.json').size < 250_000);
  assert.match(arquivo.atualizado, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(arquivo.itens.length > 5000);
  assert.ok(arquivo.itens.every(([, ...i]) => i.length >= 1 && i.length <= 6 && i.every(n => typeof arquivo.substancias[n] === 'string')));
  assert.ok(lista.itens.filter(item => item.compostos.length === 1).every(item => item.nome.length <= 60), 'o nome cabe no cadastro');
});

test('digitar o começo acha o remédio, sem acento nem ordem', () => {
  assert.deepEqual(de('dorflex')[0], { nome: 'Dorflex', compostos: ['citrato de orfenadrina', 'dipirona monoidratada', 'cafeína anidra'] });
  assert.equal(de('PURAN')[0].nome, 'Puran T4');
  assert.equal(de('composto busco')[0].nome, 'Buscopan Composto');
  assert.ok(de('metformina').some(item => item.nome === 'Cloridrato de metformina'));
  assert.deepEqual(de('acido acetilsalicilico')[0].compostos, ['ácido acetilsalicílico']);
  assert.deepEqual([de('do'), de('  '), de('zzzzz')], [[], [], []]);
  assert.equal(de('dip', 3).length, 3);
  assert.deepEqual(de('aspirina')[0].compostos, ['ácido acetilsalicílico']);
  assert.deepEqual(de('aerolin')[0].compostos, ['sulfato de salbutamol']);
});

test('escolher preenche os compostos e guarda a concentração do que continua', () => {
  const escolhido = { nome: 'Dorflex', compostos: ['citrato de orfenadrina', 'dipirona monoidratada'] };
  assert.deepEqual(lib.compostosEscolhidos(escolhido, [{ nome: 'Dipirona Monoidratada', concentracao: '300 mg' }, { nome: 'outra', concentracao: '1 mg' }]),
    [{ nome: 'citrato de orfenadrina', concentracao: '' }, { nome: 'dipirona monoidratada', concentracao: '300 mg' }]);
});
