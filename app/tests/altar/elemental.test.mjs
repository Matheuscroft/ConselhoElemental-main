import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A magia elemental (ADR-031, seção 33; Matheus, 25/12/2026): a ilha que se toca, os quatro caminhos, o teste do elemento e a sala "Pelo mundo".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/elemental'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS, acervoPorId, fichaPorId, temaPorId } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_ELEMENTAIS, textos = lib.TEXTOS_ELEMENTAIS, tela = readFileSync('src/components/altar/PaginaElemental.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const desenho = caminho => assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho), cena = id => desenho(`public/compendio/elemental/cenas/${id}.webp`);
/** O endereço existe, e no Compêndio há mesmo uma página com esse nome. */
const leva = para => {
  const url = new URL(para, 'https://app'), rota = url.pathname.replace(/^\/pilares\/.+/, '/pilares/:elementId'), compendio = url.searchParams.get('compendio'); assert.ok(rotas.includes(`path="${rota}"`), para);
  if (compendio) assert.ok(compendio.startsWith('tema-') ? lib.temaPorId(compendio.slice(5)) : lib.fichaPorId(compendio) ?? lib.acervoPorId(compendio), para);
  if (url.pathname === '/altar') for (const nome of url.searchParams.keys()) if (!['aba', 'modelo'].includes(nome)) assert.ok(altar.includes(`params.get('${nome}')`), para);
};
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item])), ELEMENTOS = ['fogo', 'agua', 'ar', 'terra'], mundo = lib.PELO_MUNDO.flatMap(grupo => grupo.itens);

test('são dez salas: quatro caminhos com quatro cenas (o fogo tem mais uma, a que limpa), cinco nomes do quinto e seis pares', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { ar: 4, fogo: 5, agua: 4, terra: 4, quinto: 5, combinacoes: 6, estou: 0, espelho: 0, mundo: 0, historia: 0 });
  const ids = [...SALAS, ...todas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['ilha', 'espelho', 'ficcao', ...ELEMENTOS]) cena(id);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length >= 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(item.linhas.some(([nome]) => nome === 'Na vida real'), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  for (const sala of SALAS) assert.equal(lib.acharSala(SALAS, sala.id), sala); assert.equal(lib.acharSala(SALAS, ''), undefined);
  // Cada par aparece uma vez só.
  assert.equal(new Set(lib.acharSala(SALAS, 'combinacoes').cenas.map(item => item.nome.toLowerCase().split(' e ').sort().join())).size, 6);
});

test('os toques da ilha não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('cada elemento aparece nos seis lugares da mesma linha, e onde os autores discordam está escrito', () => {
  for (const id of ELEMENTOS) { const retrato = lib.RETRATOS[id]; assert.equal(retrato.id, id); leva(retrato.pilar); assert.deepEqual(retrato.aparece.map(([nome]) => nome), ['Astrologia', 'Tarô', 'Paracelso', 'Magia cerimonial', 'Wicca e bruxaria', 'Geomancia']); assert.deepEqual(retrato.linhas.map(([nome]) => nome), ['O que representa', 'Quando falta', 'Quando sobra', 'Objetos', 'Estação']); }
  const signos = ELEMENTOS.flatMap(id => lib.RETRATOS[id].aparece[0][1].split(/, | e /)); assert.equal(new Set(signos).size, 12);
  assert.equal(new Set(ELEMENTOS.map(id => lib.RETRATOS[id].qualidades)).size, 4);
  assert.match(lib.DISCORDAM.lamina, /é o contrário/); assert.match(lib.DISCORDAM.lamina, /Paus e Espadas/); assert.match(lib.DISCORDAM.estacao, /trocam de estação/);
});

test('o gesto cabe num encargo e não conta a fé de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /element|magia|brux|ritual|altar|salamandra|ondina|silfo|gnomo|[ée]ter\b|akasha|wicca|esp[íi]rito|feiti[çc]o|deus/i); }
    if (item.atalho) leva(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const id of ['quatro-elementos', 'o-que-falta-hoje', 'espelho-dos-quatro']) { assert.ok(lib.modeloPorId(id).passos.length >= 5); assert.ok(tela.includes(`modelo=${id}`), id); }
  for (const id of ['magia-elemental', 'franz-bardon']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para.startsWith('/altar?elemental=')), id);
});

