import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Idiomas (ADR-012), fase 1: o mapa da pessoa, o ciclo do idioma da vez, a cópia de segurança e a sincronização.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/idiomas'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { topicosDe, contar, estadoDe, createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = mod.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const plano = (extra = {}) => ({ recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30, ...extra });
const loja = () => { const { core } = fixture(); return () => core.getState(); };

test('o cadastro confere o idioma: o catálogo dá nome e escala, não repete, e nível de fora da escala não entra', () => {
  const s = loja();
  const ingles = s().addIdioma({ codigo: 'en', motivo: 'viagem', nivelDesejado: 'B2' });
  assert.deepEqual([ingles.nome, ingles.escala, ingles.nivelDesejado, ingles.motivo], ['Inglês', 'cefr', 'B2', 'viagem']);
  assert.throws(() => s().addIdioma({ codigo: 'en' }), /já está na lista/);
  assert.equal(s().addIdioma({ codigo: 'ja', nivelDesejado: 'B2' }).nivelDesejado, null);
  assert.throws(() => s().addIdioma({ codigo: null, nome: ' ' }), /nome/);
  const outro = s().addIdioma({ codigo: null, nome: 'Latim' });
  assert.deepEqual([outro.codigo, outro.escala, topicosDe(outro).length], [null, 'cefr', 0]);
  assert.equal(s().updateIdioma(ingles.id, { codigo: 'es', nivelDesejado: 'C1' }).codigo, 'en', 'o idioma não troca depois');
});

test('marcar um nível inteiro, corrigir a exceção e voltar ao "não vi"; marcar não dá pontos', () => {
  const s = loja();
  const { id } = s().addIdioma({ codigo: 'en' });
  const eu = () => s().idiomas[0];
  const a1 = topicosDe(eu()).filter(item => item.nivel === 'A1').map(item => item.id);
  const antes = { ...s().user };
  s().marcarTopicos(id, a1, 'domino');
  assert.equal(contar(eu(), topicosDe(eu()).filter(item => item.nivel === 'A1')).domino, a1.length);
  s().marcarTopicos(id, [a1[0]], 'revisar');
  assert.equal(estadoDe(eu(), a1[0]), 'revisar');
  s().marcarTopicos(id, [a1[0]], 'nao-vi');
  assert.equal(a1[0] in eu().marcas, false);
  assert.deepEqual([s().user.xp_air, s().user.xp_fire, s().user.totalScore], [antes.xp_air, antes.xp_fire, antes.totalScore]);
});

test('tópicos próprios: acrescentar, reordenar, esconder; só o próprio sai de vez', () => {
  const s = loja();
  const { id } = s().addIdioma({ codigo: 'en' });
  const eu = () => s().idiomas[0];
  const grupo = () => topicosDe(eu()).filter(item => item.nivel === 'B1' && item.trilha === 'gramatica');
  const [primeiro, segundo] = grupo().map(item => item.id);
  s().addTopico(id, { nome: 'Meu tópico', trilha: 'gramatica', nivel: 'B1' });
  const meu = grupo().at(-1);
  assert.deepEqual([meu.nome, meu.proprio], ['Meu tópico', true]);
  s().moverTopico(id, segundo, -1);
  assert.deepEqual(grupo().slice(0, 2).map(item => item.id), [segundo, primeiro]);
  s().ocultarTopico(id, primeiro, true);
  assert.equal(grupo().find(item => item.id === primeiro).oculto, true);
  assert.equal(contar(eu(), grupo()).total, grupo().length - 1);
  s().removeTopico(id, primeiro);
  assert.ok(grupo().some(item => item.id === primeiro), 'tópico do mapa não se remove');
  s().removeTopico(id, meu.id);
  assert.equal(grupo().some(item => item.id === meu.id), false);
  assert.throws(() => s().addTopico(id, { nome: 'x', trilha: 'gramatica', nivel: 'N5' }), /nível/);
});

