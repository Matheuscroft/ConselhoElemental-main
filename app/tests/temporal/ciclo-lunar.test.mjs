import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: `export * from './src/lib/temporal/ciclo-lunar'; export { vistaDaLua } from './src/lib/temporal/lua-no-tempo'; export { quadroDaFase } from './src/components/temporal/celestial/fases-da-lua'; export { lunarSnapshot } from './src/components/temporal/celestial/lunar-presentation';`, resolveDir: raiz },
  bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@': `${raiz}src` }, logLevel: 'silent',
});
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const CHEIA = Date.parse('2026-12-24T01:28:00Z');

test('a Lua Cheia de dezembro de 2026 cai no instante certo, e perto da Terra', () => {
  assert.ok(Math.abs(m.proximaFase(CHEIA - 3 * m.DIA_MS, 2) - CHEIA) < 120_000);
  assert.ok(Math.abs(m.instanteDaVolta(CHEIA + 5 * m.DIA_MS, 180) - CHEIA) < 120_000);
  assert.equal(m.ehSuperlua(CHEIA + m.DIA_MS), true);
  assert.equal(m.ehSuperlua(Date.parse('2026-06-30T00:00:00Z')), false);
});

test('o dia do ciclo começa no instante da Lua Nova e vai de 1 a 30', () => {
  const nova = m.proximaFase(CHEIA, 0);
  assert.equal(m.diaDoCiclo(m.voltaEm(nova)), 1);
  assert.deepEqual([0, 90, 180, 270, 358, 359.9].map(m.diaDoCiclo), [1, 8, 15, 23, 30, 1]);
  for (let hora = -12; hora <= 30 * 24; hora += 6) { const dia = m.diaDoCiclo(m.voltaEm(nova + hora * 36e5)); assert.ok(dia >= 1 && dia <= 30, String(hora)); }
});

test('ir até um ângulo e voltar dá o mesmo instante, em qualquer ponto do ciclo', () => {
  for (let dia = 0; dia < 60; dia += 1.7) {
    const quando = CHEIA + dia * m.DIA_MS;
    assert.ok(Math.abs(m.instanteDaVolta(quando + 2 * m.DIA_MS, m.voltaEm(quando)) - quando) < 60_000, String(dia));
  }
});

test('as noites do mês trazem as quatro fases no dia local e a face acesa cresce até a Cheia', () => {
  const noites = m.noitesDoMes(2027, 0);
  assert.equal(noites.length, 31);
  assert.deepEqual(noites.filter(n => n.quarto !== null).map(n => n.quarto), [0, 1, 2, 3]);
  const nova = noites.findIndex(n => n.quarto === 0), cheia = noites.findIndex(n => n.quarto === 2);
  for (let i = nova + 1; i <= cheia; i += 1) assert.ok(noites[i].acesa > noites[i - 1].acesa);
  assert.equal(new Set(noites.map(n => n.chave)).size, 31);
  assert.equal(m.noitesDoMes(2028, 1).length, 29);
});

test('quanto falta é dito sem arredondar para cima', () => {
  const de = new Date(2026, 11, 23, 21, 41).getTime(), mais = (h, min = 0) => de + h * 3_600_000 + min * 60_000;
  assert.equal(m.quantoFalta(de, de), 'agora');
  assert.equal(m.quantoFalta(de, mais(0, 47)), 'em 47 minutos');
  assert.equal(m.quantoFalta(de, mais(1, 5)), 'em 1 hora');
  assert.equal(m.quantoFalta(de, mais(4, 50)), 'em 4 horas');
  assert.equal(m.quantoFalta(de, mais(20)), 'amanhã');
  assert.equal(m.quantoFalta(de, mais(24 * 7)), 'em 7 dias');
});

test('a vista da Lua acende o lado certo e concorda com a efeméride da tela', () => {
  for (let dia = 0; dia < 30; dia += 1) {
    const data = new Date(CHEIA + dia * m.DIA_MS), vista = m.vistaDaLua(data), retrato = m.lunarSnapshot(data);
    assert.ok(Math.abs(vista.acesa - retrato.illuminated) < .004, `dia ${dia}`);
    assert.ok(Math.abs(m.ladoCurto(vista.volta * 180 / Math.PI - retrato.longitude)) < 6, `dia ${dia}`);
    if (retrato.illuminated > .05 && retrato.illuminated < .95) assert.equal(vista.sol[0] > 0, retrato.waxing);
    assert.ok(vista.tamanho > .93 && vista.tamanho < 1.09);
  }
});

test('os quartos caem num quadro exato da folha de fases', () => {
  assert.deepEqual(m.quadroDaFase(0), { coluna: 0, linha: 0 });
  assert.deepEqual(m.quadroDaFase(90), { coluna: 0, linha: 1 });
  assert.deepEqual(m.quadroDaFase(180), { coluna: 0, linha: 2 });
  assert.deepEqual(m.quadroDaFase(270), { coluna: 0, linha: 3 });
  assert.deepEqual(m.quadroDaFase(359), { coluna: 0, linha: 0 });
  assert.deepEqual(m.quadroDaFase(-90), { coluna: 0, linha: 3 });
});
