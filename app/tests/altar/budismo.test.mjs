import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página do Budismo (ADR-031, seção 23; Matheus, 25/12/2026): o jardim que se toca, as oito salas e "Antes de falar".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/budismo'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_JARDIM, tela = readFileSync('src/components/altar/PaginaDoBudismo.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/budismo/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const leva = para => { const url = new URL(para, 'https://app'); assert.ok(rotas.includes(`path="${url.pathname}"`), para); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são oito salas, com as contas da tradição, e cada cena tem desenho, texto e um nome que só ela usa', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { joias: 3, historia: 0, caminho: 8, preceitos: 5, meditar: 3, verdades: 4, obstaculos: 5, coracao: 4 });
  const ids = [...SALAS, ...todas, ...lib.TEXTOS_DO_BUDISMO.escolas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['jardim', ...lib.TEXTOS_DO_BUDISMO.escolas.map(item => item.id)]) cena(id);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length >= 2 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  for (const sala of SALAS) assert.equal(lib.acharSala(SALAS, sala.id), sala); assert.equal(lib.acharSala(SALAS, ''), undefined);
  assert.deepEqual(['Sabedoria.', 'Ética.', 'Treino da mente.'].map(grupo => lib.acharSala(SALAS, 'caminho').cenas.filter(item => item.linhas.some(linha => linha[1] === grupo)).length), [2, 3, 3]);
  for (const id of ['budismo', 'budismo-zen-vipassana-metta', 'vajrayana']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para.startsWith('/altar?budismo=')), id);
});

test('os toques do jardim não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a fé de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /bud[ai]|d?h?arma|sanga|nirvana|metta|karuna|mudita|preceito|medita|templo|ritual|altar/i); }
    if (item.atalho) leva(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const id of ['sentar-e-voltar', 'desejar-o-bem']) { assert.ok(lib.modeloPorId(id).passos.length >= 5); assert.ok(tela.includes(`modelo=${id}`), id); }
  assert.deepEqual(lib.SITUACOES_DO_BUDISMO.map(item => item.cena), lib.acharSala(SALAS, 'obstaculos').cenas.map(item => item.id));
});

test('"Antes de falar" só responde com as cinco, e diz o que acertar', () => {
  const sim = Object.fromEntries(lib.ANTES_DE_FALAR.map(item => [item.id, true]));
  assert.equal(lib.ANTES_DE_FALAR.length, 5); assert.equal(lib.possoFalar({}), undefined); assert.equal(lib.possoFalar({ ...sim, util: undefined }), undefined);
  assert.deepEqual(lib.possoFalar(sim), { pode: true, acertar: [] });
  assert.deepEqual(lib.possoFalar({ ...sim, hora: false, verdade: false }), { pode: false, acertar: [lib.ANTES_DE_FALAR[0].falta, lib.ANTES_DE_FALAR[1].falta] });
});

test('os limites estão escritos: ajuda, dependência, abuso, meditação e a história sem mito', () => {
  const textos = lib.TEXTOS_DO_BUDISMO, historia = textos.historia.map(item => item.texto).join(' ');
  assert.match(por.dor.cuidado, /190.*180.*188/); assert.match(por['mente-clara'].cuidado, /CAPS/); assert.match(por.sanga.cuidado, /abusaram/); assert.match(por.torpor.cuidado, /profissional/); assert.match(por.compaixao.cuidado, /violência/);
  assert.match(textos.aviso, /não substitui tratamento/); assert.match(por.buda.linhas.join(' '), /Não é um deus criador/); assert.match(historia, /narrativa escrita muito depois/); assert.match(historia, /Budai/); assert.match(textos.escolas[2].texto, /iniciação/);
  assert.ok(textos.fontes.length >= 18 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
