import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Jardim (ADR-029, fase 3): o aviso de planta que faz mal aos bichos.
const out = await build({ stdin: { contents: `export * from './src/lib/jardim/toxicas'; export { ESPECIES } from './src/lib/bestiario/tipos'; export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ids = nome => lib.sugestoesPeloNome(nome).map(item => item.id);

test('a lista: ids únicos, cada planta com efeito, fonte e ao menos um bicho, sem repetir o bicho nos dois níveis', () => {
  assert.equal(new Set(lib.TOXICAS.map(item => item.id)).size, lib.TOXICAS.length);
  const especies = new Set(lib.ESPECIES.map(item => item.id));
  for (const item of lib.TOXICAS) {
    const grave = item.grave ?? [], mal = item.mal ?? [];
    assert.ok(item.efeito && item.cientifico && item.fontes.length && grave.length + mal.length, item.id);
    assert.ok(item.fontes.every(fonte => lib.FONTES[fonte]), item.id);
    assert.ok([...grave, ...mal].every(especie => especies.has(especie)), item.id);
    assert.ok(!grave.some(especie => mal.includes(especie)), item.id);
    assert.ok(item.id !== lib.FORA_DA_LISTA && /^[a-z-]{1,40}$/.test(item.id), item.id);
    assert.deepEqual(lib.sugestoesPeloNome(item.nome).includes(item), true, `o próprio nome acha ${item.id}`);
  }
});

test('o que não pode mudar sem reler a fonte: os perigos graves', () => {
  const grave = Object.fromEntries(lib.TOXICAS.filter(item => item.grave).map(item => [item.id, item.grave.join(' ')]));
  const todos = 'cachorro gato ave roedor', doisSo = 'cachorro gato';
  assert.deepEqual(grave, {
    lirio: 'gato', 'lirio-de-um-dia': 'gato', cica: doisSo, espirradeira: todos, 'rosa-do-deserto': todos, 'flor-da-fortuna': todos, azaleia: todos, gloriosa: todos, ciclame: todos,
    amarilis: todos, clivia: todos, narciso: todos, jacinto: todos, tulipa: todos, camara: doisSo, cinamomo: 'cachorro ave roedor', mamona: doisSo, nandina: doisSo, 'cebola-e-alho': doisSo, abacateiro: 'ave roedor', filodendro: 'gato',
  });
});

test('o nome escrito à mão: acento, hífen, plural e apelido no meio; nome comprido ganha do curto', () => {
  assert.deepEqual(ids('Jiboia da sala'), ['jiboia']);
  assert.deepEqual(ids('GIBÓIA'), ['jiboia']);
  assert.deepEqual(ids('hera-do-diabo'), ['jiboia']);
  assert.deepEqual(ids('Espadas de São Jorge'), ['espada-de-sao-jorge']);
  assert.deepEqual(ids('espada de santa bárbara'), ['espada-de-sao-jorge']);
  assert.deepEqual(ids("Pau d’água do quarto"), ['dracena']);
  assert.deepEqual(ids('Lírio da paz'), ['lirio-da-paz']);
  assert.deepEqual(ids('Mamoneira'), []);
  assert.deepEqual(ids('mamonas'), ['mamona']);
  assert.deepEqual(ids('cebolinhas'), ['cebola-e-alho']);
});

test('nome que serve a mais de uma planta pergunta, com a mais séria antes', () => {
  assert.deepEqual(ids('Lírios brancos'), ['lirio', 'lirio-de-um-dia', 'lirio-da-paz']);
  assert.deepEqual(ids('Açucena'), ['lirio', 'amarilis']);
});

test('não confunde pedaço de palavra nem inventa', () => {
  for (const nome of ['Galho seco', 'Herança da avó', 'Samambaia', 'Clorofito', 'Manjericão', 'Zamioculca', 'Rosa', 'Orquídea', '', '   ']) assert.deepEqual(ids(nome), [], nome);
});

test('o aviso fala dos bichos da casa: grave manda, e bicho sem informação não some', () => {
  const lirio = lib.toxicaPorId('lirio');
  assert.equal(lib.avisoPara(lirio, []), null, 'sem bicho, sem aviso');
  const dois = lib.avisoPara(lirio, ['cachorro', 'gato', 'gato']);
  assert.deepEqual([dois.nivel, dois.titulo], ['grave', 'Perigo grave para gatos']);
  assert.ok(dois.linhas.includes('Também faz mal a cachorros.'));
  assert.deepEqual([lib.avisoPara(lirio, ['cachorro']).nivel, lib.avisoPara(lirio, ['cachorro']).titulo], ['mal', 'Faz mal a cachorros']);
  const jabuti = lib.avisoPara(lirio, ['reptil']);
  assert.deepEqual([jabuti.nivel, jabuti.titulo], ['sem-informacao', 'Faz mal a gatos e cachorros']);
  assert.match(jabuti.linhas.at(-1), /Não achamos informação sobre répteis/);
});

test('o app nunca diz que uma planta é segura', () => {
  for (const arquivo of ['src/lib/jardim/toxicas.ts', 'src/components/jardim/AvisoDaPlanta.tsx', 'src/components/jardim/FolhaDaPlanta.tsx', 'src/components/jardim/Plantas.tsx']) {
    const linhas = readFileSync(arquivo, 'utf8').split('\n').filter(linha => /segur[ao]|não tóxica|inofensiv/i.test(linha) && !/não quer dizer|nunca diz/.test(linha));
    assert.deepEqual(linhas, [], arquivo);
  }
});

test('a resposta fica na planta, sobrevive a editar e sincronizar, e não mexe em pontos', () => {
  const f = fixture(), s = () => f.core.getState(), antes = s().user.xp_earth, rega = { cadaDias: 7 };
  const planta = s().addPlanta({ nome: 'Lírio', rega, especie: 'lirio' });
  assert.equal(lib.toxicidadeDaPlanta(planta).toxica.id, 'lirio');
  s().updatePlanta(planta.id, { ...planta, nome: 'Lírio da varanda' });
  assert.equal(s().jardimItens.find(item => item.id === planta.id).especie, 'lirio');
  s().updatePlanta(planta.id, { ...planta, especie: lib.FORA_DA_LISTA });
  assert.deepEqual(lib.toxicidadeDaPlanta(s().jardimItens.find(item => item.id === planta.id)), { toxica: undefined, sugestoes: [] }, 'respondeu: não pergunta de novo');
  s().updatePlanta(planta.id, { nome: 'Lírio', rega });
  assert.equal('especie' in s().jardimItens.find(item => item.id === planta.id), false);
  s().updatePlanta(planta.id, { nome: 'Lírio', rega, especie: 'planta-de-versao-nova' });
  assert.equal(s().jardimItens.find(item => item.id === planta.id).especie, 'planta-de-versao-nova');
  const core = lib.encodeCore(JSON.parse(JSON.stringify(f.core.persist.getOptions().partialize(s()))));
  const linha = lib.recordsFaithfully({ core, fitness: JSON.parse(JSON.stringify(f.fitness.persist.getOptions().partialize(f.fitness.getState()))) }).find(item => item.table === 'plant_items');
  assert.match(JSON.stringify(linha), /planta-de-versao-nova/);
  assert.equal(s().user.xp_earth, antes);
});
