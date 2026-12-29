import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Sonhos e viagem astral por dentro (ADR-031, seção 53): os lugares do campo, a noite em degraus, as perguntas, os desenhos, os cuidados e a ligação com o diário do Repouso.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/sonhos'; export { acharSala } from './src/lib/altar/guias/salas'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS, PONTES } from './src/lib/altar/explorar'; export { PRATICAS_DO_SOPRO as PRATICAS } from './src/lib/sopro/praticas';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DOS_SONHOS, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id), daSala = id => salas.find(sala => sala.id === id).cenas.map(item => item.id);
const tudo = JSON.stringify([salas, lib.QUE_SONHO, lib.FIGURAS, lib.FASES, lib.TEXTOS_DOS_SONHOS]), pagina = readFileSync('src/components/altar/PaginaDosSonhos.tsx', 'utf8');

test('são dez lugares, com uma sala para o sonho lúcido, uma para a viagem e uma para Jung, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { viagem: 8, lucido: 7, susto: 5, verdade: 6, povos: 9, lembrar: 5, noite: 5, tipos: 7, jung: 6, estante: 0 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena conta, explica, dá um exemplo de hoje, uma pergunta e três gestos', () => {
  for (const item of cenas) {
    assert.equal(item.linhas.length, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id);
  }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('a noite média cobre as oito horas sem buraco, com o sono fundo no começo e o sonho no fim', () => {
  let antes = 0; for (const trecho of lib.NOITE_MEDIA) { assert.ok(trecho.ate > antes, `${trecho.ate}`); assert.ok(lib.FASES[trecho.fase], trecho.fase); antes = trecho.ate; } assert.equal(antes, lib.MINUTOS_DA_NOITE);
  const minutos = (fase, de, ate) => { let soma = 0; for (let m = de; m < ate; m++) if (lib.faseNoMinuto(m) === fase) soma++; return soma; }, meio = lib.MINUTOS_DA_NOITE / 2;
  assert.ok(minutos('sono-fundo', 0, meio) > minutos('sono-fundo', meio, meio * 2)); assert.ok(minutos('sono-rem', meio, meio * 2) > minutos('sono-rem', 0, meio));
  const parte = minutos('sono-rem', 0, meio * 2) / lib.MINUTOS_DA_NOITE; assert.ok(parte > .18 && parte < .28, `${parte}`);
  assert.equal(lib.voltaNoMinuto(0), 1); assert.ok(lib.voltaNoMinuto(lib.MINUTOS_DA_NOITE - 1) >= 4); for (const fase of Object.keys(lib.FASES)) assert.ok(cena(fase), fase);
  assert.match(lib.degrausDaNoite(320, 100), /^M0 [\d.]+(?:[HV][\d.]+)+$/);
});

test('cada frase leva a um tipo de sonho, e cada figura faz três perguntas, sem dar o sentido', () => {
  assert.deepEqual([...lib.QUE_SONHO.map(item => item.cena)].sort(), [...daSala('tipos')].sort());
  assert.equal(new Set(lib.FIGURAS.map(item => item.id)).size, 8); const perguntas = lib.FIGURAS.flatMap(item => item.perguntas); assert.equal(perguntas.length, 24); assert.equal(new Set(perguntas).size, 24); assert.ok(perguntas.every(texto => /\?$/.test(texto)));
});

test('os gestos cabem num encargo e não levam crença', () => {
  for (const gesto of cenas.flatMap(item => item.gestos)) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /astral|jung|ritual|magia|\bdeus\b|espírito|sagrad|feiti|oração|rezar|inconsciente/i, gesto); }
});

test('nada promete nem manda, e o que faz mal ao sono ou pede ajuda aparece como tal', () => {
  assert.doesNotMatch(tudo, /vai acontecer com você|garant|você deve|—/i);
  assert.match(lib.TEXTOS_DOS_SONHOS.aviso, /médic|profissional|psic/i); assert.match(JSON.stringify(cena('quando-parar')), /acordar de propósito/); assert.match(JSON.stringify(cena('pesadelo')), /trauma/); assert.match(JSON.stringify(cena('sem-se-mexer')), /segundos ou poucos minutos/);
  assert.match(JSON.stringify(cena('dicionario')), /Não há estudo/); assert.match(JSON.stringify(cena('que-avisa')), /não achou prova/);
  const fontes = lib.TEXTOS_DOS_SONHOS.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('cada cena tem desenho, e o campo e a estante também', () => {
  for (const id of ['campo', 'estante', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/sonhos/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 130_000, `${caminho}: ${peso}`); }
  assert.ok(existsSync('public/compendio/capas/sonhos.webp'));
});

test('no celular, dá para tocar em cada lugar do campo sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('a página só lê o diário do Repouso, e o Repouso e o Sopro levam a ela', () => {
  assert.doesNotMatch(pagina, /getState|setState\(|addSleep|updateSleep|\bxp\b|prana/i); assert.match(pagina, /etiquetasMaisUsadas\(registros/); assert.match(pagina, /\/repouso\?aba=sonhos/);
  assert.match(readFileSync('src/components/repouso/DiarioDeSonhos.tsx', 'utf8'), /to="\/altar\?sonhos="/);
  for (const id of ['lucido', 'projecao']) assert.equal(lib.PRATICAS.find(item => item.id === id).altar?.pagina, 'sonhos', id);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DOS_SONHOS) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 5, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  for (const id of ['projecao-astral', 'conscienciologia', 'yoga-dos-sonhos']) assert.ok(lib.FICHAS.find(item => item.id === id).ligacoes.some(item => item.para.startsWith('/altar?sonhos=')), id);
  assert.ok(lib.DESTINOS.some(item => item.id === 'sonhos')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.sonhos))); assert.ok(lib.PORTAS.some(porta => porta.paginas.includes('sonhos')));
  for (const voz of lib.PONTES.find(ponte => ponte.id === 'sonhos').vozes) assert.ok(lib.acharSala(salas, voz.para.split('sonhos=')[1]), voz.para);
  const app = readFileSync('src/App.tsx', 'utf8');
  for (const { atalho } of cenas) if (atalho) { const [rota, resto = ''] = atalho.para.split('?'); assert.ok(app.includes(`path="${rota}"`), atalho.para); const q = new URLSearchParams(resto); if (q.get('compendio') && !['planetas', 'guarda', 'anjos'].includes(q.get('compendio'))) assert.ok(lib.FICHAS.some(item => item.id === q.get('compendio')), atalho.para); if (q.has('sonhos')) assert.ok(lib.acharSala(salas, q.get('sonhos')), atalho.para); if (rota === '/sopro' && q.get('pratica')) assert.ok(lib.PRATICAS.some(item => item.id === q.get('pratica')), atalho.para); }
});
