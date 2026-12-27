import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Poções (ADR-031, seção 65): as prateleiras, as cenas, a conferência do rótulo, a poção feita de gestos, os cuidados, os desenhos e as ligações. A página não ensina nada para beber.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/pocoes'; export { acharSala } from './src/lib/altar/guias/salas'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS, PONTES, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DAS_POCOES, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id);
const medidas = lib.PARTES_DA_POCAO.map(parte => lib.MEDIDAS[parte].itens), tudo = JSON.stringify([salas, lib.ANTES_DE_BEBER, lib.MEDIDAS, lib.TEXTOS_DAS_POCOES]), pagina = readFileSync('src/components/altar/PaginaDasPocoes.tsx', 'utf8');

test('são oito lugares e dezoito cenas, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { cura: 3, saber: 3, vida: 3, encanto: 3, veneno: 3, fora: 3, caldeirao: 0, livro: 0 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena tem três linhas, um exemplo de hoje, uma pergunta e três gestos só dela', () => {
  for (const item of cenas) { assert.equal(item.linhas.length, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id); }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('os gestos cabem num encargo e não mandam preparar nem tomar nada', () => {
  for (const gesto of [...cenas.flatMap(item => item.gestos), ...medidas.flat().map(item => item.gesto)]) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /poção|magia|ritual|feitiço|elixir|garrafada|veneno|\bchá\b/i, gesto); }
});

test('conferir tudo não vira aprovação, e faltar algo manda esperar', () => {
  const ids = lib.ANTES_DE_BEBER.map(item => item.id);
  assert.equal(lib.lerRotulo(new Set()).pronto, false);
  for (const falta of ids) { const leitura = lib.lerRotulo(new Set(ids.filter(id => id !== falta))); assert.equal(leitura.pronto, false, falta); assert.match(leitura.texto, /^Ainda não beba/, falta); }
  const cheia = lib.lerRotulo(new Set(ids)); assert.equal(cheia.pronto, true); assert.match(cheia.texto, /O app não sabe se faz bem/); assert.match(lib.TEXTOS_DAS_POCOES.rotuloNota, /não beba.*0800 722 6001.*192/);
});

test('a poção de hoje só sai com as três medidas, e cada mistura é diferente', () => {
  const [bases, faltas, toques] = medidas, nomes = new Set(), juntas = new Set();
  assert.equal(lib.preparar({}), null); assert.equal(lib.preparar({ base: bases[0].id, falta: faltas[0].id }), null); assert.equal(lib.coresDaPocao({ falta: faltas[0].id }).length, 1);
  for (const base of bases) for (const falta of faltas) for (const toque of toques) { const escolha = { base: base.id, falta: falta.id, toque: toque.id }, pronta = lib.preparar(escolha); assert.deepEqual(pronta.gestos, [base.gesto, falta.gesto, toque.gesto]); assert.equal(lib.coresDaPocao(escolha).length, 3); nomes.add(pronta.nome); juntas.add(pronta.gestos.join()); }
  assert.equal(juntas.size, 54); assert.equal(nomes.size, 18);
});

test('o que é perigoso vem com o cuidado e com quem ajuda', () => {
  for (const [id, esperado] of [['colirio', /médico/], ['garrafada', /grávidas nem crianças/], ['imperadores', /envenenam/], ['filtro-a-venda', /crime.*192.*190/], ['uma-palavra', /0800 722 6001.*Não provoque vômito.*192/], ['agua-tofana', /180.*190/], ['unguento', /Não procure essas plantas/], ['banho-de-cheiro', /nunca para beber/], ['agua-de-florida', /pega fogo.*Não é para beber/], ['frasco-de-ver', /não beber/]]) assert.match(cena(id).cuidado, esperado, id);
});

test('conta a história sem ensinar receita, dose ou cura', () => {
  assert.match(lib.TEXTOS_DAS_POCOES.aviso, /não ensina nada para beber, não dá dose e não promete cura/); assert.match(JSON.stringify(cena('filtro-a-venda')), /Amor precisa de um sim/);
  assert.doesNotMatch(tudo, /garant|—|\b\d+ ?(ml|mg|gramas|colher)/i); assert.doesNotMatch(tudo, /beladona|meimendro|mandrágora|datura|acônito/i);
  const fontes = lib.TEXTOS_DAS_POCOES.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('cada cena tem desenho, e a estante e o livro também', () => {
  for (const id of ['estante', 'livro', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/pocoes/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 140_000, `${caminho}: ${peso}`); }
  assert.ok(existsSync('public/compendio/capas/pocoes.webp'));
});

test('no celular, dá para tocar em cada frasco sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('a página não guarda nada nem dá pontos', () => {
  assert.doesNotMatch(pagina, /useAppStore|getState|localStorage|\bxp\b|prana/i);
});

test('os caminhos de dentro e de fora existem', () => {
  const altar = readFileSync('src/pages/Altar.tsx', 'utf8');
  assert.ok(altar.includes("params.get('pocoes')")); assert.ok(lib.DESTINOS.some(item => item.id === 'pocoes')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.pocoes))); assert.ok(lib.PAGINAS_DO_ALTAR.some(item => item.id === 'pocoes')); assert.ok(lib.PORTAS.find(porta => porta.id === 'popular').paginas.includes('pocoes'));
  for (const { id, modelo, atalho } of cenas) { if (modelo) assert.ok(lib.MODELOS.some(item => item.id === modelo), id); if (atalho) assert.ok(altar.includes(`params.get('${[...new URLSearchParams(atalho.para.split('?')[1]).keys()][0]}')`), `${id}: ${atalho.para}`); }
  const ponte = lib.PONTES.find(item => item.id === 'pocoes'); assert.ok(ponte.mais.includes('pocoes'));
  for (const porta of ['bruxaria', 'hermetica', 'asiatica', 'antiga', 'popular', 'afro', 'indigena', 'crista']) assert.ok(ponte.vozes.some(voz => voz.porta === porta), porta);
  for (const voz of ponte.vozes) if (voz.para.includes('?pocoes=')) assert.ok(lib.acharSala(salas, voz.para.split('=')[1]), voz.para);
  for (const [, alvo] of readFileSync('src/lib/altar/compendio.ts', 'utf8').matchAll(/naEstante\('([^']+)'\)/g)) assert.ok(lib.acharSala(salas, alvo), alvo);
});
