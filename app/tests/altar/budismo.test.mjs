import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página do Budismo (ADR-031, seção 23; Matheus, 25/12/2026): o jardim que se toca, as oito salas e "Antes de falar".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/budismo'; export * from './src/lib/altar/guias/samsara'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_JARDIM, tela = readFileSync('src/components/altar/PaginaDoBudismo.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/budismo/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const leva = para => { const url = new URL(para, 'https://app'); assert.ok(rotas.includes(`path="${url.pathname}"`), para); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são nove salas, com as contas da tradição, e cada cena tem desenho, texto e um nome que só ela usa', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { joias: 3, historia: 0, caminho: 8, preceitos: 5, meditar: 3, verdades: 4, obstaculos: 5, coracao: 4, roda: 25 });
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

test('a roda do samsara tem as contas da tradição, e o toque na pintura abre a cena que está debaixo do dedo', () => {
  assert.deepEqual(lib.ANEIS_DA_RODA.map(anel => [anel.id, anel.cenas.length]), [['veneno', 3], ['rumo', 2], ['mundo', 6], ['elo', 12], ['fora', 2]]);
  cena('roda-do-samsara'); assert.deepEqual(lib.ANEIS_DA_RODA.slice(1).map(anel => anel.de), lib.ANEIS_DA_RODA.slice(0, -1).map(anel => anel.ate));
  const desenho = readFileSync('scripts/desenhos/cenas-do-samsara.mjs', 'utf8');
  for (const anel of lib.ANEIS_DA_RODA) for (const [i, item] of anel.cenas.entries()) {
    const { x, y } = lib.lugarNaRoda(anel, i); assert.equal(lib.tocarNaRoda(x, y), item.id); assert.equal(lib.anelDaCena(item.id), anel); assert.ok(desenho.includes(`'${item.id}': quadroP`), item.id);
    // Na tela mais estreita (288 px de desenho), dois botões de 44 px não se cobrem.
    anel.cenas.slice(i + 1).forEach((outra, j) => { const b = lib.lugarNaRoda(anel, i + 1 + j); assert.ok(Math.hypot((x - b.x) * 2.88, (y - b.y) * 3.36) >= 44, `${item.id} e ${outra.id}`); });
  }
  assert.equal(lib.anelDaCena('roda'), undefined); assert.equal(lib.acharSala(SALAS, 'elo-sede').id, 'roda');
  assert.deepEqual(lib.SITUACOES_DA_RODA.map(item => item.cena), lib.ANEIS_DA_RODA[2].cenas.map(item => item.id));
});

test('a roda diz o que é leitura moderna, não culpa quem sofre e traz ajuda onde a dor aperta', () => {
  const roda = readFileSync('src/components/altar/RodaDoSamsara.tsx', 'utf8'), outras = lib.TEXTOS_DA_RODA.outras.map(item => item.texto).join(' ');
  assert.match(por['mundo-infernos'].cuidado, /188.*192/); assert.match(por['mundo-fantasmas'].cuidado, /CAPS/); assert.match(por['veneno-cobra'].cuidado, /190.*180/); assert.match(por['rumo-desce'].cuidado, /não serve para culpar/); assert.match(por['fora-yama'].linhas.join(' '), /Não é o diabo/);
  assert.match(lib.ANEIS_DA_RODA[2].deOnde, /leitura moderna/); for (const nome of ['atman', 'moksha', 'renúncia', 'graça']) assert.ok(outras.includes(nome), nome);
  for (const habito of lib.HABITOS_DA_RODA) { assert.equal(habito.passos.length, lib.PASSOS_DA_CORRENTE.length); assert.ok(habito.gesto.length <= lib.LIMITES.nome); }
  assert.ok(lib.TEXTOS_DA_RODA.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.doesNotMatch(roda, /localStorage|addAltar|registrar/);
  for (const palavra of ['samsara', 'bhavachakra']) assert.match(readFileSync('src/lib/altar/explorar.ts', 'utf8'), new RegExp(`id: 'budismo'.*${palavra}`));
});
