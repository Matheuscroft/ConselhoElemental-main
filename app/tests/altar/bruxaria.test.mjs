import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Bruxaria (ADR-031, seção 16; Matheus, 24/12/2026): a casa que se toca, sete jeitos, o que combina, os quatro verbos e a história.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/bruxaria'; export { modeloPorId } from './src/lib/altar/modelos'; export { FEITICOS } from './src/lib/altar/feiticos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDaBruxaria.tsx', 'utf8');
const existe = (caminho, limite) => assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < limite, caminho);

test('são sete jeitos, cada um com ficha no Compêndio que leva de volta, cena, peças, feitiços e ritual que existem', () => {
  assert.equal(lib.JEITOS.length, 7); assert.equal(new Set(lib.JEITOS.map(jeito => jeito.id)).size, 7);
  existe('public/compendio/bruxaria/cenas/casa.webp', 100_000);
  for (const jeito of lib.JEITOS) {
    const ficha = lib.FICHAS.find(item => item.id === jeito.id);
    assert.ok(ficha?.ligacoes.some(item => item.para === `/altar?bruxaria=${jeito.id}`), jeito.id);
    existe(`public/compendio/bruxaria/cenas/${jeito.id}.webp`, 80_000);
    assert.equal(jeito.usa.length, 4); for (const coisa of jeito.usa) existe(`public${coisa.desenho}.webp`, 60_000);
    assert.equal(jeito.feiticos.length, 2); for (const id of jeito.feiticos) assert.ok(lib.FEITICOS.some(item => item.id === id), id);
    assert.ok(lib.modeloPorId(jeito.modelo), jeito.modelo);
    for (const campo of ['tema', 'oQueE', 'paraQuem', 'umDia', 'deOnde', 'cuidado']) assert.ok(jeito[campo]?.length > 5, `${jeito.id}.${campo}`);
    assert.equal(jeito.fazer.length, 3); assert.match(jeito.observe, /\?$/);
  }
});

test('os toques da casa não se encostam na tela mais estreita', () => {
  const largura = 288, altura = largura * 1120 / 960; // 320 menos as margens
  for (const a of lib.JEITOS) {
    assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id);
    for (const b of lib.JEITOS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * largura >= 48 || Math.abs(a.y - b.y) / 100 * altura >= 48, `${a.id} e ${b.id}`);
  }
});

test('o gesto cabe num encargo e não conta que veio do Altar; o atalho leva a uma rota que existe', () => {
  const rotas = readFileSync('src/App.tsx', 'utf8');
  for (const jeito of lib.JEITOS) {
    assert.equal(jeito.gestos.length, 3);
    for (const gesto of jeito.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /brux|magia|ritual|feiti|altar|cristal|esb[áa]/i); }
    if (jeito.atalho) assert.ok(rotas.includes(`path="${jeito.atalho.para.split('?')[0]}"`), jeito.atalho.para);
  }
});

test('o que combina: dá um ou dois, qualquer jeito pode sair sozinho e nada é guardado', () => {
  const total = lib.PERGUNTAS.map(item => item.respostas.length), sozinhos = new Set();
  for (let n = 0; n < total.reduce((a, b) => a * b); n++) {
    let resto = n; const respostas = total.map(base => { const escolha = resto % base; resto = Math.floor(resto / base); return escolha; }), achados = lib.qualCombina(respostas);
    assert.ok(achados.length === 1 || achados.length === 2, respostas.join());
    if (achados.length === 1) sozinhos.add(achados[0]);
  }
  assert.deepEqual([...sozinhos].sort(), lib.JEITOS.map(jeito => jeito.id).sort());
  assert.deepEqual(lib.qualCombina([]), []);
  assert.doesNotMatch(tela, /useAppStore|localStorage/);
});

test('os limites estão escritos: nada de beber, sem promessa, e religião viva não se copia', () => {
  const por = Object.fromEntries(lib.JEITOS.map(jeito => [jeito.id, jeito]));
  assert.match(por['bruxaria-verde'].cuidado, /não tome/i); assert.match(por['bruxaria-lunar'].cuidado, /não é para beber/); assert.match(por['bruxaria-de-cristais'].cuidado, /não há prova/i);
  assert.match(por['bruxaria-hedge-da-cerca'].cuidado, /venenosas.*procure ajuda/s); assert.match(por['bruxaria-ecletica'].cuidado, /candomblé.*não copie/s);
  const historia = lib.TEXTOS_DA_BRUXARIA.historia.map(item => item.texto).join(' ');
  assert.match(historia, /historiadores a rejeitam/); assert.match(historia, /são modernos/i);
  assert.ok(lib.TEXTOS_DA_BRUXARIA.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.ok(lib.modeloPorId(lib.VERBOS.modelo));
});
