import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Altar (ADR-031), a loja: caminhos, rituais, diário e palpites; apagar não mexe no diário (os pontos estão em altar-pontos.test.mjs), cópias e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/tipos'; export * from './src/lib/altar/modelos'; export * from './src/lib/altar/roda'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const novo = (f = fixture()) => ({ f, s: () => f.core.getState() });
const vela = { nome: ' Vela ', intencao: 'Proteção', passos: [{ tipo: 'gesto', texto: 'Acenda a vela.' }, { tipo: 'meditacao', texto: 'Olhe a chama.', elemento: 'fogo', minutos: 3 }, { tipo: 'palavra', texto: '  ' }], associacoes: ['Lua cheia', ' lua ', '', 'Lua cheia'] };

test('caminhos: um toque escolhe, outro tira; ajustar guarda as palavras; o ritual ligado fica, sem o caminho', () => {
  const { s } = novo();
  s().alternarCaminho('umbanda');
  const [caminho] = s().altarItens;
  assert.deepEqual([caminho.id, caminho.nome], ['caminho:umbanda', 'Umbanda']);
  s().updateCaminho(caminho.id, { nome: 'Outro', verbo: ' firmar ', elementos: { fogo: 'Vela', ar: ' ' } });
  assert.deepEqual(plain(s().altarItens[0]), { id: 'caminho:umbanda', kind: 'caminho', nome: 'Umbanda', catalogo: 'umbanda', verbo: 'firmar', elementos: { fogo: 'Vela' }, cadastro: HOJE });
  const ritual = s().addRitual({ ...vela, caminhoId: caminho.id });
  s().alternarCaminho('umbanda');
  assert.deepEqual([s().altarItens.length, s().altarItens[0].id, s().altarItens[0].caminhoId], [1, ritual.id, undefined]);
  assert.throws(() => s().alternarCaminho('nao-existe'), /não encontrado/);
  assert.throws(() => s().addCaminho({ nome: ' ' }), /nome/);
  assert.equal(s().addCaminho({ nome: 'O meu' }).catalogo, undefined);
});

test('ritual: limpa o que veio vazio, recusa o que não vale e edita sem perder o cadastro', () => {
  const { s } = novo(), ritual = s().addRitual(vela);
  assert.deepEqual([ritual.nome, ritual.passos.length, plain(ritual.associacoes)], ['Vela', 2, ['Lua cheia', 'lua']]);
  assert.throws(() => s().addRitual({ ...vela, nome: '' }), /nome/);
  assert.throws(() => s().addRitual({ ...vela, passos: [] }), /passo/);
  assert.throws(() => s().addRitual({ ...vela, passos: [{ tipo: 'gesto', texto: 'x', minutos: 0 }] }), /minutos/);
  assert.throws(() => s().addRitual({ ...vela, passos: Array.from({ length: lib.LIMITES.passos + 1 }, () => ({ tipo: 'gesto', texto: 'x' })) }), /passos/);
  assert.equal(s().altarItens.length, 1, 'o que é recusado não deixa nada');
  s().guardarRitual(ritual.id, true);
  s().updateRitual(ritual.id, { nome: 'Vela branca', passos: ritual.passos });
  assert.deepEqual([s().altarItens[0].nome, s().altarItens[0].guardado, s().altarItens[0].cadastro, s().altarItens[0].passos[0].id], ['Vela branca', true, HOJE, ritual.passos[0].id]);
  s().guardarRitual(ritual.id, false);
  assert.ok(!('guardado' in s().altarItens[0]));
  for (const modelo of lib.MODELOS) assert.equal(s().addRitual({ ...modelo, modelo: modelo.id }).modelo, modelo.id);
});

