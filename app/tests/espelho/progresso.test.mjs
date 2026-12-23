import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Espelho (ADR-024), fase 5: fotos de progresso. Só registro, nunca em recado; quem não liga um item não vê o assunto.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/tipos'; export * from './src/lib/espelho/progresso';
  export { recadosDoEspelho } from './src/lib/recados/fontes/espelho';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const espelho = () => { const f = fixture(), s = () => f.core.getState(); s().salvarAjustesDoEspelho({ interruptores: { barba: true } }); return { f, s }; };

test('foto de progresso: registra sem pagar, ordena por dia e apagar devolve o arquivo', () => {
  const { s } = espelho();
  const antes = s().user.totalScore;
  const depois = s().addFotoDeProgresso({ assunto: 'barba', foto: 'foto:u/b.jpg', dia: '2026-03-10' });
  s().addFotoDeProgresso({ assunto: 'barba', foto: 'foto:u/a.jpg', dia: '2026-01-10' });
  s().addFotoDeProgresso({ assunto: 'rosto', foto: 'foto:u/r.jpg' });
  assert.deepEqual(plain(lib.fotosDe(s().espelhoItens, 'barba').map(item => item.foto)), ['foto:u/a.jpg', 'foto:u/b.jpg']);
  assert.equal(s().user.totalScore, antes);
  assert.throws(() => s().addFotoDeProgresso({ assunto: 'perna', foto: 'foto:u/x.jpg' }), /mostra/);
  assert.throws(() => s().addFotoDeProgresso({ assunto: 'rosto', foto: '' }), /foto/);
  assert.throws(() => s().addFotoDeProgresso({ assunto: 'rosto', foto: 'foto:u/x.jpg', dia: '2999-01-01' }), /futuro/);
  assert.deepEqual(plain(s().removerFotoDeProgresso(depois.id)), ['foto:u/b.jpg']);
  assert.deepEqual(plain(s().removerTodasAsFotosDeProgresso().sort()), ['foto:u/a.jpg', 'foto:u/r.jpg']);
  assert.equal(s().espelhoItens.filter(item => item.kind === 'progresso').length, 0);
  assert.equal(s().espelhoItens.filter(item => item.kind === 'ajustes').length, 1, 'o resto fica');
});

test('o rosto aparece sempre; o resto segue o interruptor; foto não vira recado', () => {
  const { s } = espelho();
  assert.deepEqual(plain(lib.assuntosVisiveis(lib.SEM_INTERRUPTORES).map(item => item.id)), ['rosto']);
  assert.deepEqual(plain(lib.assuntosVisiveis({ ...lib.SEM_INTERRUPTORES, barba: true }).map(item => item.id)), ['rosto', 'barba']);
  s().addFotoDeProgresso({ assunto: 'barba', foto: 'foto:u/a.jpg', dia: '2020-01-01' });
  assert.equal(lib.recadosDoEspelho({ espelhoItens: s().espelhoItens, habits: [] }, new Date(), { nomes: true, hemisferio: 'south' }).length, 0);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('a foto viaja nas linhas do servidor e a tabela aceita o tipo novo', async () => {
  const { f, s } = espelho();
  s().addFotoDeProgresso({ assunto: 'rosto', foto: 'foto:u/r.jpg' });
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas.some(linha => linha.table === 'self_care_items' && linha.kind === 'progresso'));
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  await db.query(`insert into progress_sync.self_care_items(user_id, id, kind, rev, data) values($1, 'f', 'progresso', 1, '{}'::jsonb)`, [userId]);
});
