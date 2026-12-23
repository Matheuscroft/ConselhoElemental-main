import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O balão da Arcádia: a altura só sobe, nunca chega ao fim, e cada faixa tem nome.
const out = await build({ entryPoints: ['src/lib/arcadia/voo.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { alturaDoVoo, faixaDoVoo, FAIXAS } = mod.exports;

test('a altura começa no chão, sobe sempre e não chega ao fim', () => {
  assert.equal(alturaDoVoo(0), 0);
  assert.equal(alturaDoVoo(-5), 0);
  const horas = [60, 600, 1800, 3600, 7200, 4 * 3600].map(alturaDoVoo);
  horas.reduce((antes, agora) => { assert.ok(agora > antes); return agora; });
  assert.ok(alturaDoVoo(24 * 3600) <= 1);
});

test('as faixas vêm em ordem, e cada uma vale a partir do seu minuto', () => {
  assert.equal(faixaDoVoo(0).nome, 'Saindo da ilha');
  assert.equal(faixaDoVoo(299).nome, 'Saindo da ilha');
  for (const faixa of FAIXAS) assert.equal(faixaDoVoo(faixa.de * 60), faixa);
  assert.equal(faixaDoVoo(20 * 3600).nome, 'Entre as estrelas');
  assert.deepEqual(FAIXAS.map(faixa => faixa.de), [...FAIXAS].map(faixa => faixa.de).sort((a, b) => a - b));
});
