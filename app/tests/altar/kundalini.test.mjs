import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A Kundalini e o corpo sutil (ADR-031, seção 39; Matheus, 25/12/2026): os canais, os sete centros, o que desce e o que sobe, o Tantra sem mito e os sinais de parar.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/kundalini'; export { IDS_DOS_CHAKRAS } from './src/lib/chakras/chakras'; export { LIMITES } from './src/lib/altar/tipos'; export { porOndeComecar } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', alias: { '@': './src' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(nome, 'utf8'), pagina = ler('src/components/altar/PaginaDaKundalini.tsx'), corpo = ler('src/components/altar/CorpoSutil.tsx'), altar = ler('src/pages/Altar.tsx');
const cenas = lib.HISTORIAS.cenas, textos = JSON.stringify([lib.TEXTOS_DA_KUNDALINI, lib.HISTORIAS, lib.FIOS, lib.CENTROS, lib.LADOS_DO_AR]);

test('os sete centros são os do módulo Chakras, com as pétalas da tradição e uma altura onde o dedo cabe', () => {
  assert.deepEqual(Object.keys(lib.CENTROS), [...lib.IDS_DOS_CHAKRAS]); assert.deepEqual(lib.IDS_DOS_CHAKRAS.map(id => lib.CENTROS[id].petalas), [4, 6, 10, 12, 16, 2, 1000]);
  assert.deepEqual(lib.IDS_DOS_CHAKRAS.map(id => lib.CENTROS[id].som), ['Lam', 'Vam', 'Ram', 'Yam', 'Ham', 'Om', undefined]);
  const alturas = lib.IDS_DOS_CHAKRAS.map(id => lib.ALTURA_DO_CENTRO[id]); alturas.slice(1).forEach((y, i) => assert.ok(alturas[i] - y >= 10, `${y}`));
  assert.match(corpo, /chakras\?aba=sete&chakra=/); assert.doesNotMatch(JSON.stringify(lib.CENTROS), /#[0-9a-f]{6}/i, 'a cor mora nos Chakras');
});

test('Ida é a Lua, à esquerda, e Pingala é o Sol, à direita', () => {
  assert.deepEqual(lib.FIOS.map(item => item.id), ['serpente', 'ida', 'pingala', 'sushumna', 'nectar']);
  assert.match(lib.fioDe('ida').tema, /Lua, à esquerda/); assert.match(lib.fioDe('pingala').tema, /Sol, à direita/); assert.match(corpo, /IDA = trancado\(-1\), PINGALA = trancado\(1\)/); assert.match(lib.TEXTOS_DA_KUNDALINI.corpo, /de costas/);
  assert.match(lib.ladoDe('esquerda').texto, /Ida/); assert.match(lib.ladoDe('direita').texto, /Pingala/); assert.equal(lib.LADOS_DO_AR.length, 3); assert.equal(lib.fioDe('nada'), undefined);
});

test('as quatro histórias dizem o que desce, o que sobe e de onde vêm', () => {
  assert.deepEqual(cenas.map(item => item.id), ['indiana', 'tibetana', 'chinesa', 'crista']);
  for (const item of cenas) {
    assert.deepEqual(item.linhas.map(([nome]) => nome).sort(), ['De onde vem', 'O que desce', 'O que sobe']); assert.match(item.observe, /\?$/); assert.equal(item.gestos.length, 2); assert.equal(lib.historiaDe(item.id), item);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= Math.min(80, lib.LIMITES.nome), gesto); assert.doesNotMatch(gesto, /yoga|altar|ritual|magia|chakra|kundalini|serpente|n[ée]ctar|Lua|medita/i); }
  }
  const crista = JSON.stringify(lib.historiaDe('crista')); for (const parte of [/Não é medicina/, /significa ungido/, /Carey/, /1920/]) assert.match(crista, parte);
});

test('nenhuma técnica de despertar é ensinada, e os sinais de parar e a ajuda estão na página', () => {
  assert.match(textos, /não ensina a despertar/); assert.match(textos, /não tente fazer no corpo/); assert.match(textos, /só se aprende com mestre/);
  assert.equal(lib.TEXTOS_DA_KUNDALINI.parar.length, 4); assert.match(textos, /médico ou psicólogo/); assert.match(textos, /não pare remédio/); assert.match(textos, /192 \(SAMU\)/); assert.match(pagina, /tel:188/); assert.match(textos, /sem prender o ar/);
  assert.match(textos, /Não pode\. Despertar não é motivo/); assert.match(textos, /não aparece em exame/); assert.match(textos, /não valem pontos/); assert.doesNotMatch(textos, /Prana\b|—|garant|\bcura\b/i);
});

test('nada se guarda, nada paga e nada toca sozinho', () => {
  assert.doesNotMatch(pagina + corpo, /localStorage|useAppStore|addTask/); assert.match(corpo, /\[passo, setPasso\] = useState<number \| null>\(null\)/); assert.match(corpo, /prefers-reduced-motion/); assert.match(ler('src/pages/altar.css'), /prefers-reduced-motion: reduce\) \{ \.kund-corpo \* \{ animation: none/);
});

test('todo atalho existe, e a página abre pelo endereço e aparece onde se procura', () => {
  const links = [...cenas.flatMap(item => item.atalho?.para ?? []), ...lib.FIOS.flatMap(item => item.atalho?.para ?? []), ...lib.TEXTOS_DA_KUNDALINI.calmas.map(item => item.para), ...[...pagina.matchAll(/to="(\/[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [rota, resto] = para.split('?'); assert.ok(['/altar', '/chakras', '/astrolabio'].includes(rota), para); if (rota === '/altar') assert.ok(altar.includes(`params.get('${resto.split('=')[0]}')`), para); }
  assert.match(altar, /kundalini !== null/); for (const arquivo of ['lib/altar/explorar.ts', 'components/altar/PaginaDoHinduismo.tsx', 'components/altar/PaginaDoYoga.tsx']) assert.match(ler(`src/${arquivo}`), /\/altar\?kundalini=/, arquivo);
  assert.match(ler('src/lib/altar/compendio.ts'), /kundalini: \[KUNDALINI, CHAKRAS\], tantra: \[/); assert.ok(lib.porOndeComecar({ gosto: 'simbolos', jeito: 'sentindo', busca: 'conhecer' }).some(item => item.id === 'kundalini'));
});

test('os desenhos existem e são leves', () => {
  for (const nome of ['corpo', 'rios', 'tear', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/kundalini/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
  for (const fonte of lib.TEXTOS_DA_KUNDALINI.fontes) assert.match(fonte.url, /^https:\/\//);
});
