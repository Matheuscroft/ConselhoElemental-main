import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// As práticas por elemento (ADR-031, seção 64; Matheus, 27/12/2026): cada uma num lugar só, sem mexer nos pontos.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/por-elemento'; export { PRATICAS_DO_ALTAR, elementosDaPratica } from './src/lib/altar/praticas'; export { MODELOS } from './src/lib/altar/modelos'; export { FEITICOS } from './src/lib/altar/feiticos'; export { PRATICAS_DO_SOPRO } from './src/lib/sopro/praticas'; export { LUTAS_POR_ELEMENTO } from './src/lib/altar/lutas';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, E = lib.ELEMENTOS_DO_ALTAR, ler = arquivo => readFileSync(arquivo, 'utf8'), altar = ler('src/pages/Altar.tsx'), tela = ler('src/components/altar/PorElemento.tsx');
const umaVez = (todos, catalogo, nome) => { assert.equal(new Set(todos).size, todos.length, `${nome}: repetido`); assert.deepEqual([...todos].sort(), catalogo.map(item => item.id).sort(), nome); };

test('toda prática, guia, ritual e feitiço mora num elemento só, sem sobrar nenhum', () => {
  assert.deepEqual(E.map(item => item.id), ['ar', 'fogo', 'agua', 'terra', 'centro']);
  umaVez([...E.flatMap(item => item.praticas.flatMap(cartao => cartao.pratica ?? [])), ...lib.SEM_ELEMENTO], lib.PRATICAS_DO_ALTAR, 'práticas');
  umaVez(E.flatMap(item => item.sopro), lib.PRATICAS_DO_SOPRO, 'Sopro'); umaVez(E.flatMap(item => item.rituais), lib.MODELOS, 'rituais'); umaVez(E.flatMap(item => item.feiticos), lib.FEITICOS, 'feitiços');
});

test('o que já era sobre um elemento nos pontos continua no mesmo elemento', () => {
  for (const pratica of lib.PRATICAS_DO_ALTAR) if (pratica.sobre?.length === 1) assert.equal(E.find(item => item.praticas.some(cartao => cartao.pratica === pratica.id)).id, pratica.sobre[0], pratica.id);
});

test('todo cartão tem desenho e abre, e onde os livros discordam está escrito', () => {
  for (const folha of E) {
    assert.ok(existsSync(`public/compendio/${folha.cena}.webp`), folha.cena); assert.ok(folha.adivinhar.length >= 2 && folha.lerMais.length === 3, folha.id);
    for (const cartao of [...folha.praticas, ...folha.adivinhar]) { assert.ok(existsSync(`public/compendio/${cartao.cena}.webp`), cartao.cena); assert.ok(cartao.uma && (cartao.pratica || (cartao.nome && cartao.para)), cartao.cena); }
    for (const { para } of [...folha.praticas, ...folha.adivinhar, ...folha.lerMais]) {
      if (!para) continue; const url = new URL(para, 'https://app'), [chave, valor] = [...url.searchParams.entries()][0];
      if (url.pathname === '/sopro') { assert.ok(lib.PRATICAS_DO_SOPRO.some(item => item.id === valor), para); continue; }
      assert.equal(url.pathname, '/altar'); assert.ok(altar.includes(`params.get('${chave}')`), para);
      if (valor && !['compendio', 'ponte'].includes(chave)) assert.ok(readdirSync('src/lib/altar/guias').some(nome => { const texto = ler(`src/lib/altar/guias/${nome}`); return texto.includes(`'${valor}'`); }), para);
    }
  }
  const toca = id => E.flatMap(item => item.praticas).find(cartao => cartao.pratica === id).toca;
  assert.match(toca('visualizacao'), /Ar/); assert.match(toca('nidra'), /Terra/); assert.match(toca('meditacao'), /som no Ar.*chama no Fogo.*Água.*Terra/); assert.match(toca('defumacao'), /Fogo.*Terra/);
});

test('só ajuda a achar: não muda os pontos, não guarda e fala simples', () => {
  assert.match(lib.COMO_SEPARAMOS.pontos, /continuam os mesmos/); assert.equal(lib.COMO_SEPARAMOS.regras.length, 3); assert.match(lib.COMO_SEPARAMOS.base, /divisão exata é do app/);
  assert.doesNotMatch(tela, /localStorage|addTask|getState/); assert.doesNotMatch(JSON.stringify([E, lib.COMO_SEPARAMOS]), /—|garant|cura /);
  assert.deepEqual(Object.keys(lib.LUTAS_POR_ELEMENTO).sort(), ['agua', 'ar', 'fogo', 'terra']); assert.ok(altar.includes("params.get('elemento')")); assert.ok(ler('src/components/altar/Explorar.tsx').includes('QuadroDosElementos'));
});