test('fazer anota no diário com os elementos certos e não mexe em Prana nem em encargo; apagar o ritual não mexe no diário nem nos pontos', () => {
  const { s } = novo(), conta = () => plain({ prana: s().user.pranaLevel, tasks: s().tasks }), antes = conta(), ritual = s().addRitual(vela);
  const feito = s().registrarRitual(ritual.id, { nota: ' calma ', sentir: 'leve' }), pratica = s().registrarPratica('trataka', { dia: mais(-1) });
  assert.deepEqual([feito.nome, plain(feito.elementos), feito.intencao, feito.nota, feito.dia], ['Vela', ['agua', 'fogo'], 'Proteção', 'calma', HOJE]);
  assert.deepEqual([plain(pratica.elementos), pratica.dia], [['agua', 'fogo'], mais(-1)]);
  assert.throws(() => s().registrarPratica('trataka', { dia: mais(1) }), /já chegou/);
  assert.throws(() => s().registrarPratica('nada'), /não encontrada/);
  const pontos = s().user.totalScore;
  assert.ok(pontos > 0);
  s().removerRitual(ritual.id);
  assert.equal(s().user.totalScore, pontos);
  assert.deepEqual(lib.diarioDoAltar(s().altarRegistros).map(item => item.nome), ['Vela', pratica.nome]);
  assert.deepEqual(conta(), antes);
});

test('o retorno guarda o dia em que foi escrito; o palpite é conferido e reaberto; apagar tudo limpa só o Altar e deixa os pontos', () => {
  const { s } = novo(), feito = s().registrarPratica('oracao');
  s().updateFeito(feito.id, { nota: 'n', sentir: 'igual', retorno: 'Veio a resposta.' });
  assert.deepEqual(plain(s().altarRegistros[0].retorno), { dia: HOJE, texto: 'Veio a resposta.' });
  s().updateFeito(feito.id, { retorno: '' });
  assert.ok(!('retorno' in s().altarRegistros[0]) && !('nota' in s().altarRegistros[0]));
  const palpite = s().addPalpite('Vai chover');
  assert.throws(() => s().addPalpite(' '));
  s().conferirPalpite(palpite.id, 'parte');
  assert.equal(lib.palpitesAbertos(s().altarRegistros).length, 0);
  s().conferirPalpite(palpite.id, null);
  assert.equal(lib.palpitesAbertos(s().altarRegistros).length, 1);
  assert.throws(() => s().updateFeito(palpite.id, {}), /não encontrado/);
  s().removerDoDiarioDoAltar(palpite.id);
  assert.equal(s().altarRegistros.length, 1);
  s().alternarCaminho('umbanda');
  const pontos = s().user.totalScore;
  s().apagarTudoDoAltar();
  assert.deepEqual([s().altarItens.length, s().altarRegistros.length, s().user.totalScore], [0, 0, pontos]);
});

test('roda do ano: qualquer pessoa liga, com ou sem caminho; "Celebrei" anota e paga uma vez por festa; desligar mantém o diário', () => {
  const { s } = novo();
  assert.throws(() => s().registrarFesta('samhain:2027'), /perto/);
  s().observarRoda({ observa: ['nova', 'sabas', 'cheia'], hemisferio: 'south' });
  assert.deepEqual(plain(lib.rodaDe(s().altarItens)), { id: 'roda', kind: 'roda', observa: ['sabas', 'cheia', 'nova'], hemisferio: 'south', cadastro: HOJE });
  const festas = lib.festasEntre(lib.rodaDe(s().altarItens), mais(-3), mais(120)), perto = festas.find(festa => lib.podeAnotar(festa, HOJE)), longe = festas.find(festa => !lib.podeAnotar(festa, HOJE));
  assert.throws(() => s().registrarFesta(longe.chave), /perto/);
  if (perto) {
    s().registrarFesta(perto.chave); s().registrarFesta(perto.chave);
    assert.deepEqual([s().altarRegistros.length, s().altarRegistros[0].festa, s().altarRegistros[0].dia], [1, perto.chave, HOJE]);
    assert.ok(lib.festaAnotada(s().altarRegistros, perto.chave));
    assert.equal(s().habits.find(habit => habit.id === 'altar-dia').completions[0].xpAwarded, 5);
  }
  s().observarRoda({ observa: [], hemisferio: 'south' });
  assert.deepEqual([s().altarItens.length, s().altarRegistros.length], [0, perto ? 1 : 0]);
});

