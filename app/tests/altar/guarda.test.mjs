import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Quem caminha comigo (seções 21 e 54; Matheus, 25 e 26/12/2026), e o selo de anjo ou planeta como símbolo de ritual (ADR-031, seção 21; Matheus, 25/12/2026).
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guarda'; export * from './src/lib/altar/selos'; export { desenhoDaMarca, marcaDoSelo } from './src/lib/altar/simbolos'; export { lembraODesenho, pedeDesenho } from './src/lib/altar/cena'; export { DOS_DIAS, OLIMPICOS, desenhoDoAnjo } from './src/lib/altar/anjos'; export { PLANETAS_DE_AGRIPPA, desenhoDoPlaneta } from './src/lib/altar/planetas'; export { ESPIRITOS } from './src/lib/altar/espiritos'; export { fichaPorId, temaPorId } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, rotas = readFileSync('src/App.tsx', 'utf8'), ler = arquivo => readFileSync(`src/components/altar/${arquivo}.tsx`, 'utf8');
const CRENCA = /\b(deus|deuses|anjo|anjos|daimon|g[êe]nio|alma|esp[íi]rit\w*|magia|ritual|altar|oferenda|sagrado|orar|rezar|ora[çc][ãa]o)\b/i;

test('os selos que marcam um ritual são os 28 dos livros, com o mesmo nome e arquivo das páginas', () => {
  const grupo = id => lib.GRUPOS_DE_SELOS.find(item => item.id === id).selos.map(({ nome, imagem }) => [nome, imagem]);
  assert.deepEqual(grupo('anjo'), lib.DOS_DIAS.map(item => [item.nome, lib.desenhoDoAnjo(item.id)])); assert.deepEqual(grupo('olimpico'), lib.OLIMPICOS.map(item => [item.nome, lib.desenhoDoAnjo(item.id)]));
  assert.deepEqual(grupo('planeta'), lib.PLANETAS_DE_AGRIPPA.map(item => [item.nome, lib.desenhoDoPlaneta(item.id)])); assert.deepEqual(grupo('inteligencia'), lib.PLANETAS_DE_AGRIPPA.map(item => [item.nome, lib.desenhoDoPlaneta(item.id, true)]));
  const todos = lib.GRUPOS_DE_SELOS.flatMap(item => item.selos); assert.equal(new Set(todos.map(item => item.id)).size, 28); for (const { imagem } of todos) assert.ok(statSync(`public${imagem}`).size > 500, imagem);
});

test('a marca de um selo vira a imagem dele; a Goétia e os espíritos dos planetas ficam de fora', () => {
  assert.deepEqual({ ...lib.desenhoDaMarca('selo:planeta:sol', []) }, { id: 'planeta:sol', nome: 'Selo, Sol', imagem: '/compendio/planetas/sol.webp' }); assert.equal(lib.desenhoDaMarca(lib.marcaDoSelo('anjo:miguel'), []).nome, 'Selo, Miguel');
  for (const nada of ['selo:', 'selo:anjo:nada', 'selo:anjo:och', 'selo:espirito:sol', ...lib.ESPIRITOS.flatMap(item => [`selo:${item.id}`, `selo:goetia:${item.id}`])]) assert.equal(lib.desenhoDaMarca(nada, []), undefined, nada);
  assert.doesNotMatch(JSON.stringify(lib.GRUPOS_DE_SELOS), /compendio\/selos|goetia/i); assert.doesNotMatch(ler('Espiritos'), /UsarSelo|marcaDoSelo/);
});

test('no ritual, o selo aparece na entrada e no passo que fala dele, e a lista não ensina a usar', () => {
  assert.ok(lib.lembraODesenho('Olhe para o selo.')); assert.ok(lib.lembraODesenho('Segure o símbolo')); assert.ok(!lib.pedeDesenho('Olhe para o selo.'));
  const ritual = ler('FazerRitual'); assert.match(ritual, /ritual\.marca && !objeto/); assert.match(ritual, /!tracos\.length && ritual\.marca && lembraODesenho/);
  for (const texto of [ler('Marca'), ler('UsarSelo')]) assert.doesNotMatch(texto, /evoque|invoque|conjur/i); assert.match(ler('Marca'), /não ensina evocação/);
});

