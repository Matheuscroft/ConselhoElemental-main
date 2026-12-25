import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

// Horta do Jardim (ADR-029, 24/12/2026): as contas puras. As ações da loja são conferidas em horta-loja.test.mjs.
const H = loadComponent('src/lib/jardim/horta.ts'), T = loadComponent('src/lib/jardim/tipos.ts'), R = loadComponent('src/lib/jardim/rega.ts');

const planta = extra => ({ id: 'c', kind: 'planta', nome: 'Canteiro da cerca', tipo: 'horta', rega: { cadaDias: 1 }, cadastro: '2026-03-01', plantio: { id: 'p2', cultura: 'Alface', pes: 20, plantadoEm: '2026-03-01', colherEm: '2026-04-10' }, ...extra });
let n = 0;
const nota = (dia, marco, extra) => ({ id: `d${++n}`, kind: 'diario', paiId: 'c', dia, marco, plantioId: 'p2', criadoEm: `${dia}T10:00:00.${String(n).padStart(3, '0')}Z`, ...extra });
const colheu = (dia, cultura, quantidade, unidade, extra) => nota(dia, 'colheita', { colheu: { cultura, ...(quantidade ? { quantidade } : {}), ...(unidade ? { unidade } : {}) }, ...extra });

test('a fase é a última anotada neste plantio, e o plantio anterior não conta', () => {
  assert.equal(H.faseAtual(planta(), []).fase, 'plantado');
  assert.equal(H.faseAtual(planta(), [nota('2026-03-10', 'broto'), nota('2026-03-20', 'ponto')]).fase, 'ponto');
  assert.equal(H.faseAtual(planta(), [nota('2026-03-01', 'colheita', { plantioId: 'p1' }), nota('2026-03-01', 'folha')]).fase, 'plantado', 'colher o antigo e plantar no mesmo dia não confunde');
  assert.equal(H.faseAtual(planta({ plantio: undefined }), [nota('2026-03-10', 'broto')]).fase, 'plantado');
});

test('o andamento e a frase do plantio', () => {
  const { plantio } = planta();
  assert.deepEqual(H.andamentoDoPlantio(plantio, '2026-03-21'), { dias: 20, parte: 0.5, faltam: 20 });
  assert.equal(H.andamentoDoPlantio(plantio, '2026-05-01').parte, 1);
  assert.deepEqual(H.andamentoDoPlantio({ plantadoEm: '2026-03-01' }, '2026-03-01'), { dias: 0, parte: null, faltam: null });
  assert.equal(H.fraseDoPlantio(plantio, 'broto', '2026-03-21'), 'Plantado há 20 dias · colheita prevista em 20 dias');
  assert.equal(H.fraseDoPlantio(plantio, 'broto', '2026-04-10'), 'Plantado há 40 dias · colheita prevista para hoje');
  assert.match(H.fraseDoPlantio(plantio, 'ponto', '2026-04-15'), /a previsão era/);
  assert.equal(H.fraseDoPlantio(plantio, 'colheita', '2026-04-15'), 'Plantado há 45 dias', 'depois de colher, a previsão não importa');
  assert.equal(H.fraseDoPlantio({ plantadoEm: '2026-03-01' }, 'plantado', '2026-03-02'), 'Plantado ontem');
});

test('a colheita soma por cultura e por ano, sem misturar unidades', () => {
  const registros = [colheu('2026-03-30', 'Alface', 3, 'maços'), colheu('2026-04-02', 'alface ', 2, 'Maços'), colheu('2026-04-05', 'Alface', 1.5, 'kg'), colheu('2026-04-06', 'Alface'),
    colheu('2026-02-10', 'Tomate', 4, 'kg', { plantioId: 'p1' }), colheu('2025-12-30', 'Tomate', 9, 'kg', { plantioId: 'p0' }), nota('2026-04-01', 'colheita', { nota: 'sem anotar quanto' })];
  assert.deepEqual(H.rendimentoDoAno(registros, '2026'), [
    { cultura: 'Alface', vezes: 4, totais: [{ quantidade: 5, unidade: 'maços' }, { quantidade: 1.5, unidade: 'kg' }] },
    { cultura: 'Tomate', vezes: 1, totais: [{ quantidade: 4, unidade: 'kg' }] },
  ]);
  assert.deepEqual(H.anosComColheita(registros), ['2026', '2025']);
  assert.equal(H.totaisEmTexto(H.rendimentoDoAno(registros, '2026')[0].totais), '5 maços e 1,5 kg');
  assert.equal(H.rendeuNoPlantio(planta(), registros).vezes, 4);
  assert.equal(H.rendeuNoPlantio(planta(), []), null);
  assert.equal(H.totaisEmTexto([]), '');
});

test('o canteiro vazio descansa: não pede água nem cuidado', () => {
  const vazio = planta({ plantio: undefined, plantiosAntigos: [{ id: 'p1', cultura: 'Alface', plantadoEm: '2026-01-01', ate: '2026-03-01' }] }), novo = planta({ plantio: undefined });
  assert.equal(T.canteiroVazio(vazio), true);
  assert.equal(T.canteiroVazio(novo), false, 'horta sem plantio dito continua pedindo água, como antes');
  const adubar = { id: 'a', kind: 'cuidado', paiId: 'c', tipo: 'adubar', titulo: 'Adubar', nivel: 'leve', cadaDias: 30, cadastro: '2026-01-01' };
  assert.equal(R.regaDoDia([vazio, adubar], [], '2026-03-20').faltam.length, 0);
  assert.equal(R.cuidadosPerto([vazio, adubar], [], '2026-03-20').length, 0);
  assert.equal(R.proximoDoJardim([vazio, adubar], [], '2026-03-20'), null);
  assert.equal(R.regaDoDia([planta(), novo], [], '2026-03-20').faltam.length, 2);
});

test('o desenho: forma e cor pela cultura, e o número de pés dentro do que cabe', () => {
  assert.deepEqual(H.aparenciaDaCultura('Alface crespa'), { forma: 'folha', cor: 'verde' });
  assert.deepEqual(H.aparenciaDaCultura('Tomate-cereja'), { forma: 'fruto', cor: 'vermelho' });
  assert.deepEqual(H.aparenciaDaCultura(undefined), { forma: 'fruto', cor: 'amarelo' });
  assert.deepEqual([undefined, 1, 12, 400].map(H.pesNoDesenho), [8, 3, 12, 18]);
});