test('o teste só responde com as seis respostas, mostra o que sobra e o que falta e não puxa para nenhum elemento', () => {
  const perguntas = lib.PERGUNTAS_DO_ELEMENTO; assert.equal(perguntas.length, 6);
  for (const { pergunta, respostas } of perguntas) assert.deepEqual(respostas.map(item => item.elemento).sort(), [...ELEMENTOS].sort(), pergunta);
  assert.equal(lib.meuElemento([]), undefined); assert.equal(lib.meuElemento([0, 1, 2, 3, 0]), undefined); assert.equal(lib.meuElemento([0, 0, 0, 0, 0, 9]), undefined);
  const de = lista => perguntas.map(({ respostas }, i) => respostas.findIndex(item => item.elemento === lista[i]));
  for (const id of ELEMENTOS) assert.deepEqual(lib.meuElemento(de(Array(6).fill(id))), { conta: { fogo: 0, agua: 0, ar: 0, terra: 0, [id]: 6 }, mais: [id], menos: ELEMENTOS.filter(outro => outro !== id) });
  assert.deepEqual(lib.meuElemento(de(['fogo', 'fogo', 'agua', 'agua', 'ar', 'terra'])), { conta: { fogo: 2, agua: 2, ar: 1, terra: 1 }, mais: ['fogo', 'agua'], menos: ['ar', 'terra'] });
  // A primeira resposta não é sempre do mesmo elemento.
  assert.ok(new Set(perguntas.map(({ respostas }) => respostas[0].elemento)).size >= 3);
  for (const id of ELEMENTOS) assert.equal(lib.FALTA_HOJE.filter(item => item.elemento === id).length, 2, id);
  for (const item of lib.FALTA_HOJE) assert.ok(lib.acharSala(SALAS, item.elemento).cenas.some(cena => cena.id === item.cena), item.frase);
});

test('"Pelo mundo" tem dois grupos, e cada tradição diz o que é igual e o que é diferente', () => {
  assert.deepEqual(lib.PELO_MUNDO.map(grupo => [grupo.id, grupo.itens.map(item => item.id)]), [['quatro', ['grecia', 'alquimia', 'astrologia-e-taro', 'cerimonial', 'wicca', 'geomancia']], ['outros', ['india', 'budismo', 'china', 'cabala', 'celtas', 'nordicos', 'egito', 'orixas']]]);
  for (const item of mundo) { desenho(`public${item.desenho}`); assert.ok(item.conta && item.texto && item.igual && item.diferente, item.id); if (item.atalho) leva(item.atalho.para); }
  const orixas = mundo.find(item => item.id === 'orixas'); assert.match(orixas.diferente, /Não cabem numa tabela de quatro/); assert.match(orixas.diferente, /terreiro/);
});

test('os limites estão escritos: não é religião antiga, não é diagnóstico, e fogo, fumaça e planta pedem cuidado', () => {
  const historia = textos.historia.map(item => item.texto).join(' '), tudo = JSON.stringify([SALAS, textos, lib.RETRATOS]);
  assert.match(textos.deOnde, /não é uma religião antiga/); assert.match(textos.aviso, /não são diagnóstico/); assert.match(textos.aviso, /substitui tratamento/); assert.match(textos.aviso, /188/); assert.match(textos.ficcao.map(item => item.texto).join(' '), /Ninguém comanda o elemento/);
  assert.match(historia, /1566/); assert.match(historia, /1956/); assert.match(historia, /1983/); assert.match(historia, /a ciência a deixou de lado/); assert.match(historia, /A divisão é nossa/);
  assert.match(por.vela.cuidado, /criança e bicho/); assert.match(por.transformacao.cuidado, /água por perto/); assert.match(por.coragem.cuidado, /180/); assert.match(por.purificacao.cuidado, /Não pule fogueira/); assert.match(por.emocoes.cuidado, /188/); assert.match(por.incenso.cuidado, /asma/); assert.match(por.respiracao.cuidado, /192/); assert.match(por.ervas.cuidado, /venenosas/); assert.match(por.pedras.cuidado, /não cura/); assert.match(por.banho.cuidado, /nada para beber/);
  assert.doesNotMatch(tudo, /comprovad|garante|cura tudo/i);
  assert.ok(textos.fontes.length >= 20 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