test('vinte companhias, cada uma com cena, texto, pergunta e três gestos sem crença que cabem num encargo', () => {
  const ids = lib.QUEM_ACOMPANHA.map(item => item.id); assert.equal(ids.length, 20); assert.equal(new Set(ids).size, 20);
  for (const antigo of ['fravashi', 'daimon', 'bom-daimon', 'genio', 'anjo-da-guarda', 'escribas', 'fylgja', 'sagrado-anjo']) assert.ok(ids.includes(antigo), antigo);
  assert.deepEqual(readdirSync('public/compendio/guarda/cenas').sort(), [...ids.filter(id => !['exu', 'guias'].includes(id)), 'roda'].map(id => `${id}.webp`).sort());
  for (const item of lib.QUEM_ACOMPANHA) {
    const peso = statSync(`public${lib.desenhoDaGuarda(item.id)}`).size; assert.ok(peso > 3_000 && peso < 80_000, item.id); assert.match(item.observe, /\?$/);
    for (const campo of ['nome', 'de', 'quem', 'conta', 'naoE', 'naVida', 'frase']) assert.ok(item[campo].length > 2, `${item.id}.${campo}`);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); }
    assert.ok(rotas.includes(`path="${new URL(item.atalho.para, 'https://app').pathname}"`), item.atalho.para);
  }
});

test('a página conta a história, não ensina a chamar ninguém e pede cuidado com voz que assusta', () => {
  const textos = JSON.stringify([lib.QUEM_ACOMPANHA, lib.SE_PESA, lib.TEXTOS_DA_GUARDA, lib.DE_DAIMON_A_DEMONIO]);
  assert.doesNotMatch(textos, /evoque|invoque|conjur|sacrif|trace o|chame o|use o selo|—/i); assert.match(lib.TEXTOS_DA_GUARDA.aviso, /profissional de saúde/); assert.match(ler('Guarda'), /TEXTOS_DA_GUARDA\.aviso/); assert.doesNotMatch(ler('Guarda'), /useAppStore|localStorage/);
  assert.equal(new Set(lib.FONTES_DA_GUARDA.map(item => item.url)).size, lib.FONTES_DA_GUARDA.length);
});

test('seis grupos, e vinte luzes com espaço para o dedo', () => {
  assert.equal(lib.GRUPOS_DA_RODA.length, 6); for (const { id } of lib.GRUPOS_DA_RODA) assert.ok(lib.doGrupo(id).length >= 2, id);
  assert.deepEqual(Object.keys(lib.LUZES).sort(), lib.QUEM_ACOMPANHA.map(item => item.id).sort());
  // Num celular de 320 px, a roda tem 254 por 339. A luz é redonda, com 44 de largura.
  const luzes = Object.entries(lib.LUZES); for (const [i, [a, [x, y]]] of luzes.entries()) { assert.ok(x >= 8 && x <= 92 && y >= 6 && y <= 94, a); for (const [b, [u, v]] of luzes.slice(i + 1)) assert.ok(Math.hypot((x - u) * 2.54, (y - v) * 3.39) >= 44, `${a} e ${b}`); }
});

test('dois lado a lado respondem às mesmas perguntas', () => {
  for (const item of lib.QUEM_ACOMPANHA) { assert.equal(item.ficha.length, lib.PERGUNTAS_DO_LADO.length, item.id); for (const texto of item.ficha) assert.ok(texto.length <= 46, `${item.id}: ${texto}`); }
  for (const { par } of lib.PARES) { assert.ok(lib.companhia(par[0]) && lib.companhia(par[1])); assert.notEqual(par[0], par[1]); }
});

test('ninguém recebe um encosto do app, e o cuidado vem antes', () => {
  const pesa = JSON.stringify(lib.SE_PESA); assert.match(pesa, /O app não diz/); assert.match(pesa, /posto de saúde/); assert.match(pesa, /192/); assert.match(pesa, /188/); assert.match(pesa, /Disque 100/); assert.match(pesa, /golpe/);
  assert.match(lib.companhia('encosto').naoE, /Orixá, guia e Exu não são encosto/); assert.match(lib.companhia('exu').naoE, /Exu não é o diabo/); assert.match(lib.companhia('obsessor').naoE, /médico/); assert.match(lib.companhia('qarin').naoE, /jinn não quer dizer demônio/);
  assert.doesNotMatch(ler('Guarda'), /Math\.random|birth|nascimento/);
});

test('acha-se pela busca e pelas tradições', () => {
  assert.deepEqual(lib.buscarQuemAcompanha('daimon').map(item => item.id), ['daimon', 'bom-daimon']); assert.deepEqual(lib.buscarQuemAcompanha('GENIO').map(item => item.id), ['genio']); assert.equal(lib.buscarQuemAcompanha('ge').length, 0);
  const leva = ligacoes => ligacoes.some(item => item.para === '/altar?compendio=guarda');
  for (const id of ['abramelin', 'thelema', 'helenismo', 'paganismo-romano', 'greco-romana', 'judaismo', 'cristianismo', 'isla', 'zoroastrismo', 'paganismo-nordico-heathenry-asatru', 'espiritismo', 'umbanda', 'quimbanda']) assert.ok(leva(lib.fichaPorId(id).ligacoes), id); assert.ok(leva(lib.temaPorId('anjos').ligacoes));
});
