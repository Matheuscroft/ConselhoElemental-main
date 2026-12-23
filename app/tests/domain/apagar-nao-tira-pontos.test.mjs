import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

const out = await build({ stdin: { contents: `export * from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', alias: { '@': `${process.cwd()}/src` } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { encodeCoreFaithfully, decodeCore } = mod.exports;

// Matheus, 23/12/2026: ponto só sai quando a pessoa desmarca uma execução; apagar nunca tira.
const saldo = s => { const u = s().user; return { terra: u.xp_earth, fogo: u.xp_fire, agua: u.xp_water, ar: u.xp_air, total: u.totalScore }; };

test('tirar um passo e apagar o ciclo mantêm os pontos; desmarcar tira', () => {
  const f = fixture(), s = () => f.core.getState();
  const ciclo = s().addHabit({ title: 'Cuidar da pele', areaId: 'area-saude', elementId: 'terra', recurrenceType: 'DAILY' });
  const habit = () => s().habits.find(item => item.id === ciclo.id);
  for (const title of ['Lavar', 'Sérum', 'Creme']) s().addHabitChild(ciclo.id, { title, areaId: 'area-saude', plannedPoints: 1 });
  for (const passo of habit().childHabits.map(item => item.id)) s().completeHabitChild(passo, 1, new Date());
  const antes = saldo(s);
  assert.ok(antes.terra > 0);

  s().deleteHabitChild(habit().childHabits[1].id);
  assert.deepEqual(saldo(s), antes, 'tirar o passo não muda nada');
  s().deleteHabit(ciclo.id);
  assert.deepEqual(saldo(s), antes, 'apagar o ciclo não muda nada');
  assert.equal(s().habits.some(item => item.id === ciclo.id), false);

  const outro = s().addHabit({ title: 'Beber chá', areaId: 'area-saude', elementId: 'terra', recurrenceType: 'DAILY' });
  s().completeHabit(outro.id, 1, new Date());
  assert.ok(saldo(s).terra > antes.terra);
  s().uncompleteHabit(outro.id, new Date());
  assert.deepEqual(saldo(s), antes, 'desmarcar tira só o que aquela execução pagou');
});

test('apagar um encargo concluído mantém os pontos e o total; desfazer antes de apagar tira', () => {
  const f = fixture(), s = () => f.core.getState();
  const zero = saldo(s);
  const feito = s().addTask({ title: 'Arrumar a mesa', areaId: 'area-saude', elementId: 'terra' });
  s().completeTask(feito.id, 5);
  const antes = saldo(s);
  assert.ok(antes.total > zero.total && antes.terra > zero.terra);
  s().deleteTask(feito.id);
  assert.deepEqual(saldo(s), antes);

  const desfeito = s().addTask({ title: 'Regar', areaId: 'area-saude', elementId: 'terra' });
  s().completeTask(desfeito.id, 5);
  s().uncompleteTask(desfeito.id);
  s().deleteTask(desfeito.id);
  assert.equal(saldo(s).total, antes.total, 'o que foi desmarcado não volta ao apagar');
});

test('o guardado não soma duas vezes e não entra o que nunca foi feito', () => {
  const f = fixture(), s = () => f.core.getState();
  const ciclo = s().addHabit({ title: 'Nunca feito', areaId: 'area-saude', elementId: 'terra', recurrenceType: 'DAILY' });
  s().deleteHabit(ciclo.id);
  assert.equal(s().user.pontosPreservados, undefined);
});

test('o guardado salva, volta igual e continua valendo', () => {
  const f = fixture(), s = () => f.core.getState();
  const feito = s().addTask({ title: 'Arrumar a mesa', areaId: 'area-saude', elementId: 'terra' });
  s().completeTask(feito.id, 5);
  s().deleteTask(feito.id);
  const salvo = encodeCoreFaithfully(JSON.parse(JSON.stringify(s())));
  assert.ok(salvo, 'o formato salvo volta igual');
  assert.ok(salvo.events.some(event => event.kind === 'kept_points'));
  const volta = decodeCore(salvo);
  assert.deepEqual(volta.user.pontosPreservados, JSON.parse(JSON.stringify(s().user.pontosPreservados)));
  assert.deepEqual([volta.user.xp_earth, volta.user.totalScore], [s().user.xp_earth, s().user.totalScore]);
});

test('planejamento: o de um encargo feito fica e conta no teto; o de um nunca feito sai com ele', () => {
  const f = fixture(), s = () => f.core.getState();
  const depois = new Date(); depois.setDate(depois.getDate() + 3);
  const dia = depois.toLocaleDateString('en-CA');
  const zero = s().user.xp_air;
  const nunca = s().addTask({ title: 'Nunca', elementId: 'terra', dueDate: dia });
  assert.equal(s().user.xp_air, zero + 1);
  s().deleteTask(nunca.id);
  assert.equal(s().user.xp_air, zero);
  for (let i = 0; i < 11; i++) {
    const feito = s().addTask({ title: `Feito ${i}`, elementId: 'terra', dueDate: dia });
    assert.equal(feito.planningBonus.amount, i < 10 ? 1 : 0, 'apagar não libera o teto do que foi feito');
    s().completeTask(feito.id, 5);
    s().deleteTask(feito.id);
  }
});

test('o banco aceita o evento guardado e continua recusando tipo desconhecido', async () => {
  const db = await createAccountDatabase();
  try {
    const { rows } = await db.query("select pg_get_constraintdef(oid) as regra from pg_constraint where conrelid = 'progress_sync.events'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%day_close%'");
    assert.equal(rows.length, 1, 'uma só regra de tipos');
    assert.match(rows[0].regra, /'kept_points'/);
  } finally { await db.close(); }
});
