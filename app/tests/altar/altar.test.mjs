import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// Altar (ADR-031), as listas e as regras puras: caminhos, práticas, modelos e elementos.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/tipos'; export * from './src/lib/altar/praticas'; export * from './src/lib/altar/modelos'; export * from './src/lib/altar/caminhos'; export * from './src/lib/altar/roda'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const lib = mod.exports;
const semRepetir = lista => assert.equal(new Set(lista).size, lista.length, 'há repetidos');

test('caminhos: cada um tem id próprio, e todos os nomes estão no levantamento', () => {
  semRepetir(lib.CAMINHOS.map(item => item.id));
  const levantamento = readFileSync('docs/01-Domain-Core/05-Tradicoes-e-Praticas-Magicas.md', 'utf8');
  assert.deepEqual(lib.CAMINHOS.filter(item => !levantamento.includes(item.nome)).map(item => item.nome), []);
  for (const grupo of lib.GRUPOS_DE_CAMINHO) assert.ok(lib.CAMINHOS.some(item => item.grupo === grupo.id), grupo.id);
});

test('busca sem acento, pelo nome ou pelo grupo; o verbo segue o caminho', () => {
  assert.equal(lib.buscarCaminhos('').length, lib.CAMINHOS.length);
  for (const nome of ['Umbanda', 'taoismo', 'WICCA', 'candomble']) assert.ok(lib.buscarCaminhos(nome).length, nome);
  assert.deepEqual(lib.buscarCaminhos('zzzz'), []);
  const de = grupo => lib.verboDoCaminho(lib.CAMINHOS.find(item => item.grupo === grupo).id);
  assert.deepEqual([de('crista'), de('popular'), de('bruxaria'), lib.verboDoCaminho(undefined)], ['abençoar', 'benzer', 'consagrar', 'consagrar']);
});

test('práticas: sempre Água, com outro elemento só quando a prática é sobre ele', () => {
  semRepetir(lib.PRATICAS_DO_ALTAR.map(item => item.id));
  for (const pratica of lib.PRATICAS_DO_ALTAR) assert.equal(lib.elementosDaPratica(pratica)[0], 'agua', pratica.id);
  const de = id => lib.elementosDaPratica(lib.praticaPorId(id));
  assert.deepEqual([de('trataka'), de('respiracao'), de('aterramento')], [['agua', 'fogo'], ['agua', 'ar'], ['agua', 'terra']]);
  for (const grupo of lib.GRUPOS_DE_PRATICA) assert.ok(lib.PRATICAS_DO_ALTAR.some(item => item.grupo === grupo.id), grupo.id);
});

test('modelos: dentro dos limites; quem só segue caminho cristão não recebe sigilo, e tudo volta ao ver todos', () => {
  semRepetir(lib.MODELOS.map(item => item.id));
  const tipos = new Set(lib.TIPOS_DE_PASSO.map(item => item.id));
  for (const modelo of lib.MODELOS) {
    assert.ok(modelo.passos.length > 0 && modelo.passos.length <= lib.LIMITES.passos, modelo.id);
    for (const passo of modelo.passos) assert.ok(tipos.has(passo.tipo) && passo.texto.length <= lib.LIMITES.texto && (passo.minutos ?? 1) <= lib.LIMITES.minutos, modelo.id);
  }
  const ids = grupos => lib.modelosPara(grupos).map(item => item.id);
  assert.equal(ids([]).length, lib.MODELOS.length);
  assert.ok(!ids(['crista']).includes('sigilo') && ids(['crista']).includes('novena'));
  assert.ok(ids(['crista', 'bruxaria']).includes('sigilo'));
  assert.ok(ids([undefined]).includes('sigilo'), 'caminho próprio não esconde nada');
  assert.deepEqual(lib.elementosDosPassos(lib.MODELOS.find(item => item.id === 'quatro-elementos').passos), ['agua', 'fogo', 'ar', 'terra']);
  assert.deepEqual(lib.elementosDosPassos([{}]), ['agua']);
});

test('roda do ano: oito sabás, seis meses de diferença entre os hemisférios, no dia do Sol ou no dia 1º', () => {
  const dias = hemisferio => Object.fromEntries(lib.SABAS.map(saba => [saba.id, lib.diaDoSaba(saba, 2027, hemisferio)])), sul = dias('south'), norte = dias('north');
  assert.deepEqual([norte.samhain, norte.imbolc, norte.beltane, norte.lughnasadh], ['2027-11-01', '2027-02-01', '2027-05-01', '2027-08-01']);
  assert.deepEqual([sul.samhain, sul.imbolc, sul.beltane, sul.lughnasadh], ['2027-05-01', '2027-08-01', '2027-11-01', '2027-02-01']);
  for (const [um, outro] of [['yule', 'litha'], ['ostara', 'mabon']]) assert.deepEqual([sul[um], sul[outro]], [norte[outro], norte[um]]);
  assert.ok(sul.yule.startsWith('2027-06-2') && sul.litha.startsWith('2027-12-2') && sul.ostara.startsWith('2027-09-2') && sul.mabon.startsWith('2027-03-2'));
});

test('festas: só o que foi escolhido, em ordem; um ano tem 8 sabás e 12 ou 13 luas de cada fase, sem repetir', () => {
  const ano = observa => lib.festasEntre({ observa, hemisferio: 'south' }, '2027-01-01', '2027-12-31');
  assert.deepEqual(ano([]), []);
  assert.equal(ano(['sabas']).length, 8);
  for (const fase of ['cheia', 'nova']) assert.ok([12, 13].includes(ano([fase]).length), fase);
  const tudo = ano(['sabas', 'cheia', 'nova']);
  semRepetir(tudo.map(festa => festa.chave));
  assert.deepEqual(tudo.map(festa => festa.dia), tudo.map(festa => festa.dia).sort());
  assert.deepEqual(lib.festasEntre({ observa: ['sabas'], hemisferio: 'south' }, '2027-12-01', '2028-02-10').map(festa => festa.chave), ['litha:2027', 'lughnasadh:2028']);
  assert.deepEqual([lib.distancia('2027-05-01', '2027-05-01'), lib.distancia('2027-05-01', '2027-05-02'), lib.distancia('2027-05-01', '2027-04-29')], ['hoje', 'amanhã', 'há 2 dias']);
});

test('áreas novas: Vontade é Fogo, Respiração é Ar e Natureza é Terra, com subáreas do mesmo elemento', () => {
  for (const [id, elemento] of [['area-vontade', 'fogo'], ['area-respiracao', 'ar'], ['area-natureza', 'terra']]) {
    const area = lib.AREAS_WITH_SUBAREAS.find(item => item.id === id);
    assert.equal(area.elementId, elemento, id);
    assert.ok(area.subareas.length && area.subareas.every(sub => sub.elementId === elemento && sub.parentId === id), id);
  }
});

test('crença não sai do Altar: nem recado, nem cartão do Santuário mostram caminho, ritual, intenção ou nota', () => {
  const cartao = readFileSync('src/components/santuario/CartaoAltar.tsx', 'utf8');
  assert.ok(!/altarItens|\.intencao|\.nota|\.nome\b/.test(cartao));
  for (const arquivo of readdirSync('src/lib/recados', { recursive: true }).map(String).filter(nome => nome.endsWith('.ts'))) assert.ok(!/altar(Itens|Registros)/.test(readFileSync(`src/lib/recados/${arquivo}`, 'utf8')), arquivo);
});
