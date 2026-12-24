import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Altar (ADR-031), fase 3: objetos consagrados. Nada paga por si; a história só mostra o que andou junto; apagar mantém o diário.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/consagrados'; export * from './src/lib/altar/foto'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { diarioDoAltar } from './src/lib/altar/tipos'; export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const novo = (f = fixture()) => ({ f, s: () => f.core.getState() });
const anel = { nome: ' Anel da avó ', tipo: 'anel', paraQue: 'Coragem', poder: 'coragem' };
const FOTO = n => `foto:conta/${n}.jpg`;

test('cadastro: limpa o texto, pede o que o poder precisa e recusa o que não vale', () => {
  const { s } = novo(), objeto = s().addConsagrado(anel);
  assert.deepEqual(plain(objeto), { id: objeto.id, kind: 'consagrado', nome: 'Anel da avó', tipo: 'anel', paraQue: 'Coragem', dia: HOJE, poder: 'coragem', cadastro: HOJE });
  assert.throws(() => s().addConsagrado({ ...anel, nome: ' ' }), /nome/);
  assert.throws(() => s().addConsagrado({ ...anel, tipo: 'navio' }), /tipo/);
  assert.throws(() => s().addConsagrado({ ...anel, dia: mais(1) }), /já chegou/);
  assert.throws(() => s().addConsagrado({ ...anel, poder: 'compromisso' }), /oração/);
  assert.throws(() => s().addConsagrado({ ...anel, poder: 'foco', frase: ' ' }), /intenção/);
  assert.throws(() => s().addConsagrado({ ...anel, poder: 'sono', hora: '25:00' }), /hora/);
  assert.throws(() => s().addConsagrado({ ...anel, renovaEmMeses: 2 }), /renovar/);
  assert.throws(() => s().addConsagrado({ ...anel, foto: 'https://x/a.jpg' }), /inválida/);
  const terco = s().addConsagrado({ nome: 'Terço', tipo: 'terco', poder: 'compromisso', frase: 'Rezar à noite', hora: '10:00', alvoId: 'sumiu', pecaId: 'sumiu', ritualId: 'sumiu', baralhoId: 'sumiu' });
  assert.deepEqual([terco.frase, terco.hora, terco.alvoId, terco.pecaId, terco.ritualId, terco.baralhoId], ['Rezar à noite', undefined, undefined, undefined, undefined, undefined]);
  assert.ok(lib.PODERES.every(poder => poder.oQueFaz) && new Set(lib.PODERES.map(poder => poder.id)).size === lib.PODERES.length);
});

test('nada paga: cadastrar, estar com ele e renovar; só o ritual paga, uma vez', () => {
  const { s } = novo(), antes = s().user.totalScore, objeto = s().addConsagrado(anel);
  s().marcarComigo(objeto.id, true); s().marcarComigo(objeto.id, true); s().renovarConsagrado(objeto.id);
  assert.deepEqual([s().user.totalScore, s().altarRegistros.length, s().altarRegistros[0].id], [antes, 1, `comigo:${objeto.id}:${HOJE}`]);
  assert.equal(lib.diarioDoAltar(s().altarRegistros).length, 0, 'estar com ele não vira linha do diário');
  const ritual = s().addRitual({ nome: 'Consagrar', passos: [{ tipo: 'palavra', texto: 'Diga.' }] });
  s().registrarRitual(ritual.id);
  assert.equal(s().user.totalScore, antes + 5);
  s().marcarComigo(objeto.id, false);
  assert.deepEqual([s().altarRegistros.length, s().user.totalScore], [1, antes + 5]);
});

