import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Jardim (ADR-029), fase 2: o diário (marcos, notas e fotos), o espaço privado das fotos, a colheita no Caldeirão e o pedido às Listas.
const out = await build({ stdin: { contents: `export * from './src/lib/jardim/tipos'; export * from './src/lib/jardim/diario'; export * from './src/lib/jardim/foto'; export { diaDoJardim } from './src/lib/jardim/pontos';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';
  export { seloDaOrigem, corredorDaOrigem } from './src/lib/listas/origens'; export { retratoDoItem } from './src/lib/listas/retratos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const jardim = (f = fixture()) => { const s = () => f.core.getState(); return { f, s, planta: s().addPlanta({ nome: 'Manjericão', rega: { cadaDias: 2 } }) }; };
const FOTO = n => `foto:conta/${n}.jpg`;

test('anotar: pede marco, nota ou foto, recusa dia futuro e não mexe em ponto, relógio nem ciclo', () => {
  const { s, planta } = jardim();
  const antes = plain([s().user.xp_earth, s().user.totalScore, s().habits]);
  assert.throws(() => s().anotarNoDiario(planta.id, { dia: HOJE }), /marco ou escreva/);
  assert.throws(() => s().anotarNoDiario(planta.id, { dia: HOJE, nota: '   ' }), /marco ou escreva/);
  assert.throws(() => s().anotarNoDiario(planta.id, { dia: mais(1), marco: 'flor' }), /já chegou/);
  assert.throws(() => s().anotarNoDiario(planta.id, { dia: HOJE, marco: 'inventado' }), /marco/);
  assert.throws(() => s().anotarNoDiario('nao-existe', { dia: HOJE, marco: 'flor' }), /Planta não encontrada/);
  const flor = s().anotarNoDiario(planta.id, { dia: mais(-3), marco: 'flor', nota: ' abriu cedo ' });
  assert.deepEqual([flor.kind, flor.paiId, flor.marco, flor.nota, 'foto' in flor], ['diario', planta.id, 'flor', 'abriu cedo', false]);
  assert.equal(lib.diaDoJardim(s().jardimRegistros, mais(-3)).length, 0);
  s().acertarJardim();
  assert.deepEqual(plain([s().user.xp_earth, s().user.totalScore, s().habits]), antes);
});

test('a ordem: o diário do mais novo para o mais antigo, as fotos ao contrário, só da planta', () => {
  const { s, planta } = jardim(), outra = s().addPlanta({ nome: 'Outra', rega: { cadaDias: 7 } });
  s().anotarNoDiario(planta.id, { dia: mais(-1), foto: FOTO(2) });
  s().anotarNoDiario(planta.id, { dia: mais(-9), foto: FOTO(1) });
  s().anotarNoDiario(planta.id, { dia: HOJE, marco: 'folha' });
  s().anotarNoDiario(outra.id, { dia: HOJE, foto: FOTO(9) });
  assert.deepEqual(lib.diarioDe(s().jardimRegistros, planta.id).map(item => item.dia), [HOJE, mais(-1), mais(-9)]);
  assert.deepEqual(lib.fotosDaPlanta(s().jardimRegistros, planta.id).map(item => item.foto), [FOTO(1), FOTO(2)]);
});

test('editar mantém a foto e tira o que ficou vazio; apagar devolve só o arquivo dela', () => {
  const { s, planta } = jardim(), item = s().anotarNoDiario(planta.id, { dia: HOJE, foto: FOTO(1) });
  s().updateDiario(item.id, { dia: mais(-1), marco: 'muda', nota: 'duas raízes' });
  s().updateDiario(item.id, { dia: mais(-1), nota: '' });
  const [agora] = lib.diarioDe(s().jardimRegistros, planta.id);
  assert.deepEqual([agora.id, agora.dia, agora.foto, 'marco' in agora, 'nota' in agora], [item.id, mais(-1), FOTO(1), false, false]);
  const nota = s().anotarNoDiario(planta.id, { dia: HOJE, nota: 'só texto' });
  assert.throws(() => s().updateDiario(nota.id, { dia: HOJE }), /marco ou escreva/, 'sem foto, não pode ficar vazia');
  assert.deepEqual(plain(s().removerDoDiario(nota.id)), []);
  assert.deepEqual(plain(s().removerDoDiario(item.id)), [FOTO(1)]);
  assert.equal(s().jardimRegistros.length, 0);
});

test('tirar a planta leva o diário e devolve as fotos; as regas ficam e os pontos também', () => {
  const { s, planta } = jardim(), outra = s().addPlanta({ nome: 'Outra', rega: { cadaDias: 7 } });
  s().regarPlantas([planta.id]);
  const pontos = s().user.xp_earth;
  s().anotarNoDiario(planta.id, { dia: HOJE, foto: FOTO(1) }); s().anotarNoDiario(outra.id, { dia: HOJE, foto: FOTO(2) });
  assert.deepEqual(plain(s().removerPlanta(planta.id)), [FOTO(1)]);
  assert.deepEqual(s().jardimRegistros.map(item => item.kind).sort(), ['diario', 'rega']);
  s().acertarJardim();
  assert.equal(s().user.xp_earth, pontos);
  assert.deepEqual(plain(s().apagarTudoDoJardim()), [FOTO(2)]);
  assert.equal(s().user.xp_earth, pontos);
});

test('a colheita vai para "Em casa" uma vez, com o prazo que a pessoa deu', () => {
  const { s, planta } = jardim(), flor = s().anotarNoDiario(planta.id, { dia: HOJE, marco: 'flor' }), colheita = s().anotarNoDiario(planta.id, { dia: HOJE, marco: 'colheita' });
  assert.throws(() => s().guardarColheita(flor.id, { nome: 'Manjericão', validade: mais(3) }), /Só a colheita/);
  assert.throws(() => s().guardarColheita(colheita.id, { nome: 'Manjericão', validade: '' }));
  assert.ok(!lib.diarioDe(s().jardimRegistros, planta.id).some(item => item.emCasa), 'recusado, continua oferecendo');
  s().guardarColheita(colheita.id, { nome: 'Manjericão', validade: mais(3), quantidade: 2, unidade: 'maços' });
  assert.deepEqual(s().alimentosEmCasa.map(item => [item.nome, item.validade, item.quantidade, item.unidade]), [['Manjericão', mais(3), 2, 'maços']]);
  assert.throws(() => s().guardarColheita(colheita.id, { nome: 'Manjericão', validade: mais(3) }), /já está em casa/);
});

test('Listas: o Jardim escreve o que falta, com o selo dele, sem repetir', () => {
  const { s } = jardim();
  assert.equal(s().pedirNaLista({ modulo: 'jardim' }, ' Adubo ').jaEstava, false);
  assert.equal(s().pedirNaLista({ modulo: 'jardim' }, 'adubo').jaEstava, true);
  assert.throws(() => s().pedirNaLista({ modulo: 'jardim' }, ' '), /Escreva/);
  const itens = s().listasItens.filter(item => item.kind === 'item');
  assert.deepEqual(itens.map(item => [item.nome, item.corredor]), [['Adubo', 'outros']]);
  assert.equal(lib.seloDaOrigem({ espelhoItens: [], pantryFoods: [], moradaItens: [] }, itens[0]), 'Do Jardim');
  assert.ok(lib.retratoDoItem(itens[0]));
});

test('cópia e sincronização: o diário vira linha `diario` da planta e volta igual', async () => {
  const { f, s, planta } = jardim();
  s().anotarNoDiario(planta.id, { dia: HOJE, marco: 'folha', nota: 'nova', foto: FOTO(1) });
  const { backup } = await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  assert.equal(backup.stores.core.state.jardimRegistros[0].kind, 'diario');
  const core = lib.encodeCore(plain(f.core.persist.getOptions().partialize(s()))), fitness = plain(f.fitness.persist.getOptions().partialize(f.fitness.getState()));
  assert.deepEqual(plain(lib.decodeCore(plain(core)).jardimRegistros), plain(s().jardimRegistros));
  const linhas = lib.recordsFaithfully({ core, fitness });
  assert.deepEqual(linhas.filter(linha => linha.table === 'plant_records').map(linha => [linha.kind, linha.parentId]), [['diario', planta.id]]);
});

test('fotos: pasta da conta, nome sorteado, endereço guardado por um tempo, e só apaga o que é daqui', async () => {
  const chamadas = [];
  const cliente = { storage: { from: nome => ({
    upload: async (caminho, _foto, opcoes) => { chamadas.push(['upload', nome, opcoes.contentType]); return { error: null }; },
    createSignedUrl: async caminho => { chamadas.push(['url', nome]); return { data: { signedUrl: `https://x/${caminho}` } }; },
    remove: async caminhos => { chamadas.push(['remove', nome, caminhos]); return { data: caminhos, error: null }; },
    list: async () => ({ data: [], error: null }),
  }) } };
  const foto = await lib.enviarFotoDaPlanta(cliente, 'u1', new Blob(['x']));
  assert.match(foto, /^foto:u1\/[0-9a-f-]{36}\.jpg$/);
  assert.equal(await lib.urlDaFotoDaPlanta(cliente, foto, 0), `https://x/${foto.slice(5)}`);
  await lib.urlDaFotoDaPlanta(cliente, foto, 1000);
  assert.equal(chamadas.filter(([qual]) => qual === 'url').length, 1, 'não pede de novo');
  await lib.urlDaFotoDaPlanta(cliente, foto, 3_600_000);
  assert.equal(chamadas.filter(([qual]) => qual === 'url').length, 2, 'vencido, renova');
  await lib.apagarFotosDasPlantas(cliente, [foto, 'morada:u1/nota.pdf']);
  assert.deepEqual(chamadas.at(-1), ['remove', 'plantas', [foto.slice(5)]]);
  await assert.rejects(() => lib.enviarFotoDaPlanta({ storage: { from: () => ({ upload: async () => ({ error: new Error('x') }) }) } }, 'u1', new Blob(['x'])), /Não foi possível guardar/);
  await lib.apagarFotosDasPlantasDaConta(cliente, 'u1');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
test('o servidor: espaço privado `plantas`, só para a pasta da própria conta', async () => {
  const { rows: [balde] } = await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'plantas'`);
  assert.deepEqual([balde.public, Number(balde.file_size_limit), balde.allowed_mime_types], [false, 1048576, ['image/jpeg']]);
  const { rows } = await db.query(`select polname from pg_policy where polname like 'plantas_%' order by polname`);
  assert.deepEqual(rows.map(linha => linha.polname), ['plantas_apagar_as_proprias', 'plantas_enviar_as_proprias', 'plantas_ver_as_proprias']);
});
