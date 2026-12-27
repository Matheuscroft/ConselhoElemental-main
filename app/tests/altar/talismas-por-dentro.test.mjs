import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Velas, nós e talismãs por dentro (ADR-031, seção 64): os lugares da oficina, o talismã montado em toda combinação, os desenhos, os cuidados e as ligações.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/talismas'; export { acharSala } from './src/lib/altar/guias/salas'; export { SALAS_DA_PROTECAO } from './src/lib/altar/guias/protecao'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS, LIGACOES } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS, PAGINAS_DO_ALTAR, PONTES } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DOS_TALISMAS, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id);
const pagina = readFileSync('src/components/altar/PaginaDosTalismas.tsx', 'utf8'), oficina = readFileSync('src/components/altar/OficinaDoTalisma.tsx', 'utf8');
const SEM_CRENCA = /talism|amuleto|ritual|magia|\bdeus\b|espírito|feitiço|energia|\breza|\bsant[oa]\b/i;

test('são treze lugares e sessenta e quatro cenas, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { nos: 6, vitrine: 6, sorte: 5, velas: 6, estante: 0, fios: 5, bancada: 5, cores: 5, sinais: 5, fogo: 4, materiais: 6, cuidar: 5, funciona: 6 });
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
  for (const gesto of [...cenas.flatMap(item => item.gestos), ...lib.FINS_DO_TALISMA.map(fim => fim.gesto)]) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, SEM_CRENCA, gesto); }
});

