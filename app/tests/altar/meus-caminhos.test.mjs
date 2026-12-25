import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// O caminho muda o Altar (ADR-031, seção 1): ordem, palavra e mesa. Os caminhos se somam; nada aqui muda pontos nem some com o que a pessoa pode fazer.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/meus-caminhos'; export { CAMINHOS } from './src/lib/altar/caminhos'; export { PRATICAS_DO_ALTAR } from './src/lib/altar/praticas';
  export { MODELOS, modelosPara } from './src/lib/altar/modelos'; export { cerimoniaDe, ID_DA_CERIMONIA } from './src/lib/altar/cerimonia';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const de = (nome, extra) => { const achado = lib.CAMINHOS.find(caminho => caminho.nome === nome); assert.ok(achado, nome); return { id: `caminho:${achado.id}`, catalogo: achado.id, ...extra }; };
const catolico = de('Católica popular'), umbanda = de('Umbanda'), wicca = de('Wicca'), hermetismo = de('Hermetismo'), meu = { id: 'meu' };

test('todo caminho do catálogo aponta para práticas, modelos e desenhos que existem, e não sugere o que o modelo deixa de fora', () => {
  const praticas = new Set(lib.PRATICAS_DO_ALTAR.map(item => item.id)), modelos = new Set(lib.MODELOS.map(item => item.id));
  for (const { id, nome, grupo } of lib.CAMINHOS) {
    const caminho = [{ catalogo: id }], { toalha, pecas } = lib.mesaDosCaminhos(caminho), sugeridos = lib.modelosDosCaminhos(caminho), dele = lib.praticasDosCaminhos(caminho);
    assert.ok(dele.length >= 5 && dele.every(item => praticas.has(item)), nome);
    assert.ok(sugeridos.length && sugeridos.every(item => modelos.has(item)), nome);
    const cabem = new Set(lib.modelosPara([grupo]).map(item => item.id));
    assert.ok(sugeridos.every(item => cabem.has(item)), nome);
    assert.equal(pecas.length, 2);
    for (const desenho of [`/altar/${toalha}.webp`, ...pecas]) assert.ok(existsSync(`public${desenho}`), desenho);
  }
});

test('os nomes com jeito próprio e os sem planetas estão no catálogo', () => {
  const fonte = readFileSync('src/lib/altar/meus-caminhos.ts', 'utf8'), nomes = new Set(lib.CAMINHOS.map(item => item.nome));
  const listas = [...fonte.matchAll(/varios\(\[(.*?)\], \{/g), ...fonte.matchAll(/SEM_PLANETAS[^=]*= new Set\(\[(.*?)\]\)/g)].map(achado => achado[1]);
  assert.ok(listas.length >= 8);
  for (const lista of listas) for (const [, nome] of lista.matchAll(/'((?:[^'\\]|\\.)*)'/g)) assert.ok(nomes.has(nome.replace("\\'", "'")), nome);
});

test('dois caminhos se misturam, sem repetir; nenhum deixa como estava, e o criado pela pessoa não ganha palpite', () => {
  const juntos = lib.praticasDosCaminhos([catolico, umbanda]);
  assert.deepEqual([...juntos.slice(0, 5)], ['oracao', 'celebracao', 'bencao', 'banho-ervas', 'gratidao']);
  assert.equal(new Set(juntos).size, juntos.length);
  assert.deepEqual([...lib.mesaDosCaminhos([catolico, umbanda]).pecas], ['/altar/terco.webp', '/altar/flores.webp']);
  for (const caminhos of [[], [meu]]) {
    assert.equal(lib.praticasDosCaminhos(caminhos).length, 0);
    assert.equal(lib.mesaDosCaminhos(caminhos).toalha, 'mesa');
    assert.equal(lib.mesaDosCaminhos(caminhos).pecas.length, 0);
  }
  assert.ok(lib.luaPrimeiro([catolico, wicca]) && !lib.luaPrimeiro([catolico]));
});

test('os planetas somem só para quem tem apenas caminho cristão', () => {
  const casos = [[], [catolico], [catolico, hermetismo], [catolico, meu], [de('Espiritismo')], [de('Cabala cristã')]];
  assert.deepEqual(casos.map(caso => lib.comPlanetas(caso)), [true, false, true, true, true, true]);
});

test('a palavra: a do caminho do objeto; a de todos quando é a mesma; e o passado certo', () => {
  const casos = [[], [catolico], [de('Benzimento')], [catolico, umbanda], [umbanda, wicca], [de('Umbanda', { verbo: 'Cruzar' })]];
  assert.deepEqual(casos.map(caso => lib.botaoDeConsagrar(caso)), ['Consagrar um objeto', 'Abençoar um objeto', 'Benzer um objeto', 'Novo objeto', 'Consagrar um objeto', 'Cruzar um objeto']);
  const fala = verbo => { const { feito, fez } = lib.palavrasDe(verbo); return `${feito} ${fez}`; };
  assert.deepEqual(['abençoar', 'benzer', 'ungir', 'cobrir', 'dar a bênção', 'axé'].map(fala), ['abençoado abençoou', 'benzido benzeu', 'ungido ungiu', 'coberto cobriu', 'consagrado consagrou', 'consagrado consagrou']);
  const verbo = (id, caminhos) => lib.palavrasDoObjeto(id, caminhos).verbo;
  assert.deepEqual([verbo(catolico.id, [catolico, umbanda]), verbo('sumiu', [catolico, umbanda]), verbo(undefined, [catolico])], ['abençoar', 'consagrar', 'abençoar']);
  assert.ok(lib.comecaPelaBencao(catolico) && !lib.comecaPelaBencao(umbanda) && !lib.comecaPelaBencao(undefined));
  const cerimonia = lib.cerimoniaDe('bencao', { nome: 'Terço', tipo: 'terco' }, 'Abençoar');
  assert.deepEqual([cerimonia.nome, cerimonia.id], ['Abençoar: Terço', lib.ID_DA_CERIMONIA]);
});

test('na loja: o objeto guarda o caminho dele, recusa um que não existe e o perde quando a pessoa tira o caminho; nada disso paga', () => {
  const f = fixture(), s = () => f.core.getState(), antes = s().user.totalScore, caminho = s().addCaminho({ nome: 'O meu', verbo: 'firmar' });
  const { id } = s().addConsagrado({ nome: 'Guia', tipo: 'terco', caminhoId: caminho.id }), dele = () => s().altarItens.find(item => item.id === id);
  assert.equal(dele().caminhoId, caminho.id);
  assert.equal(s().addConsagrado({ nome: 'Anel', tipo: 'anel', caminhoId: 'nada' }).caminhoId, undefined);
  s().removerCaminho(caminho.id);
  assert.equal('caminhoId' in dele(), false); assert.equal(dele().nome, 'Guia');
  assert.equal(s().user.totalScore, antes);
});
