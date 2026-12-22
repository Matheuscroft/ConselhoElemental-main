import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// O corpo humano da Enfermaria (ADR-020): os arquivos gerados batem com o leitor, toda parte do corpo tem lugar na malha,
// os lados estão certos e a aparência é só uma escolha de desenho deste aparelho.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/malha'; export * from './src/lib/enfermaria/aparencia'; export * from './src/lib/enfermaria/corpo';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const ler = nome => { const b = readFileSync(`public/enfermaria/${nome}.bin`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const malha = lib.lerMalha(ler('malha'));
const corpos = Object.fromEntries(lib.CORPOS.map(c => [c.id, lib.lerCorpo(ler(c.id), malha.vertices)]));

test('a malha: nenhum triângulo aponta para fora e toda parte com lugar no corpo está nela', () => {
  assert.ok(malha.vertices > 10000 && malha.vertices < 65536);
  assert.ok(malha.indices.every(i => i < malha.vertices));
  const naMalha = new Set(malha.locais.map(lib.chaveDoLocal));
  const gerais = new Set(['corpo-todo', 'pele', 'mente']);
  const faltam = lib.TODOS_OS_LOCAIS.filter(l => !gerais.has(l.parte) && !naMalha.has(lib.chaveDoLocal(l))).map(lib.chaveDoLocal);
  assert.deepEqual(faltam, []);
  assert.equal(naMalha.size, malha.locais.length);
});

test('os três corpos: em pé, com altura humana, e o lado esquerdo da pessoa em x positivo', () => {
  for (const [id, corpo] of Object.entries(corpos)) {
    let baixo = Infinity, alto = -Infinity; const meio = { esquerdo: [0, 0], direito: [0, 0] };
    for (let i = 0; i < malha.vertices; i++) {
      const y = corpo.posicoes[i * 3 + 1]; baixo = Math.min(baixo, y); alto = Math.max(alto, y);
      const lado = malha.locais[malha.parteDe[i]].lado; if (lado) { meio[lado][0] += corpo.posicoes[i * 3]; meio[lado][1]++; }
    }
    assert.ok(alto - baixo > 14 && alto - baixo < 19, `${id}: altura ${alto - baixo}`);
    assert.ok(meio.esquerdo[0] / meio.esquerdo[1] > .5, id); assert.ok(meio.direito[0] / meio.direito[1] < -.5, id);
    assert.ok(corpo.olhos[0][1] > alto - 2.5, `${id}: olhos na cabeça`);
  }
});

test('pertence: vale 1 dentro da parte, 0 longe dela, e nada quando não há parte', () => {
  const joelho = lib.chaveDoLocal({ parte: 'joelho', lado: 'esquerdo' }), peso = lib.pertence(malha, new Set([joelho]));
  assert.ok(Math.max(...peso) > .99);
  malha.parteDe.forEach((p, i) => { if (['cabeca', 'peito', 'punho-mao'].includes(malha.locais[p].parte)) assert.equal(peso[i], 0); });
  assert.ok(lib.pertence(malha, new Set()).every(v => v === 0));
  assert.ok(lib.pertence(malha, new Set(['nao-existe'])).every(v => v === 0));
});

test('a aparência: neutra por padrão, e texto estranho no aparelho não quebra nada', () => {
  assert.deepEqual(lib.abrirAparencia(null), { corpo: 'neutro', tom: 'media', cabelo: 'curto' });
  assert.deepEqual(lib.abrirAparencia('{"corpo":"feminino","tom":"escura","cabelo":"crespo"}'), { corpo: 'feminino', tom: 'escura', cabelo: 'crespo' });
  for (const ruim of ['{', '3', '"x"', '[]', '{"corpo":"robo","tom":7,"cabelo":[]}']) assert.deepEqual(lib.abrirAparencia(ruim), lib.APARENCIA_INICIAL);
});