test('toda combinação vira um talismã inteiro, com passos, lugar e um "se, então"', () => {
  const feitos = new Set();
  for (const fim of lib.FINS_DO_TALISMA) for (const material of lib.MATERIAIS_DO_TALISMA) for (const cor of lib.CORES_DO_TALISMA) for (const sinal of lib.SINAIS_DO_TALISMA) {
    const t = lib.montarTalisma({ fim: fim.id, material: material.id, cor: cor.id, sinal: sinal.id, frase: '' }), texto = JSON.stringify(t);
    assert.doesNotMatch(texto, /\{cor|\{sinal|undefined|na cor \w+o\b/, texto); assert.ok(t.passos.length >= 4 && t.separe.length >= 2, texto); assert.match(t.combinado, /^Se eu tocar n[oa] .+, então .+\.$/); assert.equal(t.frase, fim.frase);
    assert.ok(t.separe.join(' ').includes('na cor '), material.id); assert.ok(t.passos.join(' ').includes(sinal.entra), material.id); assert.ok(`${t.frase} ${t.combinado}`.length <= lib.LIMITES.texto); feitos.add(t.feito);
  }
  assert.equal(feitos.size, lib.MATERIAIS_DO_TALISMA.length * lib.CORES_DO_TALISMA.length * lib.SINAIS_DO_TALISMA.length);
  assert.equal(lib.montarTalisma({ fim: 'coragem', material: 'papel', cor: 'azul', sinal: 'sol', frase: '  A minha frase.  ' }).frase, 'A minha frase.');
});

test('a sugestão de cada fim existe nas listas', () => {
  for (const fim of lib.FINS_DO_TALISMA) { const s = lib.sugestaoPara(fim.id); assert.equal(s.fim, fim.id); assert.ok(lib.CORES_DO_TALISMA.some(item => item.id === s.cor), fim.id); assert.ok(lib.SINAIS_DO_TALISMA.some(item => item.id === s.sinal), fim.id); }
});

test('o quadrado de números soma quinze de todo lado', () => {
  const q = lib.QUADRADO_DE_NUMEROS, i = [0, 1, 2], soma = pares => pares.reduce((n, [a, b]) => n + q[a][b], 0);
  for (const n of i) { assert.equal(soma(i.map(k => [n, k])), 15); assert.equal(soma(i.map(k => [k, n])), 15); }
  assert.equal(soma(i.map(k => [k, k])), 15); assert.equal(soma(i.map(k => [k, 2 - k])), 15); assert.equal(new Set(q.flat()).size, 9);
});

test('não promete sorte nem proteção, e diz o que se mediu', () => {
  const { aviso, oficinaNota, fontes } = lib.TEXTOS_DOS_TALISMAS;
  assert.match(aviso, /não traz sorte garantida/); assert.match(aviso, /não protege de acidente, doença ou violência/); assert.match(oficinaNota, /nem a vontade de outra pessoa/); assert.doesNotMatch(JSON.stringify([salas, lib.TEXTOS_DOS_TALISMAS]), /você deve\b|—/i);
  assert.match(JSON.stringify(cena('bola-da-sorte')), /2014/);
  assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.length >= 15 && fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('o que é perigoso vem com o cuidado e com quem ajuda', () => {
  const cuidados = cenas.map(item => item.cuidado ?? '').join('\n'); for (const parte of ['193', '180', '190', '192', '188', 'CAPS', 'oxigênio', 'berço de bebê', 'chumbo', 'água na cera']) assert.ok(cuidados.includes(parte), parte);
  for (const id of ['pano', 'madeira', 'fio']) assert.ok(lib.MATERIAIS_DO_TALISMA.find(item => item.id === id).cuidado, id);
});

test('cada cena tem desenho, e a oficina e o caderno também', () => {
  for (const id of ['oficina', 'estante', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/talismas/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 140_000, `${caminho}: ${peso}`); }
  assert.ok(existsSync('public/compendio/capas/talismas.webp'));
});

test('no celular, dá para tocar em cada lugar da oficina sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('a página não guarda nada sozinha nem dá pontos: levar ao Altar é um toque da pessoa', () => {
  assert.doesNotMatch(pagina + oficina, /useAppStore|getState|localStorage|\bxp\b|prana/i); assert.match(oficina, /setLevar\(true\)/); assert.match(readFileSync('src/components/altar/NovoObjeto.tsx', 'utf8'), /aoGuardar\?\.\(/);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DOS_TALISMAS) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 5, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  assert.ok(lib.DESTINOS.some(item => item.id === 'talismas')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.talismas))); assert.ok(lib.PORTAS.find(porta => porta.id === 'popular').paginas.includes('talismas')); assert.ok(lib.PAGINAS_DO_ALTAR.some(item => item.id === 'talismas'));
  for (const id of ['simpatias', 'hoodoo', 'promessa-e-ex-voto', 'sigilos']) { assert.ok(lib.FICHAS.some(item => item.id === id), id); assert.ok(lib.LIGACOES[id].some(item => item.para.startsWith('/altar?talismas=')), id); }
  const app = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8'), fichas = new Set(lib.FICHAS.map(item => item.id));
  assert.ok(altar.includes("params.get('talismas')"));
  for (const { id, atalho } of cenas) if (atalho) {
    const [rota, resto = ''] = atalho.para.split('?'), q = new URLSearchParams(resto); assert.ok(app.includes(`path="${rota}"`), atalho.para); if (rota === '/altar') assert.ok(altar.includes(`params.get('${[...q.keys()][0]}')`), atalho.para);
    if (q.get('protecao')) assert.ok(lib.acharSala(lib.SALAS_DA_PROTECAO, q.get('protecao')), atalho.para); if (q.get('modelo')) assert.ok(lib.MODELOS.some(item => item.id === q.get('modelo')), atalho.para); if (q.get('compendio')) assert.ok(fichas.has(q.get('compendio')) || ['planetas', 'pedras'].includes(q.get('compendio')), `${id}: ${atalho.para}`);
  }
  for (const [, alvo] of readFileSync('src/lib/altar/compendio.ts', 'utf8').matchAll(/naOficina\('([^']+)'\)/g)) assert.ok(lib.acharSala(salas, alvo), alvo);
});

test('Os opostos citam os dois pilares da Cabala e levam à Árvore da Vida', () => {
  const ponte = lib.PONTES.find(item => item.id === 'opostos'); assert.ok(ponte.vozes.some(voz => /pilares/.test(voz.texto) && voz.para.includes('cabala-hermetica')));
  assert.match(readFileSync('src/lib/altar/guias/opostos.ts', 'utf8'), /dois pilares/);
});
