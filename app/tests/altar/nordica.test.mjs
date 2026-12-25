import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A tradição nórdica (ADR-031, seção 29; Matheus, 25/12/2026): a árvore que se toca, as oito salas e "Antes de prometer".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/nordica'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DA_ARVORE, textos = lib.TEXTOS_DA_NORDICA, tela = readFileSync('src/components/altar/PaginaNordica.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/nordica/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const leva = para => { const url = new URL(para, 'https://app'); assert.ok(rotas.includes(`path="${url.pathname}"`), para); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são oito salas, com as contas da tradição, e cada cena tem desenho, texto e um nome que só ela usa', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { arvore: 7, deuses: 9, mundos: 9, conselhos: 9, nornas: 3, historia: 0, tesouros: 6, ragnarok: 5 });
  const ids = [...SALAS, ...todas, ...textos.festas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['yggdrasil', ...textos.festas.map(item => item.id)]) cena(id); assert.equal(textos.festas.length, 3);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length >= 2 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(item.linhas.some(([nome]) => nome === 'Na vida real'), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  for (const sala of SALAS) assert.equal(lib.acharSala(SALAS, sala.id), sala); assert.equal(lib.acharSala(SALAS, ''), undefined);
  assert.ok(lib.FICHAS.find(item => item.id === 'paganismo-nordico-heathenry-asatru')?.ligacoes.some(item => item.para.startsWith('/altar?nordica=')));
});

test('os toques da árvore não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a fé de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /n[óo]rdic|viking|odin|thor|freyj|deus|runa|bl[óo]t|sumbel|pag(ão|ã\b)|ritual|altar|norna|asgard|ragnar/i); }
    if (item.atalho) leva(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const id of ['tres-brindes', 'a-raiz-e-a-copa']) { assert.ok(lib.modeloPorId(id).passos.length >= 5); assert.ok(tela.includes(`modelo=${id}`), id); }
  assert.doesNotMatch(JSON.stringify(lib.modeloPorId('tres-brindes')), /cerveja|vinho|hidromel|álcool/i);
  const conselhos = lib.acharSala(SALAS, 'conselhos').cenas; for (const item of lib.SITUACOES_DA_NORDICA) assert.ok(conselhos.some(cena => cena.id === item.cena), item.cena);
  for (const item of conselhos) assert.match(item.tema, /^Estrofes? \d+/, item.id);
});

test('"Antes de prometer" só responde com as cinco', () => {
  const sim = Object.fromEntries(lib.ANTES_DE_PROMETER.map(item => [item.id, true])); assert.equal(Object.keys(sim).length, 5);
  assert.equal(lib.valePrometer({}), undefined); assert.equal(lib.valePrometer({ ...sim, aviso: undefined }), undefined);
  assert.deepEqual(lib.valePrometer(sim), { pode: true, acertar: [] });
  const nao = lib.valePrometer({ ...sim, cabe: false, passo: false }); assert.equal(nao.pode, false); assert.equal(nao.acertar.length, 2);
});

test('os limites estão escritos: racismo, ajuda, álcool, fim do mundo e o que as fontes não dizem', () => {
  const historia = textos.historia.map(item => item.texto).join(' '), tudo = JSON.stringify([SALAS, textos]);
  assert.match(textos.aviso, /Racismo é crime/); assert.match(textos.aviso, /Disque 100/); assert.match(textos.aviso, /não precisa de álcool/); assert.match(textos.aviso, /substitui tratamento/);
  assert.match(historia, /nazismo/); assert.match(historia, /1973/); assert.match(historia, /Reconstrução/); assert.match(historia, /anos 1970/); assert.match(historia, /por cristãos/);
  // As nove virtudes dos anos 1970 são citadas só para dizer que não são antigas: a lista não aparece.
  assert.doesNotMatch(tudo, /autossuficiência|laboriosidade|Odinic|Odal|valknut|Folk Assembly/i); assert.match(lib.acharSala(SALAS, 'mundos').deOnde, /nenhum diz quais são/);
  for (const id of ['hel', 'baldr', 'dragao', 'pinheiro', 'fogo-e-mar']) assert.match(por[id].cuidado, /188/, id); assert.match(por.medida.cuidado, /CAPS AD/); assert.match(por.thor.cuidado, /190.*180/); assert.match(por.freyja.cuidado, /180/); assert.match(por['fogo-e-mar'].cuidado, /não previsão/); assert.match(por.noite.cuidado, /profissional/);
  assert.ok(textos.fontes.length >= 18 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
