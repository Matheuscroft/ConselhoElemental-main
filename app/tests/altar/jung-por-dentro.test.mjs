import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Jung e o inconsciente por dentro (ADR-031, seção 55): os lugares da ilha, o jogo das palavras, o círculo, os desenhos, os cuidados e as ligações com as Sombras.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/jung'; export { acharSala } from './src/lib/altar/guias/salas'; export { SALAS_DOS_SONHOS } from './src/lib/altar/guias/sonhos'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DE_JUNG, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id), daSala = id => salas.find(sala => sala.id === id).cenas.map(item => item.id);
const tudo = JSON.stringify([salas, lib.QUE_NO, lib.O_QUE_IRRITA, lib.TEXTOS_DE_JUNG]), pagina = readFileSync('src/components/altar/PaginaDeJung.tsx', 'utf8');

test('são onze lugares, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { farol: 5, teatro: 4, mata: 6, jeitos: 6, nos: 6, par: 4, fundo: 8, mergulho: 6, perola: 6, verdade: 7, estante: 0 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena conta, explica, dá um exemplo de hoje, uma pergunta e três gestos', () => {
  for (const item of cenas) {
    assert.equal(item.linhas.length, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id);
  }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('os gestos cabem num encargo e não levam o assunto da página', () => {
  for (const gesto of cenas.flatMap(item => item.gestos)) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /jung|inconsciente|sombra|arqu[eé]tipo|persona\b|ritual|magia|\bdeus\b|espírito|terapia/i, gesto); }
});

test('cada frase leva a um nó, e o que irrita vira pergunta', () => {
  assert.deepEqual([...lib.QUE_NO.map(item => item.cena)].sort(), [...daSala('nos')].sort());
  assert.equal(new Set(lib.O_QUE_IRRITA.map(item => item.id)).size, 8); assert.ok(lib.O_QUE_IRRITA.every(item => /\?$/.test(item.pergunta) && item.dom));
});

test('o jogo das palavras compara a pessoa com ela mesma, mostra no máximo três e não inventa', () => {
  const nomes = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  assert.deepEqual(lib.asQueDemoraram([1000, 1000, 1100, 900, 3000, 1000, 1700, 1000], nomes), ['e', 'g']);
  assert.deepEqual(lib.asQueDemoraram([1000, 1010, 990, 1000, 1020], nomes), []); assert.deepEqual(lib.asQueDemoraram([1000, 9000], nomes), []);
  assert.equal(lib.asQueDemoraram([1, 1, 1, 1, 1, 5, 6, 7, 8].slice(0, 8).concat(1, 1), [...nomes, 'i', 'j']).length, 3);
  assert.equal(new Set(lib.PALAVRAS_DO_JOGO).size, 20);
});

test('o traço se repete em roda, com e sem espelho', () => {
  assert.equal(lib.emRoda([[10, 5], [20, 8]], 8).length, 16); assert.equal(lib.emRoda([[10, 5], [20, 8]], 6, false).length, 6);
  const [primeiro, espelho] = lib.emRoda([[10, 5], [20, 8]], 4); assert.equal(primeiro, 'M10.0 5.0L20.0 8.0'); assert.equal(espelho, 'M10.0 -5.0L20.0 -8.0');
});

test('diz que é psicologia, o que não se provou, o que não é dele e o que ele errou', () => {
  assert.match(lib.TEXTOS_DE_JUNG.abertura, /psicologia, e não religião/); assert.match(JSON.stringify(cena('o-mar')), /Não há prova aceita/); assert.match(JSON.stringify(cena('doze')), /Não é de Jung/);
  assert.match(JSON.stringify(cena('o-que-errou')), /nazistas/); assert.match(JSON.stringify(cena('o-que-errou')), /racismo/); assert.match(JSON.stringify(cena('sabina')), /abuso de confiança/); assert.match(JSON.stringify(cena('hoje-se-discute')), /preconceito/);
});

test('nada promete, manda ou diz quem a pessoa é, e o que pede ajuda aparece como tal', () => {
  assert.doesNotMatch(tudo, /garant|você deve\b|—|seu tipo é|você é um/i);
  assert.match(lib.TEXTOS_DE_JUNG.aviso, /não dá diagnóstico/); assert.match(lib.TEXTOS_DE_JUNG.aviso, /188/); assert.match(cena('imaginar-acordado').cuidado, /profissional/); assert.match(cena('descida').cuidado, /188/); assert.match(cena('o-dedo').cuidado, /proteção/);
  const fontes = lib.TEXTOS_DE_JUNG.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('cada cena tem desenho, e a ilha e a cabana também', () => {
  for (const id of ['ilha', 'estante', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/jung/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 130_000, `${caminho}: ${peso}`); }
  assert.ok(existsSync('public/compendio/capas/jung.webp'));
});

test('no celular, dá para tocar em cada lugar da ilha sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('a página não guarda nada nem dá pontos', () => {
  assert.doesNotMatch(pagina, /useAppStore|getState|localStorage|\bxp\b|prana/i);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DE_JUNG) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 5, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  for (const { id, modelo } of cenas) if (modelo) assert.ok(lib.MODELOS.some(item => item.id === modelo), id);
  assert.ok(lib.DESTINOS.some(item => item.id === 'jung')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.jung))); assert.ok(lib.PORTAS.find(porta => porta.id === 'moderna').paginas.includes('jung'));
  assert.match(readFileSync('src/components/altar/Sombras.tsx', 'utf8'), /to="\/altar\?jung=mata"/); assert.match(readFileSync('src/components/altar/PaginaDosSonhos.tsx', 'utf8'), /to="\/altar\?jung="/);
  const app = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
  for (const { atalho } of cenas) if (atalho) { const [rota, resto = ''] = atalho.para.split('?'); assert.ok(app.includes(`path="${rota}"`), atalho.para); const q = new URLSearchParams(resto); if (q.has('sonhos')) assert.ok(lib.acharSala(lib.SALAS_DOS_SONHOS, q.get('sonhos')), atalho.para); if (rota === '/altar') assert.ok(altar.includes(`params.get('${[...q.keys()][0]}')`), atalho.para); }
});
