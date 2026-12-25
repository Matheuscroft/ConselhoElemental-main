import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import { DESTINO, ORIGEM, emTexto, gerar, limpar, linksDe } from '../../scripts/gerar-compendio.mjs';

// Compêndio do Altar (ADR-031, fase 8): as fichas saem do levantamento, e nenhuma tradição fica de fora.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/compendio'; export { CAMINHOS } from './src/lib/altar/caminhos'; export { praticaPorId, elementosDaPratica } from './src/lib/altar/praticas';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tudo = [...lib.FICHAS, ...lib.TEMAS.flatMap(tema => tema.itens)];

test('as fichas estão em dia com o levantamento (senão: node scripts/gerar-compendio.mjs)', () => {
  assert.equal(readFileSync(DESTINO, 'utf8').replace(/\r/g, ''), emTexto(gerar(readFileSync(ORIGEM, 'utf8'))));
});

test('toda tradição do catálogo tem ficha, e toda ficha está no catálogo', () => {
  assert.deepEqual(lib.CAMINHOS.filter(item => !lib.fichaPorId(item.id)).map(item => item.nome), []);
  assert.equal(lib.FICHAS.length, gerar(readFileSync(ORIGEM, 'utf8')).fichas.length);
});

test('o texto chega limpo e as fontes são endereços seguros', () => {
  for (const item of tudo) {
    assert.doesNotMatch(`${item.nome} ${item.texto} ${item.praticas ?? ''}`, /[[\]*⚠]|https?:|a conferir|por conferir|seção \d/i, item.nome);
    assert.ok(item.texto.length > 1, item.nome);
    for (const fonte of item.fontes) assert.equal(new URL(fonte.url).protocol, 'https:');
  }
  assert.deepEqual(linksDe('[A](https://x.org/a_(b)), [C](https://x.org/c)').map(item => item.url), ['https://x.org/a_(b)', 'https://x.org/c']);
  assert.equal(limpar('**Um** *dois* (a conferir) ([A](https://x.org/a_(b))) ⚠'), 'Um dois');
});

test('sem fonte, ou de iniciação, a ficha aparece em revisão', () => {
  for (const ficha of lib.FICHAS) {
    assert.ok(['F', 'M', 'R'].includes(ficha.nivel), ficha.nome);
    if (!ficha.fontes.length || ficha.nivel === 'R') assert.ok(ficha.emRevisao, ficha.nome);
  }
  assert.ok(lib.fichaPorId('candomble').emRevisao);
  assert.equal(lib.fichaPorId('wicca').emRevisao, false);
});

test('as ligações existem no app', () => {
  const rotas = readFileSync('src/App.tsx', 'utf8'), ligadas = lib.FICHAS.filter(ficha => ficha.ligacoes.length);
  assert.deepEqual(Object.keys(lib.LIGACOES).filter(id => !lib.fichaPorId(id)), []);
  for (const { para } of [...ligadas, ...lib.TEMAS].flatMap(item => item.ligacoes ?? [])) assert.ok(rotas.includes(para.split('?')[0]), para);
});

test('busca sem acento, no nome antes do texto', () => {
  assert.equal(lib.buscarNoCompendio('  ').fichas.length, lib.FICHAS.length);
  assert.equal(lib.buscarNoCompendio('candomble').fichas[0].id, 'candomble');
  assert.ok(lib.buscarNoCompendio('vesica').temas.some(tema => tema.id === 'geometria'));
  assert.equal(lib.buscarNoCompendio('zzzz').fichas.length, 0);
});

test('nada promete cura, ensina rito fechado nem fala em magia branca ou negra', () => {
  const texto = JSON.stringify([lib.TEMAS, lib.FICHAS, lib.NIVEIS]);
  assert.doesNotMatch(texto, /magia (branca|negra)|garante|vai curar|amarraç|passo a passo/i);
});

test('cada pedra e cada erva tem o seu desenho, leve e sem sobra', () => {
  for (const acervo of lib.ACERVOS) {
    assert.deepEqual(readdirSync(`public/compendio/${acervo.id}`).sort(), acervo.itens.map(item => `${item.id}.webp`).sort());
    for (const item of acervo.itens) { const { size } = statSync(`public${lib.desenhoDoNatural(acervo, item)}`); assert.ok(size > 4000 && size < 60000, `${item.id}: ${size}`); }
  }
});

test('pedras e ervas: tudo com fonte, veneno com aviso, bichos pela lista do Jardim', () => {
  const [pedras, ervas] = lib.ACERVOS, item = (acervo, id) => acervo.itens.find(natural => natural.id === id);
  assert.deepEqual(lib.ACERVOS.map(acervo => acervo.id), ['pedras', 'ervas']);
  for (const acervo of lib.ACERVOS) {
    assert.ok(acervo.itens.length >= 20, acervo.nome);
    assert.equal(new Set(acervo.itens.map(natural => natural.id)).size, acervo.itens.length);
    for (const natural of acervo.itens) { assert.ok(natural.fontes.length, natural.nome); assert.doesNotMatch(`${natural.nome} ${natural.texto} ${natural.cuidado ?? ''}`, /[[\]*⚠|]|https?:/, natural.nome); }
  }
  for (const id of ['cinabrio', 'galena', 'malaquita', 'sal-halita', 'selenita', 'shungita']) assert.ok(item(pedras, id).cuidado, id);
  for (const id of ['arruda', 'beladona', 'comigo-ninguem-pode', 'guine', 'verbena']) assert.ok(item(ervas, id).cuidado, id);
  assert.ok(item(ervas, 'comigo-ninguem-pode').bichos && item(ervas, 'espada-de-sao-jorge').bichos);
  assert.equal(lib.buscarNoAcervo(pedras, 'agata')[0].id, 'agata');
  assert.ok(lib.buscarNoCompendio('arruda').naturais.some(({ item: natural }) => natural.id === 'arruda'));
});

test('fichas longas: todas as tradições, com história e crenças em texto limpo', () => {
  assert.deepEqual(lib.FICHAS.filter(ficha => !ficha.longa).map(ficha => ficha.id), []);
  assert.deepEqual(Object.keys(lib.LONGOS).filter(id => !lib.fichaPorId(id)), []);
  for (const { id, longa } of lib.FICHAS) if (longa) for (const texto of [longa.historia, longa.crencas]) {
    assert.ok(texto.length >= 90 && texto.length <= 700, `${id}: ${texto.length}`);
    assert.match(texto, /[.!?"]$/, id);
    assert.doesNotMatch(texto, /[[\]*⚠|]|https?:|conferir|magia (branca|negra)|garante|vai curar/i, id);
  }
  assert.equal(lib.buscarNoCompendio('yggdrasil').fichas[0].id, 'paganismo-nordico-heathenry-asatru');
});

test('o Sol: prática sobre o Fogo, e o aviso de não olhar direto aparece nos dois lugares', () => {
  const pratica = lib.praticaPorId('saudar-sol');
  assert.deepEqual(lib.elementosDaPratica(pratica), ['agua', 'fogo']);
  for (const { aviso } of [pratica, lib.temaPorId('sol')]) assert.match(aviso, /Nunca olhe direto para o Sol/);
});