test('o idioma da vez vira um ciclo só: base 5 em Ar, Faísca, uma sessão por dia; o registro não muda os pontos', () => {
  const s = loja();
  const ingles = s().addIdioma({ codigo: 'en' }), latim = s().addIdioma({ codigo: null, nome: 'Latim' });
  assert.throws(() => s().startStudy(ingles.id, plano({ minutos: 0 })), /minutos/);
  s().startStudy(ingles.id, plano());
  const ciclos = () => s().habits.filter(habit => habit.sourceModule === 'modulo_idiomas');
  const [ciclo] = ciclos();
  assert.deepEqual([ciclo.title, ciclo.areaId, ciclo.subareaId, ciclo.elementId, ciclo.baseValue, ciclo.plannedTimeMinutes],
    ['Estudar Inglês', 'area-comunicacao', 'sub-comunicacao-idiomas', 'ar', 5, 30]);
  const hoje = new Date();
  assert.throws(() => s().registrarEstudo(hoje, { fonte: 'aula' }), /Marque o estudo/);
  s().completeHabit(ciclo.id, 30, hoje);
  const [feita] = ciclos()[0].completions;
  assert.deepEqual(feita.estudo, { idiomaId: ingles.id });
  assert.ok(feita.xpAwarded > 0 && feita.fireSpark > 0 && feita.xpElementId === 'ar');
  const pontos = [s().user.xp_air, s().user.xp_fire];

  s().trocarIdiomaDaVez(latim.id);
  assert.equal(ciclos().length, 1, 'trocar de idioma não cria outro ciclo');
  assert.deepEqual([ciclos()[0].title, ciclos()[0].sourceRefId], ['Estudar Latim', latim.id]);
  s().registrarEstudo(hoje, { topicoId: 'en-to-be', habilidades: ['falar', 'ouvir', 'voar'], fonte: 'duolingo' });
  assert.deepEqual(ciclos()[0].completions[0].estudo, { idiomaId: ingles.id, topicoId: 'en-to-be', habilidades: ['ouvir', 'falar'], fonte: 'duolingo' });
  assert.deepEqual([s().user.xp_air, s().user.xp_fire], pontos);

  s().removeIdioma(latim.id);
  assert.ok(ciclos()[0].recurrenceConfig.until, 'remover o idioma da vez tira o ciclo da rotina');
  assert.equal(ciclos()[0].completions.length, 1);
  s().startStudy(ingles.id, plano());
  assert.equal(ciclos()[0].recurrenceConfig.until, undefined);
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { core: archive.stores.core.state, fitness: archive.stores.fitness.state };
}

const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: async (name, args) => {
    const { sql, params } = rpcSql(name, args);
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; }
    catch (error) { return { data: null, error: { message: error.message } }; }
  },
});
function aparelho(userId, start) {
  let state = structuredClone(start);
  const rec = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => rec.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('a cópia de segurança leva uma linha por idioma em languages; sem idioma, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('idiomas' in sem.core, false);
  const com = await copiaCom(s => { s().addIdioma({ codigo: 'en' }); });
  const linhas = toRecords(com).filter(row => row.table === 'languages');
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].id, linhas[0].data.id);
});

test('dois aparelhos marcam tópicos diferentes do mesmo idioma e ficam com os dois; a tabela fica fechada', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const comIngles = await copiaCom(s => { s().addIdioma({ codigo: 'en' }); });
  const celular = aparelho(userId, comIngles), notebook = aparelho(userId, comIngles);
  await celular.sync(); await notebook.sync();
  const marca = { estado: 'domino', desde: '2026-12-10' };
  celular.edit(core => { core.idiomas[0].marcas['en-to-be'] = marca; });
  notebook.edit(core => { core.idiomas[0].marcas['en-pronouns'] = marca; core.idiomas[0].ocultos.push('en-articles-basic'); });
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.deepEqual(Object.keys(celular.state.core.idiomas[0].marcas).sort(), ['en-pronouns', 'en-to-be']);
  assert.deepEqual(celular.state.core.idiomas[0].ocultos, ['en-articles-basic']);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  celular.edit(core => { delete core.idiomas; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.idiomas?.length ?? 0, 0);
  const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.languages', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.languages'::regclass`);
  assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true]);
});
