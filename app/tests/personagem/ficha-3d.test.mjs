import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { build } from 'esbuild';

const pacote = await build({ stdin: { contents: `export * from './src/lib/personagem3d/opcoes'; export { lerPersonagem, personagemDe } from './src/lib/personagem/personagem';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false, tsconfig: 'tsconfig.app.json' });
const O = await import(`data:text/javascript;base64,${Buffer.from(pacote.outputFiles[0].text).toString('base64')}`);
const COR = /^#[0-9a-f]{6}$/;

test('a cor vai e volta entre código, barras e roda sem mudar', () => {
  for (const hex of [...O.TONS_DE_PELE, ...O.TONS_DE_CABELO, ...O.TONS_DE_OLHO, '#000000', '#ffffff', '#ff0000', '#306baf', '#808080']) {
    assert.equal(O.hexDe(O.rgbDe(hex)), hex);
    assert.equal(O.hexDeHsv(...O.hsvDe(hex)), hex);
  }
  assert.equal(O.lerHex('#7A3B1E'), '#7a3b1e');
  for (const ruim of ['', '#12', 'azul', '#gggggg', '#1234567']) assert.equal(O.lerHex(ruim), null, ruim);
});

test('a régua de pele acha o próprio tom', () => {
  for (const tom of O.TONS_DE_PELE) assert.equal(O.tomEm(O.TONS_DE_PELE, O.posicaoDoTom(O.TONS_DE_PELE, tom)), tom);
  for (const x of [0, 0.13, 0.5, 0.77, 1]) assert.match(O.tomEm(O.TONS_DE_PELE, x), COR);
});

test('homem e mulher só veem as peças feitas para eles, e sempre há o que escolher', () => {
  const ids = (l) => l.map((p) => p.id);
  assert.ok(!ids(O.pecasDe(O.BARBAS_DA_TELA, 'feminino')).includes('curta'));
  for (const p of O.PESSOAS) for (const [lista, id] of [[O.ROSTOS, p.rosto], [O.CORTES_DA_TELA, p.corte], [O.BARBAS_DA_TELA, p.barba], [O.TRAJES, p.traje]]) {
    const minhas = O.pecasDe(lista, p.forma);
    assert.ok(ids(minhas).includes(id), `${p.forma} parte de ${id}`);
    assert.ok(minhas.every((x) => !x.para || x.para === p.forma));
  }
  assert.deepEqual([O.DO_MAGO.masculino.pessoa, O.DO_MAGO.feminino.pessoa], ['Homem', 'Mulher']);
});

test('a altura fica entre 1,20 m e 2,20 m, em centímetros inteiros', () => {
  assert.deepEqual([3, 119.6, 165.4, 220.4, 999].map(O.alturaValida), [120, 120, 165, 220, 220]);
});

test('sortear só devolve o que a tela oferece', () => {
  const ids = (l) => l.map((p) => p.id);
  for (let i = 0; i < 200; i++) {
    const forma = i % 2 ? 'feminino' : 'masculino', f = O.sorteia(forma);
    assert.equal(f.forma, forma);
    if (forma === 'feminino') assert.equal(f.barba, 'nenhuma');
    assert.ok(ids(O.ROSTOS).includes(f.rosto) && ids(O.MARCAS).includes(f.marca) && ids(O.CORTES_DA_TELA).includes(f.corte) && ids(O.BARBAS_DA_TELA).includes(f.barba));
    assert.ok(ids(O.SOBRANCELHAS_DA_TELA).includes(f.sobrancelha) && ids(O.OCULOS_DA_TELA).includes(f.oculos) && ids(O.TRAJES).includes(f.traje));
    for (const [lista, id] of [[O.ROSTOS, f.rosto], [O.BARBAS_DA_TELA, f.barba], [O.TRAJES, f.traje]]) assert.ok(ids(O.pecasDe(lista, forma)).includes(id), `${forma} com ${id}`);
    for (const c of [f.pele, f.cabelo, f.olho]) assert.match(c, COR);
    assert.equal(O.alturaValida(f.altura), f.altura);
  }
});

test('concluir guarda o mesmo formato de sempre no perfil, sem campo novo', () => {
  for (const pessoa of O.PESSOAS) {
    const p = O.personagemDe(O.escolhasDa(pessoa, false), new Date('2026-12-28T12:00:00.000Z'), 'x');
    assert.deepEqual(Object.keys(p).sort(), ['barba', 'chapeu', 'elemento', 'forma', 'id', 'updatedAt', 'versao']);
    assert.deepEqual(O.lerPersonagem(p), p);
    assert.equal(p.chapeu, false);
    assert.equal(p.forma, pessoa.forma);
    for (const { id } of O.TRAJES) assert.equal(O.escolhasDa({ ...pessoa, traje: id }, true).forma, pessoa.forma);
    assert.equal(O.fichaInicial(p).elemento, pessoa.elemento);
  }
});

test('toda peça da tela tem miniatura, e todo rosto e traje tem os dados do 3D', () => {
  const peca = (n) => assert.ok(existsSync(`public/personagem/v1/peca/${n}.webp`), n);
  const dado = (n) => assert.equal(readFileSync(`public/personagem/v1/${n}.bin`).subarray(0, 4).toString('latin1'), 'DMP1', n);
  dado('comum');
  for (const { id: r } of O.ROSTOS) {
    peca(`rosto-${r}`);
    dado(`rosto-${r}`);
    for (const [grupo, lista] of [['corte', O.CORTES_DA_TELA], ['barba', O.BARBAS_DA_TELA], ['sobrancelha', O.SOBRANCELHAS_DA_TELA], ['oculos', O.OCULOS_DA_TELA], ['marca', O.MARCAS]]) for (const { id } of lista) if (grupo === 'corte' || !id.startsWith('nenhum')) peca(`${grupo}-${id}-${r}`);
    for (const { id } of O.TRAJES) dado(`traje-${id}-${r}`);
  }
  for (const p of O.PESSOAS) peca(`inteiro-${p.forma}`);
});

test('todo elemento dá a mesma lista de cores ao traje, para a troca no corpo não deixar nada da cor antiga', () => {
  for (const { id } of O.TRAJES) {
    const partes = Object.keys(O.TECIDOS[id].fogo).sort();
    for (const e of Object.keys(O.LUZ_DA_LINHAGEM)) {
      assert.deepEqual(Object.keys(O.TECIDOS[id][e]).sort(), partes, `${id} ${e}`);
      for (const c of Object.values(O.TECIDOS[id][e])) assert.match(c, COR);
    }
  }
});

test('mudar cor, sardas, altura ou elemento não remonta a pessoa', () => {
  const [f] = O.PESSOAS;
  assert.equal(O.chaveDaMontagem({ ...f, pele: '#452a1f', cabelo: '#306baf', olho: '#5b86a0', corDaBarba: '#ffffff', marca: 'sardas', altura: 201, elemento: 'terra' }), O.chaveDaMontagem(f));
  assert.notEqual(O.chaveDaMontagem({ ...f, barba: f.barba === 'curta' ? 'nenhuma' : 'curta' }), O.chaveDaMontagem(f));
});
