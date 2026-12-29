import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Jing, qi e shen na página do Taoismo (ADR-031, seção 65; Matheus, 27/12/2026).
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/tesouros-do-corpo'; export { TESOUROS } from './src/lib/altar/guias/taoismo'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { praticaDoSopro } from './src/lib/sopro/praticas';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, T = lib.TEXTOS_DOS_TESOUROS_DO_CORPO, tela = readFileSync('src/components/altar/TesourosDoCorpo.tsx', 'utf8'), pagina = readFileSync('src/components/altar/PaginaDoTaoismo.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');

test('são três, do denso ao fino, com cena, textos e gestos que cabem num encargo', () => {
  assert.deepEqual(lib.TESOUROS_DO_CORPO.map(item => item.id), ['jing', 'qi', 'shen']);
  for (const item of lib.TESOUROS_DO_CORPO) {
    const cena = `public/compendio/taoismo/cenas/tesouro-${item.id}.webp`; assert.ok(existsSync(cena) && statSync(cena).size > 3_000 && statSync(cena).size < 80_000, cena);
    assert.deepEqual(item.linhas.map(([nome]) => nome), ['A palavra', 'O que é', 'Onde fica', 'O que gasta', 'Hoje']); assert.match(item.observe, /\?$/); assert.equal(item.gestos.length, 3);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /\bjing\b|\bqi\b|\bshen\b|\btao|esp[íi]rit|energia|ritual|altar/i); }
    if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
    const url = new URL(item.atalho.para, 'https://app'), pratica = url.searchParams.get('pratica'); assert.ok(rotas.includes(`path="${url.pathname}"`), item.atalho.para); if (pratica) assert.ok(lib.praticaDoSopro(pratica), pratica);
  }
});

test('a lamparina só responde com as três respostas, e no empate vale a ordem óleo, chama e luz', () => {
  assert.equal(lib.oQueCuidar({}), undefined); assert.equal(lib.oQueCuidar({ jing: 0, qi: 2 }), undefined);
  assert.equal(lib.oQueCuidar({ jing: 2, qi: 2, shen: 2 }), 'acesa'); assert.equal(lib.oQueCuidar({ jing: 0, qi: 0, shen: 0 }), 'jing'); assert.equal(lib.oQueCuidar({ jing: 1, qi: 1, shen: 1 }), 'jing');
  assert.equal(lib.oQueCuidar({ jing: 2, qi: 1, shen: 1 }), 'qi'); assert.equal(lib.oQueCuidar({ jing: 1, qi: 1, shen: 0 }), 'shen'); assert.equal(lib.oQueCuidar({ jing: 1, qi: 0, shen: 0 }), 'qi');
  for (const id of ['jing', 'qi', 'shen', 'acesa']) assert.ok(lib.RESPOSTAS_DA_LAMPARINA[id].texto.length > 20);
});

test('o caminho tem o alicerce e os três passos, e a página não ensina a prática', () => {
  assert.deepEqual(lib.CAMINHO_DE_VOLTA.map(item => item.sinal), ['築基', '鍊精化氣', '鍊氣化神', '鍊神還虛']);
  assert.match(lib.CAMINHO_DE_VOLTA[0].texto, /contam só os três/); assert.match(T.mestre, /não ensina/);
});

test('os limites estão escritos: saúde, prova, sexo sem culpa, os outros tesouros e as fontes', () => {
  const duvidas = T.duvidas.map(item => item.texto).join(' ');
  assert.match(T.cuidado, /não mede saúde.*consulta.*188/s); assert.match(duvidas, /Nenhum aparelho mediu/); assert.match(duvidas, /sem prova\. Aqui ninguém precisa ter medo nem culpa/); assert.match(duvidas, /capítulo 67/); assert.match(duvidas, /Mudam de livro para livro/);
  assert.match(lib.TESOUROS.outros, /logo abaixo/); assert.match(T.imagem, /ideia do app/); assert.ok(T.fontes.length >= 8 && T.fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('a ficha da alquimia interna leva direto ao bloco, e nada é guardado nem vale pontos', () => {
  assert.ok(lib.FICHAS.find(item => item.id === 'alquimia-interna-neidan').ligacoes.some(item => item.para === '/altar?taoismo=jing'));
  assert.match(pagina, /aberta === 'jing'/); assert.match(pagina, /<TesourosDoCorpo aoUsar=\{setUsar\} \/>/); assert.match(tela, /id="taoismo-corpo"/);
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar|useAppStore/);
});
