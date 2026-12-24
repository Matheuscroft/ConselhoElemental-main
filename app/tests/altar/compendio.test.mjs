import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { DESTINO, ORIGEM, emTexto, gerar, limpar, linksDe } from '../../scripts/gerar-compendio.mjs';

// Compêndio do Altar (ADR-031, fase 8): as fichas saem do levantamento, e nenhuma tradição fica de fora.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/compendio'; export { CAMINHOS } from './src/lib/altar/caminhos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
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