const cheio = () => { const casa = novo(), { s } = casa; s().alternarCaminho('umbanda'); s().observarRoda({ observa: ['sabas'], hemisferio: 'south' }); const ritual = s().addRitual(vela); s().registrarRitual(ritual.id); s().addPalpite('Vai chover'); return { ...casa, ritual }; };
const salvo = f => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
test('cópias: o Altar entra no que é salvo, volta igual e passa na conferência da cópia de segurança', async () => {
  const { f, s } = cheio(), { backup } = await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  assert.deepEqual([backup.stores.core.state.altarItens.length, backup.stores.core.state.altarRegistros.length], [3, 2]);
  const { core, fitness } = salvo(f), volta = lib.decodeCore(plain(core));
  assert.deepEqual([plain(volta.altarItens), plain(volta.altarRegistros)], [plain(s().altarItens), plain(s().altarRegistros)]);
  const linhas = lib.recordsFaithfully({ core, fitness });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  const tipos = tabela => linhas.filter(linha => linha.table === tabela).map(linha => linha.kind).sort();
  assert.deepEqual([tipos('practice_items'), tipos('practice_records')], [['caminho', 'ritual', 'roda'], ['feito', 'palpite']]);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor e o app conhecem as mesmas tabelas, e as do Altar ficam fechadas', async () => {
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.deepEqual([...tabelas].sort(), [...lib.SYNC_TABLES].sort());
  for (const tabela of ['practice_items', 'practice_records']) {
    const { rows: [linha] } = await db.query(`select has_table_privilege('authenticated', $1, 'select') as logado, has_table_privilege('anon', $1, 'select') as anonimo,
      (select relrowsecurity from pg_class where oid = $1::regclass) as rls`, [`progress_sync.${tabela}`]);
    assert.deepEqual([linha.logado, linha.anonimo, linha.rls], [false, false, true], tabela);
  }
});

const clienteDe = userId => ({ auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) }, rpc: async (name, args) => {
  try {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
  } catch (error) { return { data: null, error: { message: error.message } }; }
} });
function aparelhoDe(userId, { f, s }) {
  const sync = lib.createRecordSync({ transport: lib.createSyncTransport(clienteDe(userId), userId), base: lib.memoryBase(), readSaved: () => salvo(f),
    writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
  return { s, sync: () => sync.sync() };
}

test('dois aparelhos: cada um anota uma coisa e os dois ficam com as duas; outra conta não vê nada', async () => {
  const userId = randomUUID(), outra = randomUUID();
  for (const id of [userId, outra]) await db.query('insert into auth.users(id) values($1)', [id]);
  const casa = cheio(), celular = aparelhoDe(userId, casa), note = aparelhoDe(userId, novo()), alheio = aparelhoDe(outra, novo());
  await celular.sync(); await note.sync(); await alheio.sync();
  assert.deepEqual([note.s().altarItens.length, note.s().altarRegistros.length, alheio.s().altarItens.length, alheio.s().altarRegistros.length], [3, 2, 0, 0]);
  celular.s().registrarPratica('oracao'); note.s().registrarPratica('trataka'); note.s().removerRitual(casa.ritual.id);
  for (let i = 0; i < 2; i++) { await celular.sync(); await note.sync(); }
  const ver = ({ s }) => [s().altarItens.map(item => item.id).sort(), s().altarRegistros.map(item => item.id).sort()];
  assert.deepEqual(ver(celular), ver(note));
  assert.deepEqual([celular.s().altarItens.length, celular.s().altarRegistros.length], [2, 4]);
});
