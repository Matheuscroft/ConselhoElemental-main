import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// As runas (ADR-031, seção 18): as 24 com desenho e texto, a escrita pelo som do português e a runa composta, que vira um sigilo.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/runas'; export { LIMITES_DO_SIGILO, limparTracos } from './src/lib/altar/camada';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { RUNAS, GRUPOS_DE_RUNAS, LIMITE_DA_ESCRITA, LIMITES_DO_SIGILO, desenhoDaRuna, emSinais, escreverEmRunas, juntarRunas, limparTracos, nomeDaComposta } = mod.exports;

test('são 24 runas, em três grupos de oito, cada uma com texto, traço e desenho leve', () => {
  assert.equal(RUNAS.length, 24); assert.deepEqual(GRUPOS_DE_RUNAS.map(grupo => grupo.runas.length), [8, 8, 8]);
  for (const runa of RUNAS) {
    assert.ok(runa.som && runa.poemas && runa.hoje && runa.retas.length, runa.id);
    assert.ok(readFileSync(`public${desenhoDaRuna(runa.id)}`).length < 60_000, runa.id);
  }
  assert.deepEqual(readdirSync('public/compendio/runas').sort(), RUNAS.map(runa => `${runa.id}.webp`).sort());
  assert.deepEqual(RUNAS.filter(runa => runa.cuidado).map(runa => runa.id), ['algiz', 'sowilo', 'tiwaz', 'othala']);
});

test('o traço igual de cabeça para baixo é o das runas que não têm invertida', () => {
  const chave = retas => retas.map(([a, b, c, d]) => [[a, b], [c, d]].map(ponto => ponto.map(v => (Math.round(v * 100) / 100 || 0)).join()).sort().join('|')).sort().join(' ');
  // A Sowilo fica de fora: de cabeça para baixo ela é a mesma letra espelhada, e as inscrições antigas usavam os dois lados.
  for (const runa of RUNAS.filter(item => item.id !== 'sowilo')) assert.equal(chave(runa.retas) === chave(runa.retas.map(reta => reta.map(v => -v))), !!runa.simetrica, runa.id);
});

test('a escrita segue o som, sem h mudo nem letra dobrada', () => {
  const uma = texto => escreverEmRunas(texto).map(runas => runas.join(' '));
  assert.deepEqual(uma('Helena'), ['ehwaz laguz ehwaz nauthiz ansuz']);
  assert.deepEqual(uma('passo'), ['perthro ansuz sowilo othala']); assert.deepEqual(uma('SS'), ['sowilo']);
  assert.deepEqual(uma('Força'), ['fehu othala raidho sowilo ansuz']);
  assert.deepEqual(uma('queijo guia'), ['kenaz ehwaz isa jera othala', 'gebo isa ansuz']);
  assert.deepEqual(uma('manhã'), ['mannaz ansuz nauthiz jera ansuz']);
  assert.deepEqual(uma('  12 ?! '), []); assert.deepEqual(escreverEmRunas('h'), []);
  assert.equal(escreverEmRunas('ab'.repeat(200))[0].length, LIMITE_DA_ESCRITA);
  assert.equal(emSinais(escreverEmRunas('sol e mar')), 'ᛊᛟᛚ ᛫ ᛖ ᛫ ᛗᚨᚱ');
});

test('a runa composta divide a haste, não repete runa e cabe no quadro do sigilo', () => {
  const hastes = tracos => tracos.filter(([a, b, c, d]) => a === 500 && c === 500 && Math.abs(b - d) === 800).length;
  assert.equal(hastes(juntarRunas(['fehu', 'raidho'], 'tronco')), 1);
  assert.ok(juntarRunas(['fehu', 'raidho'], 'tronco').some(([a, , c]) => Math.min(a, c) < 500), 'a segunda vai para o outro lado');
  assert.deepEqual(juntarRunas(['sowilo', 'sowilo'], 'pilha'), juntarRunas(['sowilo'], 'pilha'));
  assert.deepEqual(juntarRunas([], 'tronco'), []);
  for (const forma of ['tronco', 'pilha']) for (const a of RUNAS) for (const b of RUNAS) {
    const tracos = juntarRunas([a.id, b.id, 'mannaz'], forma);
    assert.ok(tracos.flat().every(v => Number.isInteger(v) && v >= 0 && v <= 1000), `${a.id} ${b.id}`);
    assert.deepEqual(limparTracos(tracos), tracos); assert.ok(tracos.length <= LIMITES_DO_SIGILO.tracos);
  }
  assert.equal(nomeDaComposta(['fehu', 'raidho', 'isa']), 'Fehu, Raidho e Isa');
});