test('renovar: soma meses no fim do mês, só pergunta, e guarda cada dia uma vez', () => {
  assert.deepEqual([lib.somarMeses('2027-01-31', 1), lib.somarMeses('2028-01-31', 1), lib.somarMeses('2026-11-30', 3), lib.somarMeses('2026-12-23', 12)], ['2027-02-28', '2028-02-29', '2027-02-28', '2027-12-23']);
  const { s } = novo(), { id } = s().addConsagrado({ ...anel, dia: mais(-40), renovaEmMeses: 1 }), atual = () => s().altarItens.find(item => item.id === id);
  assert.equal(lib.perguntaRenovar(atual(), HOJE), true);
  s().renovarConsagrado(id); s().renovarConsagrado(id);
  assert.deepEqual([plain(atual().renovado), lib.ultimaConsagracao(atual()), lib.perguntaRenovar(atual(), HOJE)], [[HOJE], HOJE, false]);
  s().updateConsagrado(id, { ...anel, dia: mais(-40), renovaEmMeses: 1 });
  assert.deepEqual(plain(atual().renovado), [HOJE], 'mudar a ficha não perde as renovações');
  s().pararDeRenovar(id);
  assert.equal(lib.renovarEm(atual()), null);
});

test('com você: o que a pessoa marcou e o "Usei hoje" da peça ligada; guardado não aparece', () => {
  const { f, s } = novo(), peca = { id: 'p1', kind: 'peca', nome: 'Anel', categoria: 'acessorio', cadastro: HOJE };
  f.core.setState({ espelhoItens: [peca, { id: `uso:${HOJE}`, kind: 'uso', dia: HOJE, pecaIds: ['p1'] }] });
  const vestido = s().addConsagrado({ ...anel, pecaId: 'p1' }), pedra = s().addConsagrado({ nome: 'Quartzo', tipo: 'cristal' });
  const comigo = () => lib.comigoNoDia(s().altarItens, s().altarRegistros, s().espelhoItens, HOJE).map(item => item.nome);
  assert.deepEqual(comigo(), ['Anel da avó']);
  s().marcarComigo(pedra.id, true);
  assert.deepEqual(comigo(), ['Anel da avó', 'Quartzo']);
  s().guardarConsagrado(pedra.id, true);
  assert.deepEqual(comigo(), ['Anel da avó']);
  assert.throws(() => s().marcarComigo(pedra.id, true), /guardado/);
  assert.equal(lib.diasCom(vestido, s().altarRegistros, s().espelhoItens).length, 1);
});

test('história: conta os dias, as práticas desses dias e a Maré só com três dias', () => {
  const { s } = novo(), { id } = s().addConsagrado({ ...anel, dia: mais(-9) }), objeto = () => s().altarItens.find(item => item.id === id);
  [-3, -2, -1].forEach(dia => s().marcarComigo(id, true, mais(dia)));
  s().registrarPratica('oracao', { dia: mais(-1) }); s().registrarPratica('oracao', { dia: mais(-2) }); s().registrarPratica('trataka', { dia: mais(-8) });
  const mares = [-3, -2, -1].map((dia, i) => ({ id: `m${i}`, dia: mais(dia), valor: i, registradoEm: `${mais(dia)}T12:00:00Z` }));
  assert.deepEqual(plain(lib.historiaDo(objeto(), s().altarRegistros, [], mares)), { dias: 3, ultimo: mais(-1), praticas: [{ nome: 'Oração', vezes: 2 }], mare: { media: 1, dias: 3 } });
  assert.equal(lib.historiaDo(objeto(), s().altarRegistros, [], mares.slice(1)).mare, undefined);
});

test('coragem: o vencido primeiro, depois o mais antigo; o que é para depois não entra', () => {
  const encargo = (id, criado, dueDate, isCompleted = false) => ({ id, title: id, isCompleted, dueDate, createdAt: `${mais(criado)}T12:00:00Z` });
  const lista = [encargo('novo', -1), encargo('velho', -30), encargo('futuro', -90, mais(5)), encargo('feito', -99, undefined, true)];
  assert.equal(lib.encargoQueEspera(lista, HOJE).id, 'velho');
  assert.equal(lib.encargoQueEspera([...lista, encargo('vencido', -2, mais(-1))], HOJE).id, 'vencido');
  assert.equal(lib.encargoQueEspera([lista[2], lista[3]], HOJE), undefined);
});

