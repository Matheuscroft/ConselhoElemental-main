import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// "Os opostos" (ADR-031, seção 59; Matheus, 26/12/2026): a estrela, sete símbolos com partes para tocar, a balança e os cinco jeitos.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/opostos'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, T = lib.TEXTOS_DOS_OPOSTOS, tela = readFileSync('src/components/altar/PaginaDosOpostos.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');

test('os triângulos se aproximam em três momentos, do longe ao junto', () => {
  assert.deepEqual([0, 24, 25, 92, 93, 100].map(n => lib.momentoDoEncontro(n).nome), ['Dois lados', 'Dois lados', 'Eles se cruzam', 'Eles se cruzam', 'Uma estrela só', 'Uma estrela só']);
  assert.match(lib.ESTRELA_PELO_MUNDO.find(item => item.id === 'judaismo').texto, /Não é um símbolo de magia/);
});

test('cada símbolo tem desenho, dois lados, atalho que abre e pontos que o dedo separa', () => {
  assert.equal(lib.SIMBOLOS.length, 7);
  for (const item of lib.SIMBOLOS) {
    const desenho = `public/compendio/opostos/cenas/${item.id}.webp`; assert.ok(existsSync(desenho) && statSync(desenho).size < 60_000, desenho); assert.equal(item.lados.length, 2); assert.ok(item.confunda && item.naVida, item.id);
    const [caminho, pedido] = item.atalho.para.split('?'); assert.ok(rotas.includes(`path="${caminho}"`), item.id); if (pedido) assert.ok(altar.includes(`params.get('${pedido.split('=')[0]}')`), item.id);
    assert.ok(item.partes.length >= 3);
    // Num celular de 320, o desenho tem cerca de 254 de lado, e cada ponto, 44.
    item.partes.forEach((a, i) => { assert.ok(a.x > 5 && a.x < 95 && a.y > 5 && a.y < 95, a.id); for (const b of item.partes.slice(i + 1)) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 2.54 > 42, `${a.id} e ${b.id}`); });
  }
  assert.ok(existsSync('public/compendio/opostos/cenas/estrela.webp'));
});

test('o Bafomé e os anciãos são contados sem medo e sem inventar', () => {
  const bafome = lib.simboloDosOpostos('bafome'), capa = lib.simboloDosOpostos('capa-do-dogma');
  assert.match(bafome.confunda, /1098/); assert.match(bafome.confunda, /sob tortura/); assert.match(bafome.confunda, /satanismo é outra história/); assert.match(capa.confunda, /não é o diabo/); assert.match(capa.confunda, /o judaísmo tem a sua/);
  assert.match(lib.simboloDosOpostos('shiva-e-parvati').confunda, /religião viva/); assert.match(lib.simboloDosOpostos('caduceu').confunda, /Asclépio/);
});

test('a balança convida para o lado que falta, e no meio não pede nada', () => {
  for (const par of lib.PARES) {
    assert.equal(lib.lerBalanca(par, 0).passos, undefined);
    for (const [peso, cheio, falta] of [[-2, par.a, par.b], [-1, par.a, par.b], [1, par.b, par.a], [2, par.b, par.a]]) { const leitura = lib.lerBalanca(par, peso); assert.deepEqual(leitura.passos, falta.passos, `${par.id} ${peso}`); assert.ok(leitura.titulo.includes(cheio.nome.toLowerCase())); assert.equal(leitura.texto === cheio.sobra, Math.abs(peso) === 2); }
    for (const passo of [...par.a.passos, ...par.b.passos]) assert.ok(passo.length <= lib.LIMITES.nome, passo);
  }
});

test('cinco jeitos, e nenhum serve para tudo', () => {
  assert.deepEqual(lib.JEITOS.map(item => item.nome), ['Juntar', 'Alternar', 'Achar a medida', 'Sair dos dois', 'Escolher um']);
  for (const item of lib.JEITOS) { assert.equal(item.gestos.length, 3); assert.ok(item.serve && item.exemplo); for (const gesto of item.gestos) assert.ok(gesto.length <= lib.LIMITES.nome); }
  assert.match(T.jeitos, /nenhum serve para tudo/); assert.match(T.aviso, /180/); assert.match(T.aviso, /190/);
});

test('cada endereço leva a um lugar só, e nada se guarda nem paga', () => {
  const ids = [...lib.SIMBOLOS, ...lib.PARES, ...lib.JEITOS].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  assert.equal(lib.lugarDosOpostos('bafome'), 'simbolos'); assert.equal(lib.lugarDosOpostos('falar-e-calar'), 'balanca'); assert.equal(lib.lugarDosOpostos('alternar'), 'jeitos'); assert.equal(lib.lugarDosOpostos(''), undefined);
  assert.doesNotMatch(tela, /localStorage|addTask|registrar/); assert.doesNotMatch(JSON.stringify([lib.SIMBOLOS, lib.PARES, lib.JEITOS, T]), /—/); assert.equal(new Set(T.fontes.map(fonte => fonte.url)).size, T.fontes.length);
});
