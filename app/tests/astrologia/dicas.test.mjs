import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// ADR-013, fase 4: as dicas do dia saem do céu e dos trânsitos, sem prometer nada e sem tocar pontos.
const out = await build({
  stdin: { contents: ['ceu', 'mapa', 'transitos', 'dicas'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { calcularMapa, ceuEm, dicasDoCeu, dicasDoMapa, tomDoAspecto, transitosDe } = mod.exports;

const PROIBIDAS = /vai (acontecer|ter|receber|perder|ganhar)|certamente|com certeza|dinheiro|invest|saúde|doença|destino|morte/i;

test('o tom de cada aspecto: atrito pede cuidado, facilidade é fluxo, conjunção pede atenção', () => {
  assert.equal(tomDoAspecto('quadratura'), 'cuidado');
  assert.equal(tomDoAspecto('oposicao'), 'cuidado');
  assert.equal(tomDoAspecto('trigono'), 'fluxo');
  assert.equal(tomDoAspecto('sextil'), 'fluxo');
  assert.equal(tomDoAspecto('conjuncao'), 'atencao');
});

test('em qualquer dia do ano a Lua do dia vem primeiro e todas as dicas têm título, origem e texto', () => {
  for (let dia = 0; dia < 366; dia += 3) {
    const dicas = dicasDoCeu(ceuEm(new Date(Date.UTC(2027, 0, 1 + dia, 12))));
    assert.equal(dicas[0].chave, 'lua-do-dia');
    assert.ok(dicas.length <= 9);
    assert.equal(new Set(dicas.map(d => d.chave)).size, dicas.length, 'sem dica repetida');
    for (const d of dicas) {
      assert.ok(d.titulo && d.origem && d.texto.length > 40, d.chave);
      assert.ok(['cuidado', 'atencao', 'fluxo'].includes(d.tom));
      assert.doesNotMatch(`${d.titulo} ${d.texto}`, PROIBIDAS, d.chave);
    }
  }
});

test('um atrito vira "Evite ...", diz o aspecto e explica o que pode trazer', () => {
  const dicas = [];
  for (let dia = 0; dia < 120 && !dicas.some(d => d.tom === 'cuidado' && d.origem.includes(' com ')); dia += 1) {
    dicas.push(...dicasDoCeu(ceuEm(new Date(Date.UTC(2027, 0, 1 + dia, 12)))));
  }
  const atrito = dicas.find(d => d.tom === 'cuidado' && d.origem.includes(' com '));
  assert.ok(atrito, 'em quatro meses há algum atrito');
  assert.match(atrito.titulo, /^Evite /);
  assert.match(atrito.origem, /(quadratura|oposição) com/);
  assert.match(atrito.texto, /Pode trazer .+\. Do outro lado, /);
});

test('as dicas do mapa vêm dos trânsitos em curso, no máximo três, e citam o ponto do nascimento', () => {
  const caso = REFERENCIA[0];
  const mapa = calcularMapa(caso.nascimento, { hora: caso.hora, cidade: caso.cidade });
  const lista = transitosDe(mapa, new Date('2027-01-15T12:00:00Z'));
  const dicas = dicasDoMapa(lista, ponto => String(ponto));
  assert.ok(dicas.length > 0 && dicas.length <= 3);
  for (const d of dicas) {
    assert.match(d.origem, / com o seu /);
    assert.doesNotMatch(`${d.titulo} ${d.texto}`, PROIBIDAS);
  }
  assert.deepEqual(dicasDoMapa([], String), []);
});
