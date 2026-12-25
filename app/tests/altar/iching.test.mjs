import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página do I Ching (ADR-031, seção 28; Matheus, 25/12/2026): os 64 hexagramas, as linhas que mudam, os parentes, como perguntar e a história.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/iching'; export { FICHAS_DO_ICHING } from './src/lib/altar/guias/iching-fichas'; export { TRIGRAMAS, CONTAS } from './src/lib/altar/guias/taoismo'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { HEXAGRAMAS, hexagramaDe } from './src/lib/oraculo/runas-e-hexagramas'; export { jogarMoedas, lerLinhas } from './src/lib/oraculo/outras-artes';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDoIChing.tsx', 'utf8'), ficha = readFileSync('src/components/altar/Hexagrama.tsx', 'utf8'), oraculo = readFileSync('src/components/oraculo/OutrasArtes.tsx', 'utf8');
const numeros = Array.from({ length: 64 }, (_, i) => i + 1);

test('são 64 fichas inteiras, com pergunta e gestos que cabem num encargo sem contar de onde vêm', () => {
  assert.equal(lib.FICHAS_DO_ICHING.length, 64);
  for (const numero of numeros) {
    const item = lib.fichaDe(numero);
    for (const campo of ['imagem', 'conselho', 'ideia', 'naVida']) assert.ok(item[campo].length >= 20 && item[campo].length <= 170, `${numero}.${campo}: ${item[campo].length}`);
    assert.match(item.observe, /\?$/, String(numero)); assert.equal(item.gestos.length, 2, String(numero));
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /i ching|hexagrama|trigrama|\btao\b|yin|yang|or[áa]culo|magia|ritual|altar|energia vital/i); }
  }
  assert.equal(new Set(lib.FICHAS_DO_ICHING.flatMap(item => item.gestos)).size, 128); assert.equal(new Set(lib.FICHAS_DO_ICHING.map(item => item.observe)).size, 64);
});

test('a imagem de cada ficha fala dos dois trigramas que formam o hexagrama', () => {
  // Nas imagens antigas, a Água também é nuvem e chuva; o Fogo, luz, Sol e relâmpago; o Vento, árvore e madeira.
  const PALAVRAS = { ceu: /c[ée]u|\bele gira/i, terra: /terra/i, trovao: /trov[ãa]o/i, agua: /[áa]gua|nuve|nascente|chuva/i, fogo: /fogo|luz|claridade|Sol|rel[âa]mpago/i, vento: /vento|[áa]rvore|madeira/i, lago: /lago/i, montanha: /montanha/i };
  for (const numero of numeros) { const { cima, baixo } = lib.trigramasDe(numero), { imagem } = lib.fichaDe(numero); for (const lado of [cima, baixo]) assert.match(imagem, PALAVRAS[lado.id], `${numero}: ${lado.nome}`); }
});

test('número e linhas vão e voltam, e o quadro mostra os 64 uma vez em cada ordem', () => {
  for (const numero of numeros) assert.equal(lib.hexagramaDe(lib.linhasDe(numero)).numero, numero);
  for (const { id } of lib.ORDENS_DOS_HEXAGRAMAS) assert.deepEqual([...lib.quadroDe(id)].sort((a, b) => a - b), numeros);
  const quadro = lib.quadroDe('trigramas'); quadro.forEach((numero, i) => { const { cima, baixo } = lib.trigramasDe(numero); assert.equal(cima, lib.TRIGRAMAS[i % 8]); assert.equal(baixo, lib.TRIGRAMAS[Math.floor(i / 8)]); });
  assert.equal(lib.hexagramaPorNumero('24').nome, 'Retorno'); for (const ruim of ['', '0', '65', 'abc', '1.5']) assert.equal(lib.hexagramaPorNumero(ruim), undefined, ruim);
});

