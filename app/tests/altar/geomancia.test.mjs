import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A geomancia por dentro (ADR-031, seção 43): as dezesseis figuras, a conta do escudo, a leitura na hora e o que vai para o Oráculo.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/geomancia'; export * from './src/lib/oraculo/figuras-da-terra'; export { ARTES, montarConsulta, lerConsultas, resumoDaConsulta } from './src/lib/oraculo/outras-artes'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor)), porId = id => lib.figuraPorId(id), codigo = id => porId(id).codigo;
const semente = inicio => { let n = inicio; return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return (n ^ (n >>> 13)) >>> 0; }; };
const tudo = JSON.stringify([lib.FIGURAS, lib.FIGURAS.map(lib.fichaDaFigura), lib.COMO_PERGUNTAR_A_TERRA, lib.PARENTES_DA_GEOMANCIA, lib.TEXTOS_DA_GEOMANCIA, lib.LUGARES_DO_ESCUDO]);
const pagina = readFileSync('src/components/altar/PaginaDaGeomancia.tsx', 'utf8'), pecas = readFileSync('src/components/altar/Geomancia.tsx', 'utf8'), oraculo = readFileSync('src/components/oraculo/OutrasArtes.tsx', 'utf8');

test('são as dezesseis, sem faltar nem repetir, cada uma com ficha e desenho', () => {
  assert.equal(new Set(lib.FIGURAS.map(item => item.codigo)).size, 16);
  assert.ok(lib.FIGURAS.every(item => /^[12]{4}$/.test(item.codigo)));
  assert.equal(new Set(lib.FIGURAS.flatMap(item => [item.id, item.nome, item.latim])).size, 48);
  for (const figura of lib.FIGURAS) {
    const ficha = lib.fichaDaFigura(figura);
    assert.ok(ficha.imagem && ficha.diz && ficha.naVida && ficha.boaPara && ficha.planeta, figura.id); assert.match(ficha.observe, /\?$/, figura.id);
    assert.equal(ficha.gestos.length, 3, figura.id);
  }
  assert.equal(new Set(lib.FIGURAS.map(item => lib.fichaDaFigura(item).observe)).size, 16);
});

test('os pares da tradição batem com os pontos', () => {
  for (const [a, b] of [['menino', 'menina'], ['branco', 'vermelho'], ['alegria', 'tristeza'], ['entrada', 'saida'], ['fortuna-maior', 'fortuna-menor'], ['ganho', 'perda']]) assert.equal(lib.virar(codigo(a)), codigo(b), a);
  for (const [a, b] of [['caminho', 'povo'], ['menino', 'branco'], ['menina', 'vermelho'], ['ganho', 'perda'], ['prisao', 'uniao'], ['entrada', 'alegria'], ['saida', 'tristeza']]) assert.equal(lib.trocar(codigo(a)), codigo(b), a);
  for (const id of ['caminho', 'povo', 'prisao', 'uniao']) assert.equal(lib.virar(codigo(id)), codigo(id), id);
  assert.deepEqual(lib.FIGURAS.filter(item => lib.fichaDaFigura(item).fica).map(item => item.latim).sort(), ['Acquisitio', 'Albus', 'Caput Draconis', 'Carcer', 'Fortuna Major', 'Populus', 'Puella', 'Tristitia']);
});

test('a conta: o Povo não muda nada, o Caminho troca tudo, e uma figura com ela mesma dá o Povo', () => {
  for (const figura of lib.FIGURAS) {
    assert.equal(lib.juntar(figura.codigo, codigo('povo')), figura.codigo); assert.equal(lib.juntar(figura.codigo, codigo('caminho')), lib.trocar(figura.codigo)); assert.equal(lib.juntar(figura.codigo, figura.codigo), codigo('povo'));
  }
  assert.deepEqual([12, 13, 7].map(lib.sobra), ['2', '1', '1']);
  assert.equal(lib.FIGURAS.reduce((soma, item) => soma + lib.pontosDe(item.codigo), 0), 96);
});

test('o escudo da fonte: Via, Acquisitio, Conjunctio e Laetitia têm Amissio como reconciliador', () => {
  const escudo = lib.escudoDe(['caminho', 'ganho', 'uniao', 'alegria'].map(codigo));
  assert.equal(lib.figuraPorCodigo(escudo.reconciliador).latim, 'Amissio');
  assert.deepEqual(plain(escudo.filhas), ['1221', '1112', '1212', '1122']);
  assert.deepEqual([escudo.maes.length, escudo.filhas.length, escudo.netas.length, escudo.testemunhas.length], [4, 4, 4, 2]);
});

test('em todos os 65.536 escudos, o juiz tem conta par e é uma das oito', () => {
  const juizes = new Set(), codigos = lib.FIGURAS.map(item => item.codigo);
  for (const a of codigos) for (const b of codigos) for (const c of codigos) for (const d of codigos) juizes.add(lib.escudoDe([a, b, c, d]).juiz);
  assert.deepEqual([...juizes].map(item => lib.figuraPorCodigo(item).nome).sort(), ['Caminho', 'Fortuna maior', 'Fortuna menor', 'Ganho', 'Perda', 'Povo', 'Prisão', 'União']);
  for (const item of juizes) { assert.equal(lib.pontosDe(item) % 2, 0); assert.ok(lib.TEXTOS_DA_GEOMANCIA.oito.includes(lib.figuraPorCodigo(item).nome)); }
});

