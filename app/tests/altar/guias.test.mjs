import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Tradições por dentro (ADR-031; Matheus, 24/12/2026): o Hermetismo, a cabala hermética e os cinco elementos chineses, e o uso de cada ideia na vida real.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias'; export * from './src/lib/altar/guias/cabala'; export * from './src/lib/altar/guias/fases'; export { cartaPorId } from './src/lib/oraculo/cartas'; export * from './src/lib/altar/vertentes'; export * from './src/lib/altar/compendio'; export { CAMINHOS } from './src/lib/altar/caminhos'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES, elementosDosPassos } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, cenas = Object.values(lib.SEQUENCIAS).flatMap(sequencia => sequencia.cenas);

test('vertentes: existem no catálogo, têm um pai só e saem da lista sem deixar de poder ser escolhidas', () => {
  const ids = Object.values(lib.VERTENTES).flat().map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of [...Object.keys(lib.VERTENTES), ...ids]) assert.ok(lib.CAMINHOS.some(item => item.id === id), id);
  for (const pai of Object.keys(lib.VERTENTES)) assert.equal(lib.paiDaVertente(pai), undefined, 'vertente não tem vertente');
  const lista = lib.semVertentes(lib.CAMINHOS);
  assert.equal(lista.length, lib.CAMINHOS.length - ids.length);
  assert.ok(lista.some(item => item.id === 'hermetismo') && !lista.some(item => item.id === 'caibalion'));
  // Sequência mora numa vertente ou numa tradição com guia.
  for (const id of Object.keys(lib.SEQUENCIAS)) assert.ok(ids.includes(id) || lib.GUIAS[id], id);
});

test('sete leis e sete esferas, cada uma no seu dia da semana', () => {
  for (const ficha of ['caibalion', 'corpus-hermeticum']) {
    const sequencia = lib.SEQUENCIAS[ficha];
    assert.equal(sequencia.cenas.length, 7, ficha);
    assert.deepEqual([...sequencia.semana].sort(), sequencia.cenas.map(cena => cena.id).sort(), ficha);
  }
  // As leis são as do levantamento, na mesma ordem.
  const dados = JSON.parse(readFileSync('src/data/compendio.json', 'utf8'));
  assert.deepEqual(lib.SEQUENCIAS.caibalion.cenas.map(cena => cena.nome), dados.listas.leis.map(item => item.nome));
  // 24/12/2026 é quinta-feira: Júpiter. 27/12 é domingo: Sol.
  assert.equal(lib.cenaDoDia('corpus-hermeticum', '2026-12-24').id, 'jupiter');
  assert.equal(lib.cenaDoDia('corpus-hermeticum', '2026-12-27').id, 'sol');
  assert.equal(lib.cenaDoDia('caibalion', '2026-12-28').id, 'mentalismo');
});

test('a Árvore: dez sefirot, 22 caminhos com letra e carta próprias, e os planetas do levantamento', () => {
  const { cenas, semana } = lib.SEQUENCIAS['cabala-hermetica'], ids = Object.keys(lib.ARVORE);
  assert.deepEqual(cenas.map(cena => cena.id), [...ids].reverse(), 'começa por Malkuth e sobe');
  assert.deepEqual(ids.map(id => lib.ARVORE[id].numero), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const cena of cenas) assert.ok(cena.falta && cena.sobra, cena.id);
  const caminhos = lib.CAMINHOS_DA_ARVORE;
  assert.equal(caminhos.length, 22);
  for (const campo of ['carta', 'letra', 'nomeDaLetra']) assert.equal(new Set(caminhos.map(item => item[campo])).size, 22, campo);
  assert.equal(new Set(caminhos.map(item => `${item.de}-${item.ate}`)).size, 22);
  for (const item of caminhos) { assert.ok(lib.ARVORE[item.de].numero < lib.ARVORE[item.ate].numero, item.nome); assert.equal(lib.cartaPorId(item.carta).nome, item.nome); }
  assert.deepEqual(ids.map(id => lib.caminhosDaSefira(id).length), [3, 4, 4, 4, 4, 8, 5, 5, 4, 3]);
  // Domingo a sábado: Sol, Lua, Marte, Mercúrio, Júpiter, Vênus e Saturno.
  assert.deepEqual(semana.map(id => lib.ARVORE[id].astro), ['sol', 'lua', 'marte', 'mercurio', 'jupiter', 'venus', 'saturno']);
  assert.equal(lib.cenaDoDia('cabala-hermetica', '2026-12-24').id, 'chesed');
});

test('a descida pela Árvore vira ritual: um passo por sefirá, só Água', () => {
  const { roteiro, origem } = lib.GUIAS['cabala-hermetica'], modelo = lib.MODELOS.find(item => item.id === roteiro.modelo);
  assert.deepEqual(modelo.passos.map(passo => passo.texto.split(': ')[0].toLowerCase()), Object.keys(lib.ARVORE));
  assert.deepEqual(lib.elementosDosPassos(modelo.passos), ['agua']);
  assert.ok(modelo.passos.length <= lib.LIMITES.passos);
  assert.match(origem.texto, /religião viva/);
  for (const { id } of origem.itens) assert.ok(lib.fichaPorId(id), id);
});

