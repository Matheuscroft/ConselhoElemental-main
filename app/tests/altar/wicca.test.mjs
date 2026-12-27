import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Wicca (ADR-031, seção 19; Matheus, 24/12/2026): o altar que se toca, as cinco faces, o círculo, a Rede, as linhas e a história.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/wicca'; export { modeloPorId } from './src/lib/altar/modelos'; export { FEITICOS } from './src/lib/altar/feiticos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDaWicca.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = (id, limite = 80_000) => { const caminho = `public/compendio/wicca/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < limite, caminho); };
const leva = ({ para }) => {
  const url = new URL(para, 'https://app'); assert.ok(rotas.includes(`path="${url.pathname}"`), para);
  const livro = url.searchParams.get('livro'), modelo = url.searchParams.get('modelo'); if (livro) assert.ok(lib.FEITICOS.some(item => item.id === livro), para); if (modelo) assert.ok(lib.modeloPorId(modelo), para);
};

test('o altar tem oito peças, cada uma com cena e texto completo, e as faces são cinco', () => {
  assert.equal(new Set(lib.PECAS_DO_ALTAR.map(peca => peca.id)).size, 8); assert.equal(new Set(lib.FACES.map(face => face.id)).size, 5);
  cena('altar', 100_000); cena('circulo');
  for (const peca of lib.PECAS_DO_ALTAR) { cena(peca.id); for (const campo of ['tema', 'oQueE', 'noRito', 'semTer', 'naVida', 'deOnde']) assert.ok(peca[campo]?.length > 5, `${peca.id}.${campo}`); }
  for (const face of lib.FACES) { cena(face.id); for (const campo of ['tema', 'oQueE', 'naVida', 'quando']) assert.ok(face[campo]?.length > 5, `${face.id}.${campo}`); }
  assert.ok(lib.FICHAS.find(item => item.id === 'wicca')?.ligacoes.some(item => item.para === '/altar?wicca='));
});

test('os toques do altar não se encostam na tela mais estreita', () => {
  const largura = 288, altura = largura * 1120 / 960;
  for (const a of lib.PECAS_DO_ALTAR) {
    assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id);
    for (const b of lib.PECAS_DO_ALTAR) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * largura >= 48 || Math.abs(a.y - b.y) / 100 * altura >= 48, `${a.id} e ${b.id}`);
  }
});

test('o gesto cabe num encargo e não conta que veio do Altar; todo atalho leva a algo que existe', () => {
  for (const item of [...lib.PECAS_DO_ALTAR, ...lib.FACES]) {
    assert.equal(item.gestos.length, 3); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /wicc|brux|magia|ritual|feiti|altar|deus|esb[áa]|sab[áa]/i); }
    if (item.atalho) leva(item.atalho);
  }
  for (const item of [...lib.REDE.casos, ...lib.COMECO.itens]) if (item.atalho) leva(item.atalho);
  for (const modelo of [lib.CIRCULO.modelo, lib.REDE.modelo]) assert.ok(lib.modeloPorId(modelo), modelo);
  for (const linha of lib.LINHAS) if (linha.ficha) assert.ok(lib.FICHAS.some(item => item.id === linha.ficha), linha.ficha);
});

test('o círculo troca Fogo e Terra de lado no Sul, e cada hemisfério tem os quatro elementos', () => {
  for (const hemisferio of ['norte', 'sul']) assert.deepEqual(lib.LADOS.map(lado => lado[hemisferio]).sort(), ['agua', 'ar', 'fogo', 'terra']);
  const em = (lado, hemisferio) => lib.LADOS.find(item => item.id === lado)[hemisferio];
  assert.equal(em('norte', 'sul'), 'fogo'); assert.equal(em('sul', 'sul'), 'terra'); assert.equal(em('sul', 'norte'), 'fogo'); assert.equal(em('leste', 'sul'), em('leste', 'norte'));
  assert.match(lib.CIRCULO.giro.south, /anti-horário/); assert.equal(lib.CIRCULO.passos.length, 7); assert.equal(lib.modeloPorId(lib.CIRCULO.modelo).passos.length, 7);
});

test('os limites estão escritos: fogo, lâmina, remédio, consentimento, grupos e a história sem mito', () => {
  const por = Object.fromEntries(lib.PECAS_DO_ALTAR.map(peca => [peca.id, peca]));
  assert.match(por.caldeirao.cuidado, /intoxica/); assert.match(por.athame.cuidado, /longe de crianças/); assert.match(por.calice.cuidado, /álcool/); assert.match(por.velas.cuidado, /não fica sozinha/);
  const casos = lib.REDE.casos.map(caso => caso.texto).join(' '); assert.match(casos, /nunca substitui/); assert.match(casos, /190.*180/s); assert.match(casos, /vontade dela/);
  assert.match(lib.COMECO.grupo, /Ninguém é obrigado/); assert.match(lib.COMECO.grupo, /Menor de idade/);
  const historia = lib.TEXTOS_DA_WICCA.historia.map(item => item.texto).join(' '); assert.match(historia, /ninguém achou prova/); assert.match(historia, /não faz parte da Wicca/);
  assert.ok(lib.TEXTOS_DA_WICCA.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});

test('a força se junta, se dirige e se devolve, com os quatro elementos e o fogo longe da erva', () => {
  assert.deepEqual(lib.FORCA.passos.map(passo => passo.nome), ['Juntar', 'Dirigir', 'Devolver']); assert.deepEqual(lib.FORCA.elementos.map(item => item.id).sort(), ['agua', 'ar', 'fogo', 'terra']);
  for (const item of lib.FORCA.elementos) assert.ok(existsSync(`public/compendio/elemental/cenas/${item.cena}.webp`), item.cena);
  assert.match(lib.FORCA.elementos.find(item => item.id === 'fogo').gesto, /sem chegar perto/); assert.match(lib.FORCA.deOnde, /jeito moderno/); assert.ok(tela.includes('aberta === FORCA.id'));
});
