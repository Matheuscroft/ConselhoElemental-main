import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A aba Explorar (AJ.53; Matheus, 26/12/2026): nove portas, as pontes, o céu e a busca única. Nada se perde no caminho da lista antiga para as portas.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/explorar'; export { CAMINHOS, GRUPOS_DE_CAMINHO } from './src/lib/altar/caminhos'; export { fichaPorId, temaPorId, acervoPorId } from './src/lib/altar/compendio'; export { buscarRunas } from './src/lib/altar/runas'; export { QUEM_ACOMPANHA } from './src/lib/altar/guarda';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = arquivo => readFileSync(arquivo, 'utf8'), altar = ler('src/pages/Altar.tsx'), peca = nome => ler(`src/components/altar/${nome}.tsx`), PROPRIAS = ['runas', 'espiritos', 'anjos', 'planetas', 'guarda'];
/** O endereço abre mesmo: o parâmetro é lido, e o que vem nele existe na página. */
const abre = para => {
  assert.ok(para.startsWith('/altar?'), para);
  const pedidos = new URLSearchParams(para.slice(7)), [chave, valor] = [...pedidos.entries()][0];
  assert.ok(altar.includes(`params.get('${chave}')`), para);
  if (chave === 'compendio') { assert.ok(PROPRIAS.includes(valor) || lib.fichaPorId(valor) || lib.acervoPorId(valor), para); if (valor === 'guarda' && pedidos.get('item')) assert.ok(lib.QUEM_ACOMPANHA.some(item => item.id === pedidos.get('item')), para); }
  else if (valor) { const guias = readdirSync('src/lib/altar/guias').filter(nome => nome.startsWith(chave)); assert.ok(guias.length && guias.some(nome => [`id: '${valor}'`, `cena('${valor}'`].some(marca => ler(`src/lib/altar/guias/${nome}`).includes(marca))), para); }
};

test('as nove portas são os nove grupos, e as partes somam o catálogo inteiro sem repetir', () => {
  assert.deepEqual(lib.PORTAS.map(porta => porta.id).sort(), lib.GRUPOS_DE_CAMINHO.map(grupo => grupo.id).sort());
  for (const porta of lib.PORTAS) {
    const nas = porta.partes.flatMap(lib.caminhosDaParte), doGrupo = lib.CAMINHOS.filter(caminho => caminho.grupo === porta.id).map(caminho => caminho.id);
    assert.deepEqual([...nas].sort(), [...doGrupo].sort(), porta.id); assert.ok(porta.proprio && porta.confunda && porta.x > 5 && porta.x < 95 && porta.y > 5 && porta.y < 95, porta.id);
  }
});

test('toda página do Altar está em Explorar, com capa, e no máximo numa porta', () => {
  const ids = lib.PAGINAS_DO_ALTAR.map(pagina => pagina.id); assert.equal(new Set(ids).size, ids.length);
  for (const pagina of lib.PAGINAS_DO_ALTAR) { abre(pagina.para); const capa = `public${lib.capaDaPagina(pagina.id)}`; assert.ok(existsSync(capa) && statSync(capa).size > 3_000 && statSync(capa).size < 40_000, capa); }
  // Página nova em `Altar.tsx` entra aqui: `compendio`, círculos, livro, porta, ponte e elemento não são páginas de tradição.
  for (const [, chave] of altar.matchAll(/if \((\w+) !== null\)/g)) if (!['compendio', 'grupo', 'livro', 'porta', 'ponte', 'elemento'].includes(chave)) assert.ok(lib.PAGINAS_DO_ALTAR.some(pagina => pagina.para === `/altar?${chave}=`), chave);
  const nas = lib.PORTAS.flatMap(porta => porta.paginas); assert.equal(new Set(nas).size, nas.length);
  assert.deepEqual(ids.filter(id => !nas.includes(id)).sort(), ['energia', 'ervas', 'magia', 'opostos', 'pedras', 'som']);
  for (const id of ['som', 'energia', 'opostos', 'pedras', 'ervas']) assert.ok(peca('Explorar').includes(`'${id}'`), id); assert.match(peca('Explorar'), /<PortaDaMagia \/>/);
});

