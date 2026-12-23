import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// A ilha da Arcádia: cada subárea do Lazer tem um canto, um retrato e um selo, e o giro sempre vai pelo caminho mais curto.
const out = await build({ stdin: { contents: `export * from './src/lib/arcadia/lugares'; export { SUBAREAS_DO_LAZER } from './src/lib/arcadia/tipos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const lib = mod.exports, VOLTA = Math.PI * 2;

test('toda subárea do Lazer tem um canto só, com imagens que existem', () => {
  assert.deepEqual(lib.LUGARES.map(lugar => lugar.subarea).sort(), lib.SUBAREAS_DO_LAZER.map(item => item.id).sort());
  for (const { id, subarea } of lib.LUGARES) {
    assert.equal(lib.lugarDaSubarea(subarea).id, id);
    for (const caminho of [lib.retratoDoLugar(id), lib.seloDoLugar(id)]) assert.ok(existsSync(`public${caminho}`), caminho);
  }
  assert.ok(existsSync('public/painel/arcadia.webp'));
});

test('uma subárea desconhecida cai no ócio, sem quebrar a tela', () => assert.equal(lib.lugarDaSubarea('sub-que-nao-existe').id, 'ocio'));

test('girar até um canto o deixa de frente, sem dar mais de meia-volta', () => {
  for (const { id } of lib.LUGARES) for (const agora of [0, 1.3, -2.9, 11, -40]) {
    const alvo = lib.giroAte(id, agora);
    assert.equal(lib.lugarNaFrente(alvo).id, id);
    assert.ok(Math.abs(alvo - agora) <= VOLTA / 2 + 1e-9, `${id} de ${agora}`);
  }
});

test('soltar entre dois cantos escolhe o mais próximo', () => {
  assert.equal(lib.lugarNaFrente(0).id, lib.LUGARES[0].id);
  assert.equal(lib.lugarNaFrente(-lib.PASSO * .8).id, lib.LUGARES[1].id);
  assert.equal(lib.lugarNaFrente(lib.PASSO * .8).id, lib.LUGARES[5].id);
});

test('o céu segue a hora: dia ao meio-dia, noite à meia-noite, crepúsculo no fim da tarde', () => {
  assert.deepEqual(lib.ceuDaHora(12), { dia: 1, crepusculo: 0 });
  assert.deepEqual(lib.ceuDaHora(0), { dia: 0, crepusculo: 0 });
  assert.ok(lib.ceuDaHora(17.9).crepusculo > .9);
  for (let hora = 0; hora < 24; hora += .25) for (const valor of Object.values(lib.ceuDaHora(hora))) assert.ok(valor >= 0 && valor <= 1);
});
