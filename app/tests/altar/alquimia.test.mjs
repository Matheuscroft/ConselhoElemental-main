import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Alquimia (ADR-031, seção 20; Matheus, 24/12/2026): o laboratório que se toca, as nove salas e "Em que fase estou?".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/alquimia'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDaAlquimia.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const imagem = (caminho, limite) => assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < limite, caminho);
const cena = id => imagem(`public/compendio/alquimia/cenas/${id}.webp`, 100_000);
const leva = para => { const url = new URL(para, 'https://app'), caminho = url.pathname.replace(/^\/pilares\/.+/, '/pilares/:elementId'); assert.ok(rotas.includes(`path="${caminho}"`), para); const modelo = url.searchParams.get('modelo'); if (modelo) assert.ok(lib.modeloPorId(modelo), para); };
const todas = lib.SALAS.flatMap(sala => sala.cenas);

test('são nove salas, e cada cena tem desenho, texto e um nome que só ela usa', () => {
  assert.deepEqual(Object.fromEntries(lib.SALAS.map(sala => [sala.id, sala.cenas.length])), { fases: 4, metais: 7, operacoes: 7, principios: 3, elementos: 0, simbolos: 5, espagiria: 0, 'em-casa': 0, historia: 0 });
  const ids = [...lib.SALAS, ...todas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  cena('laboratorio'); cena('elementos'); for (const vaso of lib.VASOS) imagem(`public/compendio/alquimia/${vaso.desenho}.webp`, 40_000);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length >= 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.equal(lib.salaDe(item.id).cenas.includes(item), true); }
  for (const sala of lib.SALAS) assert.equal(lib.salaDe(sala.id), sala); assert.equal(lib.salaDe(''), undefined); assert.equal(lib.salaDe('casa-pao').id, 'em-casa');
  assert.ok(lib.FICHAS.find(item => item.id === 'alquimia-ocidental')?.ligacoes.some(item => item.para === '/altar?alquimia='));
});

test('os toques do laboratório e da roda não se encostam na tela mais estreita', () => {
  for (const [itens, altura] of [[lib.SALAS, 288 * 1120 / 960], [lib.ELEMENTOS_DA_ALQUIMIA, 260]]) { const largura = altura === 260 ? 260 : 288; for (const a of itens) {
    assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id);
    for (const b of itens) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * largura >= 48 || Math.abs(a.y - b.y) / 100 * altura >= 48, `${a.id} e ${b.id}`);
  } }
});

test('o gesto cabe num encargo e não conta que veio do Altar; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /alqu[ií]|nigredo|albedo|magia|ritual|feiti|altar|merc[úu]rio|pedra filos/i); }
    if (item.atalho) leva(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const item of lib.ELEMENTOS_DA_ALQUIMIA) leva(item.para);
  assert.equal(lib.modeloPorId(lib.TEXTOS_DA_ALQUIMIA.modelo).passos.length, 6);
  assert.deepEqual(lib.SITUACOES_DA_ALQUIMIA.map(item => item.cena), lib.salaPorId('operacoes').cenas.map(item => item.id));
});

test('cada dia tem o seu metal, e a fase mais marcada ganha, sem pular etapa no empate', () => {
  // 27/12/2026 é domingo.
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(n => lib.metalDoDia(new Date(2026, 11, 27 + n, 12)).id), ['ouro', 'prata', 'ferro', 'mercurio', 'estanho', 'cobre', 'chumbo']);
  assert.deepEqual([[0, 0, 3], [1, 1, 2], [3, 2, 2], [3, 3, 0]].map(lib.emQueFase), ['nigredo', 'albedo', 'citrinitas', 'rubedo']);
  assert.equal(lib.emQueFase([3, 1, 2]), 'albedo');
});

test('os limites estão escritos: veneno, cura, ajuda, leitura moderna e a história sem mito', () => {
  const por = Object.fromEntries(todas.map(item => [item.id, item])), historia = lib.TEXTOS_DA_ALQUIMIA.historia.map(item => item.texto).join(' ');
  assert.match(por.nigredo.cuidado, /188/); assert.match(por.mercurio.cuidado, /tóxico/); assert.match(por.chumbo.cuidado, /crianças/); assert.match(por.pedra.cuidado, /Nenhum elixir cura/); assert.match(lib.TEXTOS_DA_ALQUIMIA.aviso, /Não tente/);
  assert.match(historia, /Ninguém provou/); assert.match(historia, /leitura moderna/); assert.match(lib.salaPorId('operacoes').deOnde, /Não existe lista única/); assert.match(por['rei-e-rainha'].linhas.join(' '), /Não é sobre homem e mulher/);
  assert.ok(lib.TEXTOS_DA_ALQUIMIA.fontes.length >= 15 && lib.TEXTOS_DA_ALQUIMIA.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
