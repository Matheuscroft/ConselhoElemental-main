import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// O gnosticismo (ADR-031, seção 42; Matheus, 26/12/2026): o mapa que se toca, o mito, o demiurgo, os sete arcontes e as várias gnoses. E as palavras gregas do Corpus.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/gnosticismo'; export { PALAVRAS_DO_CORPUS } from './src/lib/altar/guias/hermetismo'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_GNOSTICISMO, textos = lib.TEXTOS_DO_GNOSTICISMO, ler = nome => readFileSync(nome, 'utf8'), tela = ler('src/components/altar/PaginaDoGnosticismo.tsx'), palavras = ler('src/components/altar/PalavrasDoCorpus.tsx'), rotas = ler('src/App.tsx'), altar = ler('src/pages/Altar.tsx');
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são nove lugares: pares, mito, demiurgo, arcontes, subida, mistérios, gnoses, povos e o jarro', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { plenitude: 4, mito: 7, demiurgo: 6, arcontes: 7, subida: 7, misterios: 5, gnoses: 8, vivos: 6, jarro: 0 });
  const ids = [...SALAS, ...todas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const item of todas) { assert.ok(item.tema && item.linhas.length === 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
});

test('toda cena tem o seu desenho', () => {
  for (const id of ['mapa', 'jarro', ...todas.map(item => item.id)]) { const caminho = `public/compendio/gnosticismo/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
});

test('os toques do mapa não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a crença de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /gnos|arcont|demiurg|sofia|magia|ritual|altar|\balma\b|\bdeus\b|batism|missa|centelha/i); }
    if (!item.atalho) continue;
    const url = new URL(item.atalho.para, 'https://app.local'), ficha = url.searchParams.get('compendio'), palavra = url.searchParams.get('palavra');
    assert.ok(rotas.includes(`path="${url.pathname}"`), item.atalho.para);
    if (ficha) assert.ok(lib.FICHAS.some(outra => outra.id === ficha), ficha);
    if (palavra) assert.ok(lib.PALAVRAS_DO_CORPUS.some(outra => outra.id === palavra), palavra);
  }
  for (const id of ['sete-respostas', 'cantar-em-silencio']) { assert.ok(lib.modeloPorId(id).passos.length >= 4); assert.ok(tela.includes(`modelo=${id}`), id); }
  assert.ok(altar.includes("params.get('gnosticismo')")); assert.ok(lib.DESTINOS.some(item => item.para === '/altar?gnosticismo='));
  for (const id of ['gnosticismo', 'gnose-de-samael-aun-weor']) assert.ok(lib.FICHAS.find(item => item.id === id).ligacoes.some(item => item.para.startsWith('/altar?gnosticismo=')), id);
});

test('os sete arcontes seguem o Apócrifo de João, cada um com cara, poder e parte do corpo', () => {
  assert.deepEqual(lib.ARCONTES.map(item => [item.nome, item.parte]), [['Athoth', 'o osso'], ['Eloaiou', 'o nervo'], ['Astaphaios', 'a carne'], ['Yao', 'o tutano'], ['Sabaoth', 'o sangue'], ['Adonin', 'a pele'], ['Sabbede', 'o cabelo']]);
  for (const item of lib.ARCONTES) assert.ok(item.linhas[0][1].includes(item.cara) && item.linhas[0][1].includes(item.parte), item.id);
  assert.match(lib.acharSala(SALAS, 'arcontes').deOnde, /Não são extraterrestres nem um grupo secreto/);
});

test('cada voz tem uma frase que leva a ela, e a ferramenta não guarda nada', () => {
  assert.deepEqual(lib.QUEM_FALA.map(item => item.cena), lib.acharSala(SALAS, 'subida').cenas.map(item => item.id));
  assert.doesNotMatch(tela, /localStorage|sessionStorage|addAltar|registrar/); assert.match(tela, /voz\.cuidado/);
  assert.match(tela, /naSubida \? aoAbrir\(id\) : setParams/, 'na mesma sala, só o trilho leva à cena');
});

test('o que pesa tem aviso e telefone', () => {
  assert.match(por['medo-da-morte'].cuidado, /188.*192/); assert.match(por.escuridao.cuidado, /188/); assert.match(por['demiurgo-yaldabaoth'].cuidado, /180/); assert.match(textos.aviso, /188/);
  assert.match(por['demiurgo-marciao'].cuidado, /ódio aos judeus/); assert.match(por['demiurgo-hoje'].cuidado, /médico/); assert.match(por['demiurgo-valentino'].cuidado, /não obriga a perdoar/);
  assert.match(por['gnose-samael'].cuidado, /homossexualidade.*não apoia/); assert.match(por['gnose-caos'].cuidado, /epilepsia/); assert.match(por['camara-nupcial'].cuidado, /Desconfie de mestre/);
  assert.match(por['reino-da-carne'].cuidado, /O app não/); assert.match(por.valentinianos.cuidado, /Não servem para medir pessoas/); assert.match(por.mandeus.cuidado, /não um rito para copiar/); assert.match(textos.aviso, /só ele tem a gnose/);
});

test('o que é do texto antigo e o que é leitura do app ficam separados, com fonte', () => {
  for (const sala of SALAS) if (sala.cenas.length) assert.ok(sala.deOnde, sala.id);
  assert.match(lib.acharSala(SALAS, 'subida').deOnde, /outras cinco respostas são do app/); assert.match(lib.acharSala(SALAS, 'gnoses').deOnde, /São parecidas, e não iguais/); assert.match(textos.deOnde, /Falta a leitura de quem estuda ou pratica/);
  assert.ok(textos.fontes.length >= 15 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
});

test('o Corpus explica as suas doze palavras gregas, e cada uma abre pelo endereço', () => {
  assert.deepEqual(lib.PALAVRAS_DO_CORPUS.map(item => item.id), ['nous', 'gnosis', 'episteme', 'logos', 'psique', 'pneuma', 'anthropos', 'demiurgo', 'heimarmene', 'agathon', 'metanoia', 'palingenesia']);
  for (const item of lib.PALAVRAS_DO_CORPUS) { assert.match(item.grego, /^[\u0370-\u03ff\u1f00-\u1fff ]+$/, item.id); assert.ok(item.nome && item.curto && item.texto && item.onde, item.id); assert.match(item.observe, /\?$/); }
  assert.match(ler('src/components/altar/Compendio.tsx'), /PalavrasDoCorpus/); assert.match(palavras, /'palavra'|palavra:/); assert.match(palavras, /gnosticismo=gnoses/);
});
