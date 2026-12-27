import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Adivinhação e vidência por dentro (ADR-031, seção 63): os lugares da sala, a borra sorteada, o símbolo de um texto só, a troca de pergunta, os desenhos, os cuidados e as ligações.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/videncia'; export { acharSala } from './src/lib/altar/guias/salas'; export { SALAS_DA_PROTECAO } from './src/lib/altar/guias/protecao'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS, LIGACOES } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar'; export { ARTES } from './src/lib/oraculo/outras-artes';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DA_VIDENCIA, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id);
const tudo = JSON.stringify([salas, lib.VISTOS, lib.OUTRAS_PERGUNTAS, lib.TEXTOS_DA_VIDENCIA]), pagina = readFileSync('src/components/altar/PaginaDaVidencia.tsx', 'utf8');

test('são treze lugares e sessenta cenas, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { janela: 5, pendulo: 5, espelho: 5, estante: 0, cristal: 4, porta: 6, chama: 4, cartas: 5, agua: 5, xicara: 5, mao: 5, livro: 5, cadeira: 6 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena conta, explica, dá um exemplo de hoje, uma pergunta e três gestos', () => {
  for (const item of cenas) {
    assert.equal(item.linhas.length, 3, item.id); assert.equal(new Set(item.linhas.map(([rotulo]) => rotulo)).size, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id);
  }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('os gestos cabem num encargo e não levam o assunto da página', () => {
  for (const gesto of cenas.flatMap(item => item.gestos)) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /adivinh|vid[eê]n|or[aá]culo|ritual|magia|\bdeus\b|espírito|feitiço|pêndulo|tarô|energia|\breza/i, gesto); }
});

test('a borra é sorteada, fica dentro da xícara e o app não diz o que ela é', () => {
  let semente = 7; const acaso = () => (semente = semente * 16807 % 2147483647) / 2147483647, vistas = new Set();
  for (let i = 0; i < 200; i++) { const borra = lib.sortearBorra(acaso); vistas.add(JSON.stringify(borra)); assert.ok(borra.length >= 20); for (const { x, y, r } of borra) { assert.ok(Math.hypot(x, y) + r <= 84, `${x} ${y} ${r}`); assert.ok(r > 0); } }
  assert.equal(vistas.size, 200); assert.ok(lib.VISTOS.some(item => item.id === 'nada')); assert.match(lib.TEXTOS_DA_VIDENCIA.borraResposta, /só sorteou/);
});

test('o símbolo diz a mesma coisa em todos, e a página conta isso', () => {
  assert.equal(lib.SIMBOLOS_DO_TESTE.length, 4); assert.equal(typeof lib.LEITURA_DO_SIMBOLO, 'string'); assert.equal(pagina.split('{LEITURA_DO_SIMBOLO}').length, 2); assert.match(lib.TEXTOS_DA_VIDENCIA.testeRevela, /é o mesmo/); assert.ok(pagina.includes('testeRevela'));
});

test('cada pergunta fechada vira uma aberta, com você na frase e um passo', () => {
  for (const { id, antes, depois, passo } of lib.OUTRAS_PERGUNTAS) { assert.match(antes, /\?$/, id); assert.match(depois, /^(O que|Do que|Em que|Como)\b.*\?$/, id); assert.match(depois, /\b(eu|minha?|meu)\b/, id); assert.ok(passo.length <= lib.LIMITES.nome, id); }
});