test('apagar: sai a ficha e os dias, ficam o diário e os pontos, e a loja devolve as fotos', () => {
  const { s } = novo(), { id } = s().addConsagrado({ ...anel, foto: FOTO(1) });
  assert.deepEqual(plain(s().updateConsagrado(id, { ...anel, foto: FOTO(2) })), [FOTO(1)]);
  assert.deepEqual(plain(s().updateConsagrado(id, { ...anel, foto: FOTO(2) })), []);
  s().marcarComigo(id, true); s().registrarPratica('oracao');
  const pontos = s().user.totalScore;
  assert.deepEqual(plain(s().removerConsagrado(id)), [FOTO(2)]);
  assert.deepEqual([s().altarItens.length, s().altarRegistros.map(item => item.kind).join(), s().user.totalScore], [0, 'feito', pontos]);
  s().addConsagrado({ ...anel, foto: FOTO(3) });
  assert.deepEqual([plain(s().apagarTudoDoAltar()), s().altarItens.length, s().user.totalScore], [[FOTO(3)], 0, pontos]);
});

test('foto: vai para a pasta da conta, com endereço temporário, e sai do espaço privado', async () => {
  const chamadas = [], cliente = { storage: { from: balde => ({
    upload: async caminho => { chamadas.push(['upload', balde, caminho]); return { error: null }; },
    createSignedUrl: async caminho => { chamadas.push(['url', balde, caminho]); return { data: { signedUrl: `https://x/${caminho}` } }; },
    remove: async caminhos => { chamadas.push(['remove', balde, caminhos]); return { error: null }; },
  }) } };
  const foto = await lib.enviarFotoDoObjeto(cliente, 'conta', new Blob(['x']));
  assert.match(foto, /^foto:conta\/[0-9a-f-]+\.jpg$/);
  assert.equal(await lib.urlDaFotoDoObjeto(cliente, foto), await lib.urlDaFotoDoObjeto(cliente, foto));
  assert.equal(chamadas.filter(([nome]) => nome === 'url').length, 1);
  await lib.apagarFotosDosObjetos(cliente, [foto, 'outra']);
  assert.deepEqual(chamadas.at(-1), ['remove', 'praticas', [foto.slice(5)]]);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const salvo = f => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
const clienteDe = userId => ({ auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) }, rpc: async (name, args) => {
  try {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
  } catch (error) { return { data: null, error: { message: error.message } }; }
} });
const aparelhoDe = (userId, { f, s }) => {
  const sync = lib.createRecordSync({ transport: lib.createSyncTransport(clienteDe(userId), userId), base: lib.memoryBase(), readSaved: () => salvo(f),
    writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
  return { s, sync: () => sync.sync() };
};

test('servidor: aceita os tipos novos, o espaço das fotos é privado e dois aparelhos marcam o mesmo dia uma vez só', async () => {
  const { rows: [balde] } = await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'praticas'`);
  assert.deepEqual([balde.public, Number(balde.file_size_limit), balde.allowed_mime_types], [false, 1048576, ['image/jpeg']]);
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const casa = novo(), { id } = casa.s().addConsagrado(anel), celular = aparelhoDe(userId, casa), note = aparelhoDe(userId, novo());
  const linhas = lib.recordsFaithfully(salvo(casa.f));
  assert.ok(linhas?.some(linha => linha.table === 'practice_items' && linha.kind === 'consagrado'));
  await celular.sync(); await note.sync();
  celular.s().marcarComigo(id, true); note.s().marcarComigo(id, true);
  for (let i = 0; i < 2; i++) { await celular.sync(); await note.sync(); }
  assert.deepEqual([plain(celular.s().altarItens), plain(celular.s().altarRegistros)], [plain(note.s().altarItens), plain(note.s().altarRegistros)]);
  assert.equal(note.s().altarRegistros.length, 1);
});
