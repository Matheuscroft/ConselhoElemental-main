import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Teosofia (ADR-031, seção 22; Matheus, 25/12/2026): os sete corpos que se tocam, as formas dos sentimentos, os planos, os raios, a viagem, o emblema e a história.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/teosofia'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { SISTEMAS } from './src/lib/corpos/corpos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDaTeosofia.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = (id, limite = 80_000) => { const caminho = `public/compendio/teosofia/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < limite, caminho); };
const leva = ({ para }) => assert.ok(rotas.includes(`path="${new URL(para, 'https://app').pathname}"`), para);
/** Nenhum toque a menos de 48 px do outro na largura mais estreita. */
const separados = (pontos, largura, altura) => { for (const a of pontos) for (const b of pontos) if (a !== b) assert.ok(Math.hypot((a.x - b.x) / 100 * largura, (a.y - b.y) / 100 * altura) >= 48, `${a.id} e ${b.id}`); };

test('são sete corpos, com os nomes da página Corpos, cena e texto completo, e dez formas', () => {
  assert.deepEqual(lib.CORPOS_DA_TEOSOFIA.map(corpo => corpo.nome), lib.SISTEMAS.find(item => item.id === 'sete').camadas.map(camada => camada.nome));
  for (const id of ['corpos', 'raios', 'viagem', 'emblema']) cena(id);
  for (const corpo of lib.CORPOS_DA_TEOSOFIA) { cena(corpo.id); for (const campo of ['tema', 'oQueE', 'comoSeria', 'naVida', 'nomeAntigo', 'plano']) assert.ok(corpo[campo]?.length > 5, `${corpo.id}.${campo}`); }
  assert.equal(new Set(lib.FORMAS.map(forma => forma.id)).size, 10);
  for (const forma of lib.FORMAS) { cena(`forma-${forma.id}`); for (const campo of ['tema', 'oQueE', 'porQue', 'naVida']) assert.ok(forma[campo]?.length > 5, `${forma.id}.${campo}`); }
  assert.ok(lib.FICHAS.find(item => item.id === 'teosofia')?.ligacoes.some(item => item.para === '/altar?teosofia='));
});

test('os toques dos corpos, do emblema e dos raios não se encostam na tela mais estreita', () => {
  separados(lib.CORPOS_DA_TEOSOFIA, 288, 288 * 1120 / 960); separados(lib.EMBLEMA, 256, 256);
  for (const { x, y, id } of [...lib.CORPOS_DA_TEOSOFIA, ...lib.EMBLEMA]) assert.ok(x >= 10 && x <= 90 && y >= 8 && y <= 95, id);
});

test('o gesto cabe num encargo e não conta que veio do Altar; todo atalho leva a algo que existe', () => {
  for (const item of [...lib.CORPOS_DA_TEOSOFIA, ...lib.FORMAS]) {
    assert.equal(item.gestos.length, 3); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /teosof|astral|et[ée]ric|carma|chakra|\balma\b|\baura\b|esp[íi]rit|energia|magia|ritual|altar|reencarn/i); }
    if (item.atalho) leva(item.atalho);
  }
  for (const item of lib.PRATICAS.itens) if (item.atalho) leva(item.atalho);
  assert.equal(lib.modeloPorId(lib.PRATICAS.modelo).passos.length, 7);
});

test('sete planos, sete raios em ordem e sete passos da viagem', () => {
  assert.deepEqual(lib.PLANOS.map(plano => plano.id), ['divino', 'monadico', 'atmico', 'budico', 'mental', 'astral', 'fisico']);
  assert.deepEqual(lib.RAIOS.map(raio => raio.numero), [1, 2, 3, 4, 5, 6, 7]); assert.equal(new Set(lib.RAIOS.map(raio => raio.frase)).size, 7); assert.equal(lib.VIAGEM.passos.length, 7);
});

test('os limites estão escritos: crença, carma sem culpa, saúde, violência, suástica, raças-raiz e fraude', () => {
  const T = lib.TEXTOS_DA_TEOSOFIA, por = Object.fromEntries([...lib.CORPOS_DA_TEOSOFIA, ...lib.FORMAS].map(item => [item.id, item]));
  assert.match(T.corpos, /É uma crença/); assert.match(lib.VIAGEM.limite, /não é castigo.*nunca serve para culpar/s); assert.match(lib.TEXTO_DOS_RAIOS.deOnde, /não de teste/);
  assert.match(por.eterico.cuidado, /consulta/); assert.match(por.astral.cuidado, /188/); assert.match(por.raiva.cuidado, /180/); assert.match(por.ciume.cuidado, /180/); assert.match(por.medo.cuidado, /serviço de saúde/);
  assert.match(lib.SUASTICA, /nazismo/); assert.match(lib.SUASTICA, /boa sorte/);
  const historia = T.historia.map(item => item.texto).join(' '); assert.match(historia, /sem base na ciência, e com passagens racistas/); assert.match(historia, /era fraude/); assert.match(historia, /não prova os fenômenos/); assert.match(historia, /desfez a ordem/);
  assert.ok(T.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(JSON.stringify(lib.CORPOS_DA_TEOSOFIA), /prana/i); assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
