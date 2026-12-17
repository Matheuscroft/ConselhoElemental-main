import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Laços (ADR-019), fase 1: Faz tempo, datas, o que apagar leva junto, dois aparelhos e nenhum ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/lacos/regras'; export * from './src/lib/lacos/datas';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const HOJE = '2026-12-17';

const pessoa = (id, extra = {}) => ({ id, kind: 'pessoa', apelido: id, circulo: 'amigos', datas: [], lembrar: [], ritmo: { dias: 30, tipo: 'ver' }, guardada: false, ...extra });
const grupo = (id, membros, extra = {}) => ({ id, kind: 'grupo', nome: id, simbolo: 'casa', cor: '#8BCEE3', membros, lembrar: [], ritmo: { dias: 30, tipo: 'ver' }, ...extra });
const momento = (id, pessoas, extra = {}) => ({ id, kind: 'momento', tipo: 'role', situacao: 'aconteceu', dia: '2026-09-01', pessoas, ...extra });

test('Faz tempo: ordem por atraso sobre o ritmo; guardada, combinado, "Hoje não" e sem registro ficam de fora', () => {
  const itens = [pessoa('Bia'), pessoa('Caio', { ritmo: { dias: 7, tipo: 'ver' } }), pessoa('Duda', { guardada: true }),
    pessoa('Edu'), pessoa('Fê', { hojeNaoAte: '2026-12-20' }), pessoa('Gil'), pessoa('Hel', { ritmo: null })];
  const momentos = [momento('1', ['Bia', 'Caio', 'Duda', 'Edu', 'Fê', 'Hel']), momento('2', ['Edu'], { situacao: 'combinado', dia: '2026-12-30' })];
  assert.deepEqual(lib.fazTempo({ itens, momentos }, HOJE).map(s => s.nome), ['Caio', 'Bia']);
});

test('a resposta do cadastro conta só enquanto não há momento, e o convite não inventa um prazo', () => {
  const ana = pessoa('Ana', { ultimaVezInformada: { resposta: 'meses', em: HOJE } });
  const [saudade] = lib.fazTempo({ itens: [ana], momentos: [] }, HOJE);
  assert.equal(lib.convite(saudade), 'Faz um tempo que você e Ana não se veem');
  assert.deepEqual(lib.fazTempo({ itens: [ana], momentos: [momento('1', ['Ana'], { dia: HOJE })] }, HOJE), []);
});

test('ligação não conta como ver nem como o grupo junto', () => {
  const lacos = { itens: [grupo('turma', ['Bia'])], momentos: [momento('1', ['Bia']), momento('2', ['Bia'], { tipo: 'ligacao', dia: '2026-12-16', grupoId: 'turma' })] };
  assert.equal(lib.ultimaVezViu(lacos, 'Bia'), '2026-09-01');
  assert.equal(lib.ultimaVezFalou(lacos, 'Bia'), '2026-12-16');
  assert.equal(lib.ultimaVezJuntos(lacos, 'turma'), undefined);
});

test('29 de fevereiro aparece em 28 nos anos comuns, e pessoa guardada fica fora das datas', () => {
  const itens = [pessoa('Bia', { aniversario: { dia: 29, mes: 2, ano: 2000 } }), pessoa('Caio', { guardada: true, aniversario: { dia: 1, mes: 3 } })];
  const datas = lib.proximasDatas({ itens, momentos: [] }, '2027-02-20');
  assert.deepEqual(datas.map(d => [d.pessoa.id, d.quando, d.deslocada, d.anos]), [['Bia', '2027-02-28', true, 27]]);
  assert.equal(lib.proximaOcorrencia({ dia: 29, mes: 2 }, '2028-02-20').quando, '2028-02-29');
});

test('apagar pessoa e grupo na loja: só some o que era só dela; o grupo não leva ninguém', () => {
  const f = fixture(), s = () => f.core.getState();
  for (const item of [pessoa('Bia'), pessoa('Caio'), grupo('turma', ['Bia', 'Caio'])]) s().guardarItemDoLacos(item);
  s().guardarMomentoDoLacos(momento('so-bia', ['Bia']));
  s().guardarMomentoDoLacos(momento('dos-dois', ['Bia', 'Caio'], { grupoId: 'turma' }));
  s().apagarPessoaDoLacos('Bia');
  assert.deepEqual(s().lacosMomentos.map(m => [m.id, m.pessoas]), [['dos-dois', ['Caio']]]);
  assert.deepEqual(s().lacosItens.find(i => i.id === 'turma').membros, ['Caio']);
  s().apagarGrupoDoLacos('turma');
  assert.deepEqual(s().lacosItens.map(i => i.id), ['Caio']);
  assert.equal(s().lacosMomentos.length, 1);
  assert.equal(s().lacosMomentos[0].grupoId, undefined);
});

test('nada do Laços mexe em XP, pontos ou ciclos', () => {
  const f = fixture(), s = () => f.core.getState();
  // Tudo o que a loja salva, menos as listas do próprio módulo: XP, Prana, encargos e ciclos incluídos.
  const resto = () => { const salvo = plain(f.core.persist.getOptions().partialize(s())); delete salvo.lacosItens; delete salvo.lacosMomentos; return salvo; };
  const antes = resto();
  s().guardarItemDoLacos(pessoa('Bia'));
  s().guardarMomentoDoLacos(momento('1', ['Bia']));
  assert.equal(s().jaNosFalamosNoLacos({ tipo: 'pessoa', pessoa: s().lacosItens[0] }), true);
  assert.ok(s().lacosItens[0].hojeNaoAte);
  assert.deepEqual(resto(), antes);
});

test('os aniversários do Temporal são reconhecidos pelo título e pela repetição anual', () => {
  const achados = lib.aniversariosDoTemporal([
    { id: 'a', title: 'Aniversário: Vó Lia', recurrence: 'YEARLY', date: new Date(2026, 4, 3, 12) },
    { id: 'b', title: 'Aniversário: uma vez', recurrence: 'NONE', date: new Date(2026, 4, 3, 12) },
    { id: 'c', title: 'IPTU', recurrence: 'YEARLY', date: new Date(2026, 0, 10, 12) },
  ]);
  assert.deepEqual(achados, [{ id: 'a', nome: 'Vó Lia', data: { dia: 3, mes: 5 } }]);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: (name, args) => (async () => {
    try {
      const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
      const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
      return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
    } catch (error) { return { data: null, error: { message: error.message } }; }
  })(),
});

test('dois aparelhos: pessoas, grupos e momentos vão e voltam, e apagar tudo também', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  celular.s().guardarItemDoLacos(pessoa('Bia', { aniversario: { dia: 29, mes: 2 } }));
  celular.s().guardarItemDoLacos(grupo('turma', ['Bia']));
  celular.s().guardarMomentoDoLacos(momento('1', ['Bia'], { grupoId: 'turma', nota: 'praia' }));
  await celular.sync(); await note.sync();
  assert.deepEqual(plain(note.s().lacosItens), plain(celular.s().lacosItens));
  assert.deepEqual(plain(note.s().lacosMomentos), plain(celular.s().lacosMomentos));
  note.s().apagarTudoDoLacos();
  await note.sync(); await celular.sync();
  assert.deepEqual([celular.s().lacosItens.length, celular.s().lacosMomentos.length], [0, 0]);
});
