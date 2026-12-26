import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A Cabala por dentro (ADR-031, seção 49): as salas do pomar, as qualidades, as letras, os 49 dias, os desenhos e os cuidados. A Árvore da Vida tem o teste dela.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/cabala-pomar'; export { acharSala } from './src/lib/altar/guias/salas'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DA_CABALA, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id), daSala = id => salas.find(sala => sala.id === id).cenas.map(item => item.id);
const tudo = JSON.stringify([salas, lib.QUE_QUALIDADE, lib.ALFABETO, lib.PALAVRAS, lib.SETE, lib.TEXTOS_DA_CABALA]), pagina = readFileSync('src/components/altar/PaginaDaCabala.tsx', 'utf8'), desenhos = readFileSync('scripts/desenhos/cenas-da-cabala.mjs', 'utf8');

test('são onze lugares, com uma sala para a cristã e uma para a hermética, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { alma: 5, qualidades: 10, crista: 3, hermetica: 4, luz: 6, costumes: 6, lendas: 5, letras: 7, arca: 0, hoje: 6, leitura: 5 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena conta, explica, dá um exemplo de hoje, uma pergunta e três gestos', () => {
  for (const item of cenas) {
    assert.equal(item.linhas.length, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id);
  }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('as dez qualidades vão do chão para a copa, e cada frase do dia a dia leva a uma', () => {
  assert.deepEqual(daSala('qualidades'), ['malchut', 'yesod', 'hod', 'netzach', 'tiferet', 'guevura', 'chessed', 'bina', 'chochma', 'keter']);
  assert.deepEqual(lib.QUE_QUALIDADE.map(item => item.cena), daSala('qualidades')); assert.equal(new Set(lib.QUE_QUALIDADE.map(item => item.frase)).size, 10);
  assert.deepEqual(daSala('leitura').slice(0, 4), ['peshat', 'remez', 'derash', 'sod']); assert.deepEqual(daSala('alma'), ['nefesh', 'ruach', 'neshama', 'chaya', 'yechida']);
});

test('as 22 letras estão na ordem, com o valor certo: três mães, sete dobradas e doze simples', () => {
  assert.equal(lib.ALFABETO.map(item => item.letra).join(''), 'אבגדהוזחטיכלמנסעפצקרשת');
  assert.deepEqual(lib.ALFABETO.map(item => item.vale), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400]);
  const grupo = nome => lib.ALFABETO.filter(item => item.grupo === nome).map(item => item.letra).join('');
  assert.equal(grupo('mãe'), 'אמש'); assert.equal(grupo('dobrada'), 'בגדכפרת'); assert.equal(grupo('simples').length, 12); assert.equal(new Set(lib.ALFABETO.map(item => item.reina)).size, 22);
});

test('as somas batem com o que a tela conta', () => {
  assert.deepEqual(Object.fromEntries(lib.PALAVRAS.map(item => [item.som, lib.somaDaPalavra(item.palavra)])), { chai: 18, ahavá: 13, echad: 13, lev: 32, sod: 70, yayin: 70, emet: 441 });
  assert.equal(lib.somaDaPalavra('ם'), 40); assert.equal(lib.somaDaPalavra(''), 0);
});

test('os 49 dias têm uma pergunta cada, e a época da contagem segue o calendário hebraico', () => {
  assert.deepEqual(lib.SETE.map(item => item.id), ['chessed', 'guevura', 'tiferet', 'netzach', 'hod', 'yesod', 'malchut']);
  const dias = Array.from({ length: 49 }, (_, i) => lib.diaDaContagem(i + 1)); assert.equal(new Set(dias.map(dia => dia.pergunta)).size, 49); assert.ok(dias.every(dia => /\?$/.test(dia.pergunta)));
  assert.deepEqual([dias[0], dias[8], dias[48]].map(dia => [dia.dentro.id, dia.de.id]), [['chessed', 'chessed'], ['guevura', 'guevura'], ['malchut', 'malchut']]); assert.equal(lib.diaDaContagem(0).numero, 1); assert.equal(lib.diaDaContagem(80).numero, 49);
  const em = (ano, mes, dia) => lib.contagemDeHoje(new Date(ano, mes - 1, dia, 12));
  assert.deepEqual([em(2026, 4, 2), em(2026, 4, 3), em(2027, 4, 23), em(2028, 4, 12), em(2027, 6, 10), em(2027, 6, 11), em(2026, 12, 26)], [undefined, 1, 1, 1, 49, undefined, undefined]);
});

test('o nome de quatro letras não aparece em lugar nenhum, nem escrito nem em desenho', () => {
  for (const texto of [tudo, pagina, desenhos]) assert.doesNotMatch(texto, /יהוה|YHVH|YHWH|Jeov|Javé/i);
  assert.match(lib.TEXTOS_DA_CABALA.aviso, /não ensina a usar nomes sagrados/); assert.match(lib.TEXTOS_DA_CABALA.aviso, /pertence ao povo judeu/);
});

test('os gestos cabem num encargo e não levam crença', () => {
  for (const gesto of cenas.flatMap(item => item.gestos)) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /cabala|sefir|zohar|rabin|judeu|judai|ritual|magia|deus|espírito|sagrad|feiti|oração|rezar|golem/i, gesto); }
});

test('nada promete nem manda, e o que é disputado, inventado ou perigoso aparece como tal', () => {
  assert.doesNotMatch(tudo, /vai acontecer com você|garant|você deve|—/i);
  assert.match(JSON.stringify(cena('a-palavra')), /judeus/); assert.match(JSON.stringify(cena('dibuk')), /188|psic|médic/i);
  assert.match(lib.TEXTOS_DA_CABALA.historia.find(item => item.nome === 'O Zohar').texto, /historiadores.*religiosos/s); assert.match(salas.find(sala => sala.id === 'lendas').deOnde, /século 19/); assert.match(lib.TEXTOS_DA_CABALA.diasNota, /preceito do povo judeu/);
  assert.match(lib.TEXTOS_DA_CABALA.deOnde, /rascunho, à espera de Matheus.*povo judeu/); const fontes = lib.TEXTOS_DA_CABALA.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('cada cena tem desenho, e o pomar e a arca também', () => {
  for (const id of ['pomar', 'arca', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/cabala/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 130_000, `${caminho}: ${peso}`); }
});

test('no celular, dá para tocar em cada lugar do pomar sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DA_CABALA) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 5, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  for (const id of ['cabala-hermetica', 'cabala-judaica', 'cabala-crista', 'cabala-pratica']) assert.ok(lib.FICHAS.find(item => item.id === id).ligacoes.some(item => item.para.startsWith('/altar?cabala=')), id);
  assert.ok(lib.DESTINOS.some(item => item.id === 'cabala')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.cabala))); assert.ok(lib.PORTAS.some(porta => porta.paginas.includes('cabala'))); assert.match(pagina, /compendio=cabala-hermetica/);
  const app = readFileSync('src/App.tsx', 'utf8');
  for (const { atalho } of cenas) if (atalho) { const [rota, resto = ''] = atalho.para.split('?'); assert.ok(app.includes(`path="${rota}"`), atalho.para); const q = new URLSearchParams(resto); if (q.get('compendio') && !['planetas', 'guarda', 'anjos'].includes(q.get('compendio'))) assert.ok(lib.FICHAS.some(item => item.id === q.get('compendio')), atalho.para); if (q.has('cabala')) assert.ok(lib.acharSala(salas, q.get('cabala')), atalho.para); }
});
