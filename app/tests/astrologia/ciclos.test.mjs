import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// ADR-013, fase 4: revolução solar e retornos de Júpiter e Saturno, conferidos contra as posições do próprio motor.
const out = await build({
  stdin: { contents: ['astros', 'zodiaco', 'mapa', 'ciclos', 'pontos'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { ASTROS, calcularMapa, diferenca, longitudeDe, proximaRevolucao, quironEm, retornosDe, revolucaoSolar } = mod.exports;

const DIA = 86_400_000;
const corpo = id => ASTROS.find(a => a.id === id).corpo;
const [caso] = REFERENCIA;
const mapa = calcularMapa(caso.nascimento, { hora: caso.hora, cidade: caso.cidade });
const natal = id => mapa.astros.find(a => a.id === id).longitude;

test('na revolução solar o Sol está no grau do nascimento, perto do aniversário', () => {
  for (const ano of [2027, 2028, 2040]) {
    const r = revolucaoSolar(mapa, caso.nascimento, ano);
    assert.ok(Math.abs(diferenca(longitudeDe(corpo('sol'), r.quando), natal('sol'))) < 0.001, `${ano}: Sol no mesmo grau`);
    assert.ok(Math.abs(r.quando.getTime() - Date.UTC(ano, 10, 15, 12)) < 2 * DIA, `${ano}: perto de 15/11`);
    assert.equal(r.idade, ano - 1987);
    assert.equal(r.aproximada, false);
  }
});

test('sem a hora, a revolução solar avisa que é aproximada', () => {
  const sem = calcularMapa(caso.nascimento, { semHora: true });
  assert.equal(revolucaoSolar(sem, caso.nascimento, 2027).aproximada, true);
});

test('a revolução que vale é a do aniversário até 30 dias depois, e depois a do ano seguinte', () => {
  assert.equal(proximaRevolucao(mapa, caso.nascimento, new Date('2027-01-15T12:00:00Z')).idade, 40);
  assert.equal(proximaRevolucao(mapa, caso.nascimento, new Date('2027-11-20T12:00:00Z')).idade, 40);
  assert.equal(proximaRevolucao(mapa, caso.nascimento, new Date('2027-12-20T12:00:00Z')).idade, 41);
});

test('os retornos de Saturno e Júpiter caem nas idades de sempre e o astro está no ponto do nascimento', () => {
  const lista = retornosDe(mapa, caso.nascimento, new Date('2027-01-15T12:00:00Z'));
  const saturno = lista.filter(r => r.astro === 'saturno');
  const jupiter = lista.filter(r => r.astro === 'jupiter');
  assert.deepEqual(saturno.map(r => r.numero), [1, 2, 3]);
  assert.ok(saturno[0].idade >= 28 && saturno[0].idade <= 31, `1º de Saturno aos ${saturno[0].idade}`);
  assert.ok(saturno[1].idade >= 57 && saturno[1].idade <= 60);
  assert.ok(jupiter.length >= 7 && jupiter[0].idade >= 11 && jupiter[0].idade <= 13);
  for (const r of lista) {
    assert.ok(r.passagens.length >= 1 && r.passagens.length <= 3);
    for (const p of r.passagens) assert.ok(Math.abs(diferenca((r.astro === 'quiron' ? quironEm(p) : longitudeDe(corpo(r.astro), p)), r.astro === 'quiron' ? mapa.pontos.find(x => x.id === 'quiron').longitude : natal(r.astro))) < 0.01, `${r.astro} ${r.numero}`);
  }
  assert.ok(lista.every((r, i) => i === 0 || r.passagens[0] >= lista[i - 1].passagens[0]), 'em ordem de data');
  assert.equal(saturno[0].situacao, 'passou', 'aos 39 anos o 1º retorno de Saturno já passou');
});