test('as pontes ligam duas portas ou mais, e cada voz abre no lugar certo', () => {
  assert.equal(lib.PONTES.length, 13);
  for (const ponte of lib.PONTES) {
    const portas = lib.portasDaPonte(ponte); assert.ok(portas.length >= 2 && ponte.vozes.length >= 4 && ponte.parece && ponte.muda, ponte.id); assert.equal(lib.fiosDaPonte(ponte).length, portas.length - 1);
    for (const voz of ponte.vozes) { assert.ok(lib.portaPorId(voz.porta), voz.quem); abre(voz.para); } if (ponte.tema) assert.ok(lib.temaPorId(ponte.tema), ponte.tema);
  }
  for (const porta of lib.PORTAS) assert.ok(lib.pontesDaPorta(porta.id).length, porta.id);
  assert.ok(lib.pontePorId('protecao').vozes.some(voz => voz.porta === 'afro'), 'a proteção afro-brasileira aparece na ponte (Matheus, 27/12/2026)');
  assert.ok(lib.pontePorId('energia').vozes.some(voz => voz.porta === 'bruxaria'), 'a bruxaria usa a energia da natureza (Matheus, 27/12/2026)');
});

test('a busca acha página, porta, ponte e runa, sem acento', () => {
  assert.deepEqual(lib.buscarNoExplorar('  '), { paginas: [], portas: [], pontes: [] }); assert.equal(lib.buscarRunas('').length, 0);
  assert.ok(lib.buscarNoExplorar('HINDUISMO').paginas.some(pagina => pagina.id === 'hinduismo')); assert.ok(lib.buscarNoExplorar('indigena').portas.length); assert.ok(lib.buscarNoExplorar('protecao').pontes.length); assert.equal(lib.buscarRunas('fehu')[0].id, 'fehu'); for (const [palavra, id] of [['arruda', 'popular'], ['chakra', 'kundalini'], ['miguel', 'anjos']]) assert.ok(lib.buscarNoExplorar(palavra).paginas.some(pagina => pagina.id === id), palavra);
  for (const busca of ['buscarNoExplorar', 'buscarNoCompendio', 'buscarEspiritos', 'buscarAnjos', 'buscarQuemAcompanha', 'buscarRunas']) assert.ok(peca('Achados').includes(`${busca}(alvo`), busca);
});

test('cada página volta para a sua porta, e as abas dividem o que é da pessoa do que é para ler', () => {
  for (const arquivo of readdirSync('src/components/altar').filter(nome => /^Pagina/.test(nome))) { const pedida = ler(`src/components/altar/${arquivo}`).match(/<VoltaDaPagina pagina="(\w+)"/)?.[1]; assert.ok(lib.PAGINAS_DO_ALTAR.some(pagina => pagina.id === pedida), arquivo); }
  assert.match(altar, /id: 'explorar'.*id: 'caminhos'/); assert.doesNotMatch(peca('Caminhos'), /EXPLORAR|GRUPOS_DE_CAMINHO/); assert.match(peca('Caminhos'), /aba=explorar/); assert.match(peca('Caminhos'), /Apagar tudo do Altar/);
});

test('nada se guarda nem paga, e o texto respeita quem vive a tradição', () => {
  const telas = ['Explorar', 'PortaAberta', 'CeuDasPontes', 'Achados', 'PecasDoExplorar', 'VoltaDaPagina'].map(peca).join(''), textos = JSON.stringify([lib.PORTAS, lib.PONTES, lib.PAGINAS_DO_ALTAR]);
  assert.doesNotMatch(telas, /localStorage|addTask|getState\(\)/); assert.doesNotMatch(textos, /—|garant|\bcura garantida\b/i);
  assert.match(textos, /Religião não é tipo de magia/); assert.match(textos, /remédio é outra coisa/); assert.match(textos, /Quem ensina é o terreiro/); assert.match(ler('src/pages/altar.css'), /prefers-reduced-motion: reduce\) \{ \.porta-medalha/);
});
