import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 2: as tiragens da Lua e do ano, e a sugestão da tiragem pela fase de hoje.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/tiragens'; export * from './src/lib/oraculo/lua'; export { desenhoDaMesa } from './src/components/oraculo/mesa-geometria';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { desenhoDaMesa, tiragemDaFase, tiragemDaLuaEm, tiragemPorId } = mod.exports;

test('as perguntas novas seguem o tom: sem previsão nem promessa', () => {
  const proibido = /\bvocê vai\b|vai acontecer|com certeza|\bsorte\b|\bazar\b|destino|doença|saúde|gravidez|dinheiro|riqueza|trai[çr]|mort[eo]/i;
  for (const id of ['lua-nova', 'lua-cheia', 'ano']) for (const versao of tiragemPorId(id).versoes) for (const posicao of versao.posicoes) {
    assert.doesNotMatch(`${posicao.nome} ${posicao.pergunta}`, proibido, `${id}/${posicao.id}`);
    assert.match(posicao.pergunta, /\?$/);
  }
});

test('o ano tem o tema no centro e as casas seguem a roda do mapa: 1 à esquerda, 4 embaixo, 7 à direita, 10 no alto', () => {
  const casas = desenhoDaMesa('ano', tiragemPorId('ano').versoes[0].posicoes).lugares;
  assert.deepEqual(casas.tema, { x: 1.5, y: 1.5 });
  assert.equal(casas['casa-1'].x, 0);
  assert.equal(casas['casa-4'].y, 3);
  assert.equal(casas['casa-7'].x, 3);
  assert.equal(casas['casa-10'].y, 0);
  const meses = desenhoDaMesa('ano', tiragemPorId('ano').versoes[1].posicoes).lugares;
  assert.deepEqual([meses.jan, meses.abr, meses.jul, meses.out], [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 0, y: 3 }], 'os meses andam como o relógio');
  assert.equal(tiragemPorId('ano').versoes[1].posicoes[3].pergunta, 'Em março, em que posso pôr a minha atenção?');
});

test('a fase sugere a tiragem só perto da lua nova ou da cheia', () => {
  assert.equal(tiragemDaFase(0), 'lua-nova');
  assert.equal(tiragemDaFase(350), 'lua-nova');
  assert.equal(tiragemDaFase(-10), 'lua-nova');
  assert.equal(tiragemDaFase(180), 'lua-cheia');
  assert.equal(tiragemDaFase(200), 'lua-cheia');
  assert.equal(tiragemDaFase(90), null);
  assert.equal(tiragemDaFase(270), null);
});

test('nas datas de fases conhecidas, a efeméride acerta a sugestão', () => {
  // Lua cheia de 24/12/2026 e lua nova de 9/12/2026 (horário de Brasília).
  assert.equal(tiragemDaLuaEm(new Date('2026-12-24T12:00:00-03:00')), 'lua-cheia');
  assert.equal(tiragemDaLuaEm(new Date('2026-12-09T12:00:00-03:00')), 'lua-nova');
  assert.equal(tiragemDaLuaEm(new Date('2026-12-17T12:00:00-03:00')), null, 'quarto crescente');
});
