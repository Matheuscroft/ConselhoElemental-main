import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Daimon, gênio e anjo da guarda, e o selo de anjo ou planeta como símbolo de ritual (ADR-031, seção 21; Matheus, 25/12/2026).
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

test('oito companhias, cada uma com cena, texto, pergunta e três gestos sem crença que cabem num encargo', () => {
  assert.deepEqual(lib.QUEM_ACOMPANHA.map(item => item.id), ['fravashi', 'daimon', 'bom-daimon', 'genio', 'anjo-da-guarda', 'escribas', 'fylgja', 'sagrado-anjo']);
  assert.deepEqual(readdirSync('public/compendio/guarda/cenas').sort(), lib.QUEM_ACOMPANHA.map(item => `${item.id}.webp`).sort());
  for (const item of lib.QUEM_ACOMPANHA) {
    const peso = statSync(`public${lib.desenhoDaGuarda(item.id)}`).size; assert.ok(peso > 3_000 && peso < 80_000, item.id); assert.match(item.observe, /\?$/);
    for (const campo of ['nome', 'de', 'quem', 'conta', 'naoE', 'naVida']) assert.ok(item[campo].length > 3, `${item.id}.${campo}`);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); }
    assert.ok(rotas.includes(`path="${new URL(item.atalho.para, 'https://app').pathname}"`), item.atalho.para);
  }
});

test('a página conta a história, não ensina a chamar ninguém e pede cuidado com voz que assusta', () => {
  const textos = JSON.stringify([lib.QUEM_ACOMPANHA, lib.LADO_A_LADO, lib.DE_DAIMON_A_DEMONIO]);
  assert.doesNotMatch(textos, /evoque|invoque|conjur|sacrif|trace o|chame o|use o selo/i); assert.match(lib.TEXTOS_DA_GUARDA.aviso, /profissional de saúde/); assert.match(ler('Guarda'), /TEXTOS_DA_GUARDA\.aviso/); assert.doesNotMatch(ler('Guarda'), /useAppStore|localStorage/);
  for (const { respostas } of lib.LADO_A_LADO) assert.equal(respostas.length, lib.COLUNAS.length);
  assert.equal(new Set(lib.FONTES_DA_GUARDA.map(item => item.url)).size, lib.FONTES_DA_GUARDA.length);
});

test('acha-se pela busca e pelas tradições', () => {
  assert.deepEqual(lib.buscarQuemAcompanha('daimon').map(item => item.id), ['daimon', 'bom-daimon']); assert.deepEqual(lib.buscarQuemAcompanha('GENIO').map(item => item.id), ['genio']); assert.equal(lib.buscarQuemAcompanha('ge').length, 0);
  const leva = ligacoes => ligacoes.some(item => item.para === '/altar?compendio=guarda');
  for (const id of ['abramelin', 'thelema', 'helenismo', 'paganismo-romano', 'greco-romana', 'judaismo', 'cristianismo', 'isla', 'zoroastrismo', 'paganismo-nordico-heathenry-asatru']) assert.ok(leva(lib.fichaPorId(id).ligacoes), id); assert.ok(leva(lib.temaPorId('anjos').ligacoes));
});
