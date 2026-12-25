import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página do Taoismo (ADR-031, seção 24; Matheus, 25/12/2026): o corpo como paisagem, os trigramas, os preceitos, os imortais e a história.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/taoismo'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { HEXAGRAMAS, NOME_DO_TRIGRAMA } from './src/lib/oraculo/runas-e-hexagramas';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDoTaoismo.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/taoismo/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 80_000, caminho); };
const leva = ({ para }) => { const url = new URL(para, 'https://app'), ficha = url.searchParams.get('compendio'); assert.ok(rotas.includes(`path="${url.pathname}"`), para); if (ficha) assert.ok(lib.FICHAS.some(item => item.id === ficha), para); };

test('são oito lugares, com cena, texto e três gestos que cabem num encargo', () => {
  assert.equal(lib.LUGARES.length, 8); cena('montanha');
  for (const lugar of lib.LUGARES) {
    cena(lugar.id); leva(lugar.atalho); assert.match(lugar.observe, /\?$/); assert.equal(lugar.gestos.length, 3);
    for (const gesto of lugar.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /\btao|yin|yang|\bqi\b|elixir|esp[íi]rit|energia|magia|ritual|altar/i); }
  }
});

test('os toques da montanha não se encostam na tela mais estreita', () => {
  for (const a of lib.LUGARES) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 95, a.id); for (const b of lib.LUGARES) if (a !== b) assert.ok(Math.hypot((a.x - b.x) * 2.88, (a.y - b.y) * 2.88 * 1120 / 960) >= 48, `${a.id} e ${b.id}`); }
});

test('os oito trigramas cobrem todas as linhas, batem com o Oráculo e ficam em oito direções nas duas ordens', () => {
  assert.equal(new Set(lib.TRIGRAMAS.map(item => item.linhas)).size, 8);
  for (const item of lib.TRIGRAMAS) { assert.equal(lib.NOME_DO_TRIGRAMA[item.linhas], item.nome); assert.equal(lib.trigramaDe([...item.linhas].map(linha => linha === '1')), item); }
  for (const ordem of ['antes', 'depois']) assert.deepEqual(lib.TRIGRAMAS.map(item => lib.anguloDoTrigrama(item, ordem)).sort((a, b) => a - b), [0, 45, 90, 135, 180, 225, 270, 315]);
  // Na ordem de Fuxi, cada um olha para o contrário: onde um tem linha inteira, o outro tem partida.
  for (const item of lib.TRIGRAMAS) { const oposto = lib.TRIGRAMAS.find(outro => lib.anguloDoTrigrama(outro, 'antes') === (lib.anguloDoTrigrama(item, 'antes') + 180) % 360); assert.equal(oposto.linhas, [...item.linhas].map(linha => linha === '1' ? '0' : '1').join('')); }
  assert.equal(lib.HEXAGRAMAS.length, 64);
});

test('o yang enche ao meio-dia e esvazia à meia-noite, e toda hora tem um nome', () => {
  assert.equal(Math.round(lib.partedeYang(12) * 100), 100); assert.equal(Math.round(lib.partedeYang(0) * 100), 0); assert.equal(Math.round(lib.partedeYang(6) * 100), 50); assert.equal(lib.partedeYang(24), lib.partedeYang(0));
  assert.equal(lib.momentoDoDia(12).nome, 'Yang cheio'); assert.equal(lib.momentoDoDia(23).nome, 'Yin cheio'); assert.equal(new Set(Array.from({ length: 24 }, (_, hora) => lib.momentoDoDia(hora).nome)).size, 6);
});

test('três tesouros, dez preceitos, oito imortais e cinco passos', () => {
  assert.equal(lib.TESOUROS.itens.length, 3); assert.equal(lib.PRECEITOS.itens.length, 10); assert.equal(lib.GERACAO.length, 5); assert.equal(new Set(lib.IMORTAIS.map(item => item.id)).size, 8);
  for (const item of lib.IMORTAIS) { cena(`imortal-${item.id}`); for (const campo of ['objeto', 'quem', 'lenda', 'ligadoA', 'naVida']) assert.ok(item[campo]?.length > 4, `${item.id}.${campo}`); }
});

test('as ligações e os rituais existem, e a ficha traz a página', () => {
  for (const item of [...lib.CONTAS, ...lib.PRATICAS_DO_TAO.itens]) if (item.atalho) leva(item.atalho);
  for (const { id, nome } of lib.PRATICAS_DO_TAO.modelos) assert.equal(lib.modeloPorId(id)?.nome, nome);
  for (const id of ['taoismo', 'alquimia-interna-neidan', 'talismas-taoistas-fulu']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para === '/altar?taoismo='), id);
});

test('os limites estão escritos: saúde, comida, veneno, rito reservado e fontes; nada é guardado', () => {
  const T = lib.TEXTOS_DO_TAOISMO, historia = T.historia.map(item => item.texto).join(' ');
  assert.match(T.mapa, /não anatomia.*médico/s); assert.match(lib.LUGARES.find(item => item.id === 'celeiro').cuidado, /não é dieta/); assert.match(historia, /mercúrio e arsênico/); assert.match(T.reservado, /sacerdotes ordenados.*sem ensinar/s); assert.match(historia, /Não se sabe se foi uma pessoa/);
  assert.ok(T.fontes.length >= 10 && T.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
