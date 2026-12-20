import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Leva B do Caldeirão: medidas caseiras (IBGE, POF 2008-2009) anexadas aos alimentos e a terceira tabela (USDA, domínio público).
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const { COMUNS, buscarNoCaldeirao, carregarTabelas, nomeDaTabela, porQuantidade } = await empacotar(`
  export * from './src/lib/alimentacao/comuns'; export * from './src/lib/alimentacao/busca';
  export { carregarTabelas, nomeDaTabela } from './src/lib/alimentacao/taco'; export { porQuantidade } from './src/lib/alimentacao/alimentos';`);
const arquivo = nome => JSON.parse(readFileSync(`public/dados/${nome}.json`, 'utf8'));
const semAcento = texto => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s,]+/g, ' ').trim();

// carregarTabelas lê por fetch: aqui o fetch devolve os arquivos do disco.
globalThis.fetch = async url => {
  try { const texto = readFileSync(`public${url}`, 'utf8'); return { ok: true, json: async () => JSON.parse(texto) }; } catch { return { ok: false, json: async () => ({}) }; }
};
const tabela = await carregarTabelas();
const porId = new Map(tabela.map(item => [item.id, item]));

test('medidas.json: ids que existem, gramas positivas, até 6 por alimento', () => {
  const { fonte, medidas } = arquivo('medidas');
  assert.match(fonte, /IBGE/);
  const chaves = Object.keys(medidas);
  assert.ok(chaves.length >= 1300, `só ${chaves.length} alimentos com medida`);
  for (const chave of chaves) {
    assert.ok(porId.has(chave), `${chave} não existe nas tabelas`);
    const lista = medidas[chave];
    assert.ok(lista.length >= 1 && lista.length <= 6, chave);
    const nomes = new Set();
    for (const [nome, gramas] of lista) {
      assert.ok(nome.trim() && nome.length <= 40, `${chave}: ${nome}`);
      assert.ok(Number.isFinite(gramas) && gramas > 0 && gramas <= 2000, `${chave}: ${nome} ${gramas}`);
      assert.ok(!nomes.has(nome), `${chave}: ${nome} repetido`);
      nomes.add(nome);
    }
  }
});

test('carregarTabelas anexa as medidas: pão francês tem unidade com gramas', () => {
  const pao = porId.get('taco:53');
  const unidade = pao.medidas.find(medida => medida.nome === 'unidade');
  assert.ok(unidade && unidade.quantidade > 0);
  assert.equal(unidade.quantidade, 50);
  assert.equal(porId.get('ibge:8001401').medidas[0].nome, 'fatia');
  assert.ok(porId.get('usda:173177').medidas.some(medida => medida.nome === 'scoop'));
  const comMedida = tabela.filter(item => item.medidas.length).length;
  assert.ok(comMedida >= 1300, `${comMedida} com medida`);
  // uma unidade de 50 g de pão francês (300 kcal por 100 g) dá 150 kcal
  assert.equal(porQuantidade(pao, unidade.quantidade).kcal, 150);
});

test('usda.json: colunas, ids únicos, valores válidos e nomes que não repetem TACO e IBGE', () => {
  const usda = arquivo('usda');
  assert.match(usda.fonte, /USDA/);
  assert.deepEqual(usda.colunas, ['fdc_id', 'nome', 'kcal', 'carbo', 'proteina', 'gordura', 'fibra', 'sodio']);
  assert.ok(usda.alimentos.length >= 140, `só ${usda.alimentos.length} alimentos`);
  const outros = new Set([...arquivo('taco').alimentos, ...arquivo('ibge').alimentos].map(linha => semAcento(linha[1])));
  const ids = new Set(), nomes = new Set();
  for (const linha of usda.alimentos) {
    assert.equal(linha.length, 8);
    const [id, nome, kcal, ...resto] = linha;
    assert.ok(Number.isInteger(id) && !ids.has(id), `${id} repetido`);
    ids.add(id);
    assert.ok(nome.trim() && nome.length <= 80, nome);
    assert.ok(!nomes.has(semAcento(nome)), `${nome} repetido`);
    nomes.add(semAcento(nome));
    assert.ok(!outros.has(semAcento(nome)), `${nome} já existe em TACO ou IBGE`);
    assert.ok(Number.isFinite(kcal) && kcal >= 0 && kcal <= 950, `${nome}: ${kcal} kcal`);
    for (const valor of resto) assert.ok(valor === null || (Number.isFinite(valor) && valor >= 0), `${nome}: ${valor}`);
    assert.ok(porId.has(`usda:${id}`));
  }
  assert.equal(nomeDaTabela('usda:173177'), 'USDA');
  assert.equal(nomeDaTabela('ibge:8001401'), 'IBGE');
  assert.equal(nomeDaTabela('taco:53'), 'TACO');
});

test('os comuns do USDA apontam para ids que existem e são achados pelos apelidos', () => {
  const doUsda = COMUNS.filter(comum => comum.id.startsWith('usda:'));
  assert.ok(doUsda.length >= 60, `só ${doUsda.length}`);
  for (const comum of doUsda) assert.ok(porId.has(comum.id), `${comum.id} (${comum.nome}) não existe`);
  const achar = (busca, quantos = 3) => buscarNoCaldeirao(tabela, busca).slice(0, quantos).map(item => item.id);
  assert.equal(achar('whey', 1)[0], 'usda:173177');
  assert.equal(achar('proteína do soro do leite', 1)[0], 'usda:173177');
  assert.equal(achar('iogurte grego', 1)[0], 'usda:170894');
  assert.ok(achar('chia').includes('usda:170554'));
  assert.ok(achar('mirtilo').includes('usda:171711'));
  assert.ok(achar('peito de peru').includes('usda:168092'));
  assert.ok(achar('manteiga de amendoim', 3).includes('usda:174294'));
});

test('o pão francês continua no topo de "pão" e os alimentos de antes não mudaram', () => {
  assert.equal(buscarNoCaldeirao(tabela, 'pão')[0].id, 'taco:53');
  assert.equal(tabela.filter(item => item.id.startsWith('taco:')).length, arquivo('taco').alimentos.length);
  assert.equal(tabela.filter(item => item.id.startsWith('ibge:')).length, arquivo('ibge').alimentos.length);
});
