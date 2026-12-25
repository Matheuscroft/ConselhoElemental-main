import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Magia do Caos (ADR-031, seção 25; Matheus, 25/12/2026): a estrela, as oito partes, a oficina de sigilos e a conta honesta.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/caos'; export * from './src/lib/altar/letras-do-sigilo'; export * from './src/lib/altar/camada'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = caminho => readFileSync(caminho, 'utf8'), tela = ler('src/components/altar/PaginaDoCaos.tsx'), oficina = ler('src/components/altar/OficinaDoSigilo.tsx'), rotas = ler('src/App.tsx');
const cena = (id, limite = 80_000) => { const caminho = `public/compendio/caos/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < limite, caminho); };
const leva = ({ para }) => assert.ok(rotas.includes(`path="${new URL(para, 'https://app').pathname}"`), para);
/** Nenhum toque a menos de 48 px do outro na largura mais estreita. */
const separados = (pontos, largura, altura) => { for (const a of pontos) for (const b of pontos) if (a !== b) assert.ok(Math.hypot((a.x - b.x) / 100 * largura, (a.y - b.y) / 100 * altura) >= 48, `${a.id} e ${b.id}`); };
const TODOS = [...lib.SETAS, ...lib.OLHARES, ...lib.CORES_DO_CAOS, ...lib.FIGURAS];

test('são oito setas, oito cores, seis lados e seis figuras, com cena e texto completo', () => {
  assert.deepEqual([lib.SETAS, lib.CORES_DO_CAOS, lib.OLHARES, lib.FIGURAS].map(lista => new Set(lista.map(item => item.id)).size), [8, 8, 6, 6]);
  cena('estrela'); for (const seta of lib.SETAS) { cena(seta.id); for (const campo of ['tema', 'ideia', 'comoSeFaz', 'naVida']) assert.ok(seta[campo]?.length > 5, `${seta.id}.${campo}`); }
  for (const olhar of lib.OLHARES) cena(`olhar-${olhar.id}`);
  for (const id of ['magia-do-caos', 'sigilos', 'servidores', 'tulpa', 'egregora', 'discordianismo']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para.startsWith('/altar?caos=')), id);
});

test('os toques da estrela e da roda não se encostam nem saem da tela mais estreita', () => {
  separados(lib.SETAS, 288, 288 * 1120 / 960); separados(lib.CORES_DO_CAOS, 256, 256);
  for (const { x, y, id } of [...lib.SETAS, ...lib.CORES_DO_CAOS]) assert.ok(x >= 12 && x <= 88 && y >= 8 && y <= 92, id);
});

test('o gesto cabe num encargo e não conta que veio do Altar; todo atalho leva a algo que existe', () => {
  for (const item of TODOS) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /caos|sigilo|servidor|gnose|octarina|egr[ée]gora|energia|magia|m[áa]gic|ritual|altar|esp[íi]rit|feiti/i); }
    if (item.atalho) leva(item.atalho);
  }
  for (const item of lib.OUTROS_SIGILOS) if (item.atalho) leva(item.atalho);
  assert.ok(lib.modeloPorId('sigilo'));
});

test('a frase perde as letras repetidas e vira um desenho que cabe no quadro, nos três jeitos', () => {
  const corte = lib.letrasComCorte('Eu durmo bem');
  assert.equal(corte.filter(item => item.letra && !item.sai).map(item => item.letra).join(' '), lib.letrasDoSigilo('Eu durmo bem')); assert.equal(corte.filter(item => item.sai).length, 3);
  assert.equal(lib.nomeDoSigilo('Eu durmo bem'), 'Sigilo EUDRM'); assert.equal(lib.nomeDoSigilo(' 123 '), '');
  const abc = 'abcdefghijklmnopqrstuvwxyz';
  for (const letra of abc) assert.ok(lib.juntarLetras(letra, 'juntas').length, letra);
  for (const frase of [...lib.FRASES_DE_EXEMPLO, 'a', 'ação', abc]) for (const jeito of lib.JEITOS) {
    const tracos = lib.juntarLetras(frase, jeito); assert.ok(tracos.length > 0 && tracos.length <= lib.LIMITES_DO_SIGILO.tracos && tracos.flat().length <= lib.LIMITES_DO_SIGILO.numeros);
    assert.deepEqual(lib.limparTracos(tracos), tracos, `${frase}, ${jeito}`); assert.ok(tracos.flat().every(n => n >= 40 && n <= 960), `${frase}, ${jeito}: ${Math.min(...tracos.flat())} a ${Math.max(...tracos.flat())}`);
  }
  assert.deepEqual(lib.juntarLetras('123', 'tronco'), []);
});

test('o recorte guarda todas as palavras, em tiras curtas, e aguenta texto vazio', () => {
  let n = 0; const sorte = () => (n = (n * 7 + 3) % 10) / 10, tiras = lib.recortar(lib.TEXTO_PARA_RECORTAR, sorte), palavras = texto => texto.toLowerCase().replace(/[.,]/g, '').split(/\s+/).sort();
  assert.deepEqual(palavras(tiras.join(' ')), palavras(lib.TEXTO_PARA_RECORTAR)); assert.ok(tiras.every(tira => tira.split(' ').length <= 4)); assert.deepEqual(lib.recortar(' ... ', sorte), []);
});

test('a conta honesta mostra também o que não veio', () => {
  const s = estado => ({ resultado: estado && { estado, dia: '2026-12-25' } });
  assert.deepEqual(lib.contaDosSigilos([s('veio'), s('veio'), s('nao'), s()]), ['2 vieram', '1 não veio']); assert.deepEqual(lib.contaDosSigilos([s()]), []);
});

test('os limites estão escritos: vontade do outro, corpo, saúde, dinheiro, violência e extremismo', () => {
  const T = lib.TEXTOS_DO_CAOS, por = Object.fromEntries(TODOS.map(item => [item.id, item])), historia = T.historia.map(item => item.texto).join(' ');
  assert.match(por.sigilos.cuidado, /vontade de outra pessoa/); assert.match(por.gnose.cuidado, /jejum.*drogas.*não ensina/s); assert.match(por.crenca.cuidado, /Remédio.*fora do jogo/s); assert.match(por.servidores.cuidado, /serviço de saúde/);
  assert.match(por.preto.cuidado, /188/); assert.match(por.vermelho.cuidado, /180/); assert.match(por.azul.cuidado, /Nenhum sigilo garante dinheiro/); assert.match(por.roxo.cuidado, /adultos/); assert.match(por.verde.cuidado, /não a vontade|não a vontade do outro|e não a vontade/);
  assert.match(historia, /ideias racistas/); assert.match(historia, /extrema direita/); assert.match(historia, /Não há prova/); assert.match(T.estrela, /crença/);
  assert.doesNotMatch(JSON.stringify(lib.CAMINHOS_DA_GNOSE), /jejum|sem dormir|prender o ar por|droga/i); assert.match(oficina, /Não prenda a respiração/);
  assert.ok(T.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.doesNotMatch(tela + oficina, /localStorage|registrarPronto|addAltar/);
});