test('as cinco fases: a volta gera, a estrela contém, e os dias seguem os planetas', () => {
  const F = lib.FASES, ids = Object.keys(F), { cenas, semana } = lib.SEQUENCIAS[lib.FICHA_DAS_FASES];
  assert.deepEqual(ids, ['madeira', 'fogo', 'terra', 'metal', 'agua']);
  assert.deepEqual(cenas.map(cena => cena.id), ids);
  ids.forEach((id, i) => {
    assert.equal(F[id].gera, ids[(i + 1) % 5], id); assert.equal(F[id].contem, ids[(i + 2) % 5], id);
    assert.equal(F[lib.quemGera(id)].gera, id); assert.equal(F[lib.quemContem(id)].contem, id);
    // No desenho, a que é gerada vem logo depois, no sentido do relógio.
    assert.equal((F[id].angulo + 72) % 360, F[F[id].gera].angulo, id);
    assert.ok(cenas[i].falta && cenas[i].sobra, id); assert.ok(readFileSync(`public/compendio/fases/${id}.webp`).length < 60_000, id);
  });
  const dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  for (const id of ids) assert.equal(semana[dias.indexOf(F[id].dia)], id);
});

test('as fases e os elementos do app: os quatro aparecem, nenhum par forçado, e o ritual é só Água', () => {
  assert.deepEqual(lib.COMPARACAO.map(item => item.aqui).sort(), ['agua', 'ar', 'fogo', 'terra']);
  assert.equal(lib.COMPARACAO.find(item => item.aqui === 'ar').selo, 'Sem par direto');
  const { roteiro, ideias } = lib.GUIAS[lib.FICHA_DAS_FASES], modelo = lib.MODELOS.find(item => item.id === roteiro.modelo), nomes = lib.SEQUENCIAS[lib.FICHA_DAS_FASES].cenas.map(cena => cena.nome);
  assert.deepEqual(modelo.passos.map(passo => passo.texto.split(': ')[0]), nomes);
  assert.deepEqual(lib.elementosDosPassos(modelo.passos), ['agua']);
  assert.match(ideias.find(item => item.nome === 'E a saúde?').texto, /não para achar nem tratar doença/);
});

test('o Hermetismo tem uma porta para cada tela detalhada', () => {
  for (const { id } of lib.VERTENTES.hermetismo) if (lib.SEQUENCIAS[id]) assert.ok(lib.SEQUENCIAS[id].convite, id);
  assert.match(lib.SEQUENCIAS.caibalion.convite, /Caibalion/); assert.match(lib.SEQUENCIAS['corpus-hermeticum'].convite, /Corpus/);
});

test('toda cena serve para a vida: exemplo, pergunta, gestos que cabem num encargo e caminhos que existem', () => {
  const rotas = readFileSync('src/App.tsx', 'utf8'), modelos = new Set(lib.MODELOS.map(item => item.id));
  for (const cena of cenas) {
    assert.ok(cena.diz && cena.exemplo && cena.observe.endsWith('?'), cena.id);
    assert.ok(cena.gestos.length >= 3, cena.id);
    for (const gesto of cena.gestos) assert.ok(gesto.length <= lib.LIMITES.nome, gesto);
    if (cena.atalho) assert.ok(rotas.includes(`path="${cena.atalho.para.split('?')[0]}"`), cena.atalho.para);
    assert.ok(modelos.has(cena.modelo ?? lib.RITUAL_DO_DIA), cena.id);
  }
  // O ritual novo é só Água: paga pela regra de sempre, sem parte de outro elemento.
  assert.deepEqual(lib.elementosDosPassos(lib.MODELOS.find(item => item.id === lib.RITUAL_DO_DIA).passos), ['agua']);
  for (const guia of Object.values(lib.GUIAS)) {
    for (const { ficha, cena, frase } of guia.situacoes) assert.ok(lib.cenaPorId(ficha, cena), frase);
    for (const { id } of guia.legado) assert.ok(lib.fichaPorId(id), id);
    for (const { url } of guia.fontes) assert.equal(new URL(url).protocol, 'https:');
  }
});

test('o que pesa tem limite escrito, e nada promete', () => {
  const de = id => cenas.find(cena => cena.id === id).cuidado;
  assert.match(de('mentalismo'), /não são culpa/);
  assert.match(de('causa-e-efeito'), /culpar quem sofreu/);
  assert.match(de('ritmo'), /procurar ajuda/);
  assert.match(de('genero'), /homens e mulheres/);
  assert.match(de('saturno'), /segurança/);
  assert.doesNotMatch(JSON.stringify([lib.SEQUENCIAS, lib.GUIAS]), /garante|vai curar|passo a passo|magia (branca|negra)|[[\]*⚠].*⚠/i);
});

test('a busca acha o que está dentro, e o endereço antigo das leis continua valendo', () => {
  for (const [busca, id] of [['pendulo', 'caibalion'], ['polaridade', 'caibalion'], ['estou com medo', 'hermetismo'], ['tiphareth', 'cabala-hermetica'], ['digo sim a tudo', 'cabala-hermetica'], ['elementos chineses', 'yin-yang-e-cinco-fases-wuxing'], ['minha rotina desandou', 'yin-yang-e-cinco-fases-wuxing']]) assert.ok(lib.buscarNoCompendio(busca).fichas.some(ficha => ficha.id === id), busca);
  assert.equal(lib.temaPorId('leis'), undefined);
  assert.equal(lib.enderecoAtual('tema-leis'), 'caibalion');
  assert.equal(lib.enderecoAtual('wicca'), 'wicca');
});