test('na ordem do livro, o par é o virado ou, nos oito que não viram, o contrário', () => {
  const parente = (numero, id) => lib.parentesDe(numero).find(item => item.id === id).numero, iguais = numeros.filter(numero => parente(numero, 'virado') === numero);
  assert.deepEqual(iguais, [1, 2, 27, 28, 29, 30, 61, 62]);
  for (let numero = 1; numero < 64; numero += 2) assert.equal(iguais.includes(numero) ? parente(numero, 'contrario') : parente(numero, 'virado'), numero + 1);
  for (const numero of numeros) assert.equal(parente(parente(numero, 'contrario'), 'contrario'), numero);
  assert.equal(new Set(numeros.map(numero => parente(numero, 'dentro'))).size, 16); assert.equal(parente(24, 'dentro'), 2);
});

test('as linhas que mudam batem com a leitura do Oráculo', () => {
  assert.equal(lib.mudar(24, [0]), 2); assert.equal(lib.mudar(24, []), 24); assert.equal(lib.mudar(1, [0, 1, 2, 3, 4, 5]), 2);
  for (let vez = 0; vez < 200; vez++) { const linhas = lib.jogarMoedas(), leitura = lib.lerLinhas(linhas); assert.equal(lib.mudar(leitura.hexagrama.numero, leitura.mutaveis.map(lugar => lugar - 1)), (leitura.seguinte ?? leitura.hexagrama).numero); }
});

test('as chances somam 16, e a das moedas sai da própria conta', () => {
  for (const jeito of ['moedas', 'varetas']) assert.equal(lib.TIPOS_DE_LINHA.reduce((soma, tipo) => soma + tipo[jeito], 0), 16);
  const contas = {}; for (let i = 0; i < 8; i++) { const valor = [0, 1, 2].reduce((soma, bit) => soma + 2 + (i >> bit & 1), 0); contas[valor] = (contas[valor] ?? 0) + 2; }
  for (const tipo of lib.TIPOS_DE_LINHA) assert.equal(tipo.moedas, contas[tipo.valor], tipo.nome);
  assert.deepEqual(lib.TIPOS_DE_LINHA.map(tipo => tipo.varetas), [5, 7, 3, 1]);
});

test('cada trigrama tem as suas duas pinturas, leves, e o quadro tem as miniaturas', () => {
  for (const nome of [...lib.TRIGRAMAS.flatMap(item => [`cima-${item.id}`, `baixo-${item.id}`]), 'quadro']) { const caminho = `public/compendio/iching/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 60_000, caminho); }
});

test('a página se acha pelos caminhos, pelo Taoismo e pelo Oráculo, que abre a ficha sem perder a consulta', () => {
  assert.match(readFileSync('src/components/altar/Caminhos.tsx', 'utf8'), /nome: 'I Ching'.*\/altar\?iching=/); assert.match(readFileSync('src/pages/Altar.tsx', 'utf8'), /iching !== null.*PaginaDoIChing/);
  assert.equal(lib.CONTAS.find(item => item.numero === '64').atalho.para, '/altar?iching='); assert.ok(lib.FICHAS.find(item => item.id === 'taoismo').ligacoes.some(item => item.para === '/altar?iching='));
  assert.match(oraculo, /<FolhaDoHexagrama numeros=/); assert.match(oraculo, /to="\/altar\?iching="/); assert.match(tela, /\/oraculo\?arte=iching/);
  assert.doesNotMatch(ficha, /<Link/, 'dentro da folha não há saída que apague a consulta aberta');
});

test('os limites estão escritos: não prevê, não decide por ninguém, e a dor tem telefone; nada é guardado', () => {
  const historia = lib.TEXTOS_DO_ICHING.historia.map(item => item.texto).join(' ');
  assert.match(historia, /Não há prova disso/); assert.match(historia, /não aceitam essa autoria/); assert.match(lib.COMO_PERGUNTAR.cuidado, /saúde, remédio, dinheiro, justiça ou a vida de outra pessoa/);
  for (const numero of [29, 36, 47]) assert.match(lib.fichaDe(numero).cuidado, /188/); assert.match(lib.fichaDe(33).cuidado, /180.*190/); assert.match(lib.fichaDe(27).cuidado, /não há dieta nem jejum/);
  assert.ok(lib.TEXTOS_DO_ICHING.fontes.length >= 6 && lib.TEXTOS_DO_ICHING.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(tela + ficha, /localStorage|addAltar|registrar/);
});