test('não promete prever, separa crença do que se mediu e respeita de quem é', () => {
  assert.match(lib.TEXTOS_DA_VIDENCIA.aviso, /Não prevê o futuro/); assert.match(lib.TEXTOS_DA_VIDENCIA.aviso, /188/); assert.doesNotMatch(tudo, /garant|você deve\b|—|você tem um dom/i);
  assert.match(JSON.stringify(cena('quem-joga-buzios')), /não joga búzios/); assert.match(JSON.stringify(cena('tabuleiro')), /luto/); assert.match(JSON.stringify(cena('tres-linhas')), /Nenhuma linha diz quando alguém morre/);
  const fontes = lib.TEXTOS_DA_VIDENCIA.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.length >= 15 && fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('o que é perigoso vem com o cuidado e com quem ajuda', () => {
  for (const [id, esperado] of [['bola-e-sol', /longe do sol/], ['ler-a-chama', /sozinha/], ['fumaca-que-fala', /Janela aberta/], ['cera-na-agua', /queima/], ['metal-na-virada', /Não derreta/], ['peso-no-fio', /saúde, remédio/], ['uma-boa-consulta', /pare e conte/], ['quando-nao-perguntar', /192/], ['perguntar-de-novo', /psicólogo/], ['previsao-que-pesa', /188/], ['ver-e-ouvir', /192.*CAPS/]]) assert.match(cena(id).cuidado, esperado, id);
  assert.match(lib.TEXTOS_DA_VIDENCIA.olharNota, /psicose/); assert.ok(Math.max(...lib.MINUTOS_DE_OLHAR) <= 5);
});

test('cada cena tem desenho, e a sala e a estante também', () => {
  for (const id of ['sala', 'estante', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/videncia/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 140_000, `${caminho}: ${peso}`); }
  assert.ok(existsSync('public/compendio/capas/videncia.webp'));
});

test('no celular, dá para tocar em cada lugar da sala sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('a página não guarda nada nem dá pontos, e respeita quem pede menos movimento', () => {
  assert.doesNotMatch(pagina, /useAppStore|getState|localStorage|\bxp\b|prana/i); assert.match(readFileSync('src/components/altar/videncia.css', 'utf8'), /prefers-reduced-motion/);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DA_VIDENCIA) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 5, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  for (const { id, modelo } of cenas) if (modelo) assert.ok(lib.MODELOS.some(item => item.id === modelo), id);
  assert.ok(lib.DESTINOS.some(item => item.id === 'videncia')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.videncia))); assert.ok(lib.PORTAS.find(porta => porta.id === 'popular').paginas.includes('videncia')); assert.ok(lib.PAGINAS_DO_ALTAR.some(item => item.id === 'videncia')); assert.ok(lib.LIGACOES['psiquica-e-intuitiva'].some(item => item.para.startsWith('/altar?videncia=')));
  const app = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8'), fichas = new Set(lib.FICHAS.map(item => item.id)), artes = new Set(lib.ARTES.map(item => item.id));
  for (const { id, atalho } of cenas) if (atalho) {
    const [rota, resto = ''] = atalho.para.split('?'), q = new URLSearchParams(resto); assert.ok(app.includes(`path="${rota}"`), atalho.para); if (rota === '/altar') assert.ok(altar.includes(`params.get('${[...q.keys()][0]}')`), atalho.para);
    if (q.has('arte')) assert.ok(artes.has(q.get('arte')), atalho.para); if (q.get('protecao')) assert.ok(lib.acharSala(lib.SALAS_DA_PROTECAO, q.get('protecao')), atalho.para); if (q.has('compendio')) assert.ok(fichas.has(q.get('compendio')) || ['planetas', 'pedras'].includes(q.get('compendio')), `${id}: ${atalho.para}`);
  }
  for (const [, alvo] of readFileSync('src/lib/altar/compendio.ts', 'utf8').matchAll(/naSala\('([^']+)'\)/g)) assert.ok(lib.acharSala(salas, alvo), alvo);
  const [, mapa] = readFileSync('src/components/oraculo/OutrasArtes.tsx', 'utf8').match(/const NA_SALA[^=]*= \{([^}]+)\}/); for (const [, arte, alvo] of mapa.matchAll(/(\w+): '(\w+)'/g)) { assert.ok(artes.has(arte), arte); assert.ok(lib.acharSala(salas, alvo), alvo); }
});