test('"Riscar por mim" dá as dezesseis com a mesma chance', () => {
  const acaso = semente(11), conta = {};
  for (let i = 0; i < 16000; i++) { const pontos = lib.riscarPontos(acaso); assert.ok(pontos.length === 4 && pontos.every(n => n >= 6 && n <= 17)); const saiu = pontos.map(lib.sobra).join(''); conta[saiu] = (conta[saiu] ?? 0) + 1; }
  assert.equal(Object.keys(conta).length, 16); for (const [saiu, vezes] of Object.entries(conta)) assert.ok(Math.abs(vezes / 16000 - 1 / 16) < .012, `${saiu}: ${vezes}`);
});

test('os gestos cabem num encargo e não levam crença', () => {
  for (const gesto of [...lib.FIGURAS.flatMap(item => lib.fichaDaFigura(item).gestos), ...lib.PARENTES_DA_GEOMANCIA.cenas.flatMap(item => item.gestos)]) {
    assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /geomanc|figura|oráculo|ritual|magia|deus|espírito|sagrad|feiti/i, gesto);
  }
});

test('nada prevê, promete ou manda; a saúde e as religiões vivas estão cuidadas', () => {
  assert.doesNotMatch(tudo, /vai acontecer|garant|destino|\bsorte\b|\bazar\b|\bcura\b|você deve|—/i);
  assert.match(lib.COMO_PERGUNTAR_A_TERRA.cuidado, /saúde.*dinheiro/); assert.match(lib.fichaDaFigura(porId('tristeza')).cuidado, /188/);
  const parente = id => lib.PARENTES_DA_GEOMANCIA.cenas.find(item => item.id === id);
  assert.match(parente('ifa').cuidado, /iniciação.*não servem para ler Ifá/); assert.match(parente('sikidy').cuidado, /vivo/); assert.match(parente('areia').cuidado, /proíba/);
  assert.match(lib.TEXTOS_DA_GEOMANCIA.deOnde, /rascunho, à espera de Matheus/);
  assert.ok(lib.TEXTOS_DA_GEOMANCIA.fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('cada cena tem desenho, e a bandeja também', () => {
  for (const url of [...lib.FIGURAS.map(item => lib.desenhoDaFigura(item.id)), ...lib.PARENTES_DA_GEOMANCIA.cenas.map(item => lib.desenhoDoParente(item.id)), lib.desenhoDaFigura('bandeja')]) { const caminho = `public${url}`; assert.ok(existsSync(caminho) && statSync(caminho).size > 5_000 && statSync(caminho).size < 200_000, caminho); }
});

test('acha-se pelo Altar, pelo Compêndio, pelas perguntas e pelos elementos', () => {
  assert.match(readFileSync('src/components/altar/Caminhos.tsx', 'utf8'), /nome: 'Geomancia'.*\/altar\?geomancia=/); assert.match(readFileSync('src/pages/Altar.tsx', 'utf8'), /geomancia !== null.*PaginaDaGeomancia/);
  assert.deepEqual(plain(lib.FICHAS.find(item => item.id === 'geomancia').ligacoes.map(item => item.para)), ['/altar?geomancia=', '/oraculo?arte=geomancia']);
  assert.ok(lib.DESTINOS.some(item => item.id === 'geomancia')); assert.ok(lib.PERGUNTAS.every(pergunta => pergunta.opcoes.some(opcao => opcao.para.geomancia)));
  assert.match(readFileSync('src/lib/altar/guias/elemental.ts', 'utf8'), /A geomancia por dentro/);
  assert.match(pagina, /\/altar\?elemental=mundo/); assert.match(readFileSync('src/pages/Altar.tsx', 'utf8'), /params\.get\('elemental'\)/);
  for (const id of ['pergunta-a-terra', 'duas-tacas']) assert.ok(lib.MODELOS.some(item => item.id === id), id); assert.match(pagina, /MODELO = 'pergunta-a-terra'/);
});

test('no Oráculo guarda uma figura ou o escudo, e recusa o que não é figura', () => {
  const montar = figuras => lib.montarConsulta({ arte: 'geomancia', dia: '2026-12-24', figuras, linhas: [7] }, { id: 'c1', agora: new Date('2026-12-24T12:00:00Z'), hoje: '2026-12-24' });
  assert.deepEqual(plain(montar(['1121'])), { id: 'c1', arte: 'geomancia', dia: '2026-12-24', registradaEm: '2026-12-24T12:00:00.000Z', figuras: ['1121'] });
  assert.equal(lib.resumoDaConsulta(montar(['1121'])), 'Menino'); const quatro = ['1111', '2121', '2112', '1222'];
  assert.equal(lib.resumoDaConsulta(montar(quatro)), `Escudo: ${lib.figuraPorCodigo(lib.escudoDe(quatro).juiz).nome}`);
  for (const ruim of [undefined, [], ['1121', '1111'], ['3111'], [1121]]) assert.throws(() => montar(ruim), /figura/);
  assert.equal(lib.lerConsultas([montar(['2222']), { ...montar(['2222']), figuras: ['x'] }]).length, 1);
});

test('nada se guarda sem querer nem vale ponto, e a areia funciona sem o dedo', () => {
  assert.doesNotMatch(pagina + pecas, /localStorage|useAppStore|\bxp\b|supabase/i);
  assert.match(pecas, /evento\.detail === 0/); assert.match(pecas, /aria-label=\{`Riscar a/); assert.match(readFileSync('src/components/altar/geomancia.css', 'utf8'), /touch-action: pan-y/);
  assert.match(oraculo, /!vez && arte\.id === 'geomancia' && codigosValidos\(state\?\.figuras\)/); assert.match(pagina, /state=\{\{ figuras: codigos \}\}/);
});
