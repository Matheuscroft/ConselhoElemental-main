import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// O altar para ver (ADR-031, seção 4): o que vai à mesa, onde fica e o que se acende. Não paga nada.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/mesa'; export { TIPOS_DE_OBJETO } from './src/lib/altar/consagrados';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { ELEMENTOS_DA_MESA, PEDRAS_COM_DESENHO, CABEM_NA_MESA, desenhoNaMesa, lugarValido, osDaMesa, acesosNoDia, TIPOS_DE_OBJETO } = mod.exports;
const objeto = (id, extra = {}) => ({ id, kind: 'consagrado', nome: id, tipo: 'anel', dia: '2026-12-24', cadastro: '2026-12-24', ...extra });

test('toda peça tem desenho, e a tatuagem não vai à mesa', () => {
  for (const { peca } of [...ELEMENTOS_DA_MESA, { peca: 'mesa' }]) assert.ok(existsSync(`public/altar/${peca}.webp`), peca);
  for (const { id } of TIPOS_DE_OBJETO) { const desenho = desenhoNaMesa({ tipo: id, nome: 'x' }); if (id === 'tatuagem') assert.equal(desenho, null); else assert.ok(existsSync(`public${desenho}`), id); }
  assert.deepEqual([...PEDRAS_COM_DESENHO].sort(), readdirSync('public/compendio/pedras').map(nome => nome.replace('.webp', '')).sort());
});

test('o cristal aparece como a pedra do nome; sem nome conhecido, como cristal de rocha', () => {
  const pedra = nome => desenhoNaMesa({ tipo: 'cristal', nome }).split('/').at(-1);
  assert.equal(pedra('Minha ametista'), 'ametista.webp'); assert.equal(pedra('Lápis-lazúli do vô'), 'lapis-lazuli.webp'); assert.equal(pedra('Quartzo rosa'), 'quartzo-rosa.webp');
  // "Opalina" não é opala.
  assert.equal(pedra('Opalina azul'), 'cristal-de-rocha.webp');
});

test('mover um objeto não mexe nos outros; guardado sai; a mesa tem limite', () => {
  const tres = [objeto('a'), objeto('b'), objeto('c')], antes = osDaMesa(tres), depois = osDaMesa([objeto('a', { lugar: { x: 5, y: 5 } }), ...tres.slice(1)]);
  assert.deepEqual(depois[0].lugar, { x: 5, y: 5 }); assert.deepEqual(depois.slice(1).map(item => item.lugar), antes.slice(1).map(item => item.lugar));
  assert.deepEqual(osDaMesa([objeto('a', { guardado: true }), objeto('t', { tipo: 'tatuagem' }), objeto('b')]).map(item => item.objeto.id), ['b']);
  const muitos = osDaMesa(Array.from({ length: 14 }, (_, i) => objeto(`o${i}`))); assert.equal(muitos.length, CABEM_NA_MESA); assert.equal(new Set(muitos.map(item => JSON.stringify(item.lugar))).size, CABEM_NA_MESA);
});

test('o lugar fica dentro da mesa', () => {
  assert.deepEqual(lugarValido({ x: -4, y: 130.4 }), { x: 0, y: 100 }); assert.throws(() => lugarValido({ x: NaN, y: 1 }));
});

test('acende só o elemento praticado no dia, e o que saiu do diário não acende', () => {
  const feito = (dia, elementos, extra = {}) => ({ id: dia + elementos, kind: 'feito', dia, nome: 'x', elementos, ...extra });
  const registros = [feito('2026-12-24', ['agua', 'fogo']), feito('2026-12-23', ['terra']), feito('2026-12-24', ['ar'], { apagado: true })];
  assert.deepEqual([...acesosNoDia(registros, '2026-12-24')], ['agua', 'fogo']); assert.equal(acesosNoDia(registros, '2026-12-25').size, 0);
});
