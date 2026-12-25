import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A tradição celta (ADR-031, seção 32; Matheus, 25/12/2026): o bosque que se toca, as nove salas e o nome em ogham.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/celta'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_BOSQUE, textos = lib.TEXTOS_DO_BOSQUE, tela = readFileSync('src/components/altar/PaginaCelta.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/celta/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const leva = para => { const url = new URL(para, 'https://app'); assert.ok(rotas.includes(`path="${url.pathname}"`), para); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são nove salas, com as contas da tradição, e cada cena tem desenho, texto e um nome que só ela usa', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { arvores: 6, deuses: 9, direcoes: 5, tres: 9, ramos: 4, historia: 0, tesouros: 4, triades: 5, fonte: 5 });
  const ids = [...SALAS, ...todas, ...textos.festas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['bosque', ...textos.festas.map(item => item.id)]) cena(id); assert.equal(textos.festas.length, 4);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length >= 2 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(item.linhas.some(([nome]) => nome === 'Na vida real'), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  for (const sala of SALAS) assert.equal(lib.acharSala(SALAS, sala.id), sala); assert.equal(lib.acharSala(SALAS, ''), undefined);
  for (const id of ['paganismo-celta', 'druidismo-moderno']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para.startsWith('/altar?celta=')), id);
});

test('os toques do bosque não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a fé de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /celta|druid|ogham|deus|bardo|\bvate|brigid|lugh|dagda|tr[íi]ade|pag(ão|ã\b)|ritual|altar|samhain|beltane|imbolc/i); }
    if (item.atalho) leva(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const id of ['tres-velas', 'cinco-riachos']) { assert.ok(lib.modeloPorId(id).passos.length >= 5); assert.ok(tela.includes(`modelo=${id}`), id); }
  const direcoes = lib.acharSala(SALAS, 'direcoes').cenas; for (const item of lib.SITUACOES_DO_BOSQUE) assert.ok(direcoes.some(cena => cena.id === item.cena), item.cena);
  assert.deepEqual(lib.acharSala(SALAS, 'triades').cenas.map(item => item.tema), [201, 75, 76, 90, 82].map(n => `Tríade ${n}`));
});

test('o ogham tem vinte letras, em quatro famílias de cinco, e escreve qualquer nome nosso', () => {
  assert.equal(lib.OGHAM.length, 20); assert.equal(new Set(lib.OGHAM.map(item => item.letra)).size, 20);
  for (const familia of [1, 2, 3, 4]) assert.deepEqual(lib.OGHAM.filter(item => item.familia === familia).map(item => item.riscos), [1, 2, 3, 4, 5]);
  const letras = nome => lib.escreverEmOgham(nome).map(item => item.letra).join(' ');
  assert.equal(letras('Dara'), 'D A R A'); assert.equal(letras('João'), 'I O A O'); assert.equal(letras('Ângela'), 'A NG E L A'); assert.equal(letras('Conceição'), 'C O N C E I C A O'); assert.equal(letras('Max'), 'M A C S');
  assert.equal(letras(''), ''); assert.equal(letras(' 123 !? '), ''); assert.ok(lib.escreverEmOgham('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.repeat(3)).every(Boolean)); assert.ok(lib.escreverEmOgham('W'.repeat(40)).length <= lib.MAXIMO_DO_OGHAM);
  // Nem todas são árvores, e a página diz isso.
  assert.match(lib.acharSala(SALAS, 'arvores').deOnde, /oito, no máximo/); assert.match(tela, /não tem J, K, P, V, W, X nem Y/);
});

test('os limites estão escritos: racismo, ajuda, plantas venenosas e o que não é antigo', () => {
  const historia = textos.historia.map(item => item.texto).join(' '), tudo = JSON.stringify([SALAS, textos]);
  assert.match(textos.aviso, /Racismo é crime/); assert.match(textos.aviso, /Disque 100/); assert.match(textos.aviso, /venenosos/); assert.match(textos.aviso, /substitui tratamento/);
  assert.match(historia, /1948/); assert.match(historia, /Iolo Morganwg/); assert.match(historia, /mais antigos que os druidas/); assert.match(historia, /família de línguas/); assert.match(historia, /2010/); assert.match(historia, /escritas por cristãos/);
  assert.doesNotMatch(tudo, /sangue celta|raça celta|seu signo/i);
  for (const id of ['salgueiro', 'espada-de-nuada', 'morrigan', 'caldeirao-do-movimento']) assert.match(por[id].cuidado, /188/, id); for (const id of ['norte', 'rhiannon', 'branwen', 'math']) assert.match(por[id].cuidado, /180/, id); assert.match(por.tato.cuidado, /CAPS/); assert.match(por['caldeirao-do-calor'].cuidado, /CAPS/); assert.match(por.vate.cuidado, /não troca médico/);
  assert.ok(textos.fontes.length >= 20 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
