import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const bundled = await build({ stdin: { contents: `export * from './src/lib/backup/account-merge';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, metafile: true, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const { mergeProgressStates } = mod.exports;

const clone = value => structuredClone(value);
const user = (xp = {}) => ({ id: 'u1', name: 'Mago', avatar: 'a', xp_fire: 0, xp_earth: 0, xp_water: 0, xp_air: 0, totalScore: 0, streak: 0, longestStreak: 0, joinedAt: '2026-01-01T00:00:00.000Z', ...xp });
function core(patch = {}) {
  return { executionLogs: [], accounts: [], currentAccountId: null, accountDataById: {}, user: user(), onboarding: { step: 0, selectedAreas: [], avatar: 'a', isComplete: true },
    customAreas: [], customSubareas: {}, linkedSubareasByAreaId: {}, actions: [], tasks: [], habits: [], cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [], ...patch };
}
const fitness = (patch = {}) => ({ currentAccountId: 'local', accountDataById: {}, nativeDataById: {}, ...patch });
const state = (c = {}, f = {}) => ({ core: core(c), fitness: fitness(f) });
const draft = (id, title, updatedAt = '2026-11-01T00:00:00.000Z') => ({ id, title, createdAt: '2026-11-01T00:00:00.000Z', updatedAt });

test('the merge module stays pure: no stores, storage or network', () => {
  assert.ok(!Object.keys(bundled.metafile.inputs).some(path => /stores|services|supabase/.test(path)));
});

test('creations on two devices are both kept, deletions on one side propagate', () => {
  const base = state({ drafts: [draft('a', 'A'), draft('b', 'B')] });
  const local = clone(base); local.core.drafts.push(draft('phone', 'Feito no celular'));
  const remote = clone(base); remote.core.drafts = remote.core.drafts.filter(d => d.id !== 'b'); remote.core.drafts.push(draft('pc', 'Feito no notebook'));
  const merged = mergeProgressStates(base, local, remote);
  assert.deepEqual(merged.core.drafts.map(d => d.id).sort(), ['a', 'pc', 'phone']);
  assert.equal(merged.report.conflicts, 0);
});

test('different fields of the same item edited on each device are combined', () => {
  const base = state({ tasks: [{ id: 't', title: 'Ler', description: '', isCompleted: false, updatedAt: '2026-11-01T00:00:00.000Z' }] });
  const local = clone(base); local.core.tasks[0].title = 'Ler 20 páginas';
  const remote = clone(base); remote.core.tasks[0].isCompleted = true;
  const merged = mergeProgressStates(base, local, remote);
  assert.equal(merged.core.tasks[0].title, 'Ler 20 páginas');
  assert.equal(merged.core.tasks[0].isCompleted, true);
});

test('the same field edited on both devices goes to the newest edit', () => {
  const base = state({ drafts: [draft('a', 'Original')] });
  const local = clone(base); local.core.drafts[0] = draft('a', 'Antigo', '2026-11-02T00:00:00.000Z');
  const remote = clone(base); remote.core.drafts[0] = draft('a', 'Mais novo', '2026-11-03T00:00:00.000Z');
  const merged = mergeProgressStates(base, local, remote);
  assert.equal(merged.core.drafts[0].title, 'Mais novo');
  assert.ok(merged.report.conflicts >= 1); // title and its updatedAt
});

test('an item deleted on one device but edited on the other is kept', () => {
  const base = state({ drafts: [draft('a', 'A')] });
  const local = clone(base); local.core.drafts = [];
  const remote = clone(base); remote.core.drafts[0].title = 'A revisado';
  const merged = mergeProgressStates(base, local, remote);
  assert.deepEqual(merged.core.drafts.map(d => d.title), ['A revisado']);
  assert.equal(merged.report.keptEdits, 1);
});

test('XP earned on both devices is added, never overwritten', () => {
  const base = state({ user: user({ xp_fire: 100, totalScore: 10 }) });
  const local = clone(base); local.core.user.xp_fire = 130; local.core.user.totalScore = 13;
  const remote = clone(base); remote.core.user.xp_fire = 150; remote.core.user.xp_air = 5; remote.core.user.totalScore = 15;
  const merged = mergeProgressStates(base, local, remote);
  assert.equal(merged.core.user.xp_fire, 180);
  assert.equal(merged.core.user.xp_air, 5);
  assert.equal(merged.core.user.totalScore, 18);
});

test('habit completions recorded on each device are all kept', () => {
  const habit = { id: 'h', name: 'Meditar', updatedAt: '2026-11-01T00:00:00.000Z', completions: [{ id: 'c1', habitId: 'h', completionDate: '2026-11-01T08:00:00.000Z', scoreEarned: 1, timeSpentMinutes: 5 }] };
  const base = state({ habits: [habit] });
  const local = clone(base); local.core.habits[0].completions.push({ id: 'c2', habitId: 'h', completionDate: '2026-11-02T08:00:00.000Z', scoreEarned: 1, timeSpentMinutes: 5 });
  const remote = clone(base); remote.core.habits[0].completions.push({ id: 'c3', habitId: 'h', completionDate: '2026-11-03T08:00:00.000Z', scoreEarned: 1, timeSpentMinutes: 5 });
  const merged = mergeProgressStates(base, local, remote);
  assert.deepEqual(merged.core.habits[0].completions.map(c => c.id).sort(), ['c1', 'c2', 'c3']);
});

test('id lists behave like sets on both sides', () => {
  const base = state({ projects: [{ id: 'p', children: ['x', 'y'] }] });
  const local = clone(base); local.core.projects[0].children = ['x', 'y', 'z'];
  const remote = clone(base); remote.core.projects[0].children = ['y'];
  const merged = mergeProgressStates(base, local, remote);
  assert.deepEqual(merged.core.projects[0].children, ['y', 'z']);
});

test('without a common base nothing is deleted and the union is kept', () => {
  const local = state({ drafts: [draft('a', 'A'), draft('l', 'L')] });
  const remote = state({ drafts: [draft('a', 'A'), draft('r', 'R')] });
  const merged = mergeProgressStates(null, local, remote);
  assert.deepEqual(merged.core.drafts.map(d => d.id).sort(), ['a', 'l', 'r']);
  assert.equal(merged.report.withoutBase, true);
});

test('devices on different profiles merge per profile and keep this device active profile', () => {
  const profileData = drafts => ({ ...core({ drafts }), accounts: undefined, currentAccountId: undefined, accountDataById: undefined });
  const strip = data => Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
  const accounts = [{ id: 'p1', name: 'Um' }, { id: 'p2', name: 'Dois' }];
  const base = state({ accounts, currentAccountId: 'p1', drafts: [draft('a', 'A')], accountDataById: { p2: strip(profileData([draft('b', 'B')])) } });
  // This device stays on p1 and adds to it.
  const local = clone(base); local.core.drafts.push(draft('a2', 'A2'));
  // The other device switched to p2 (p1 moved to the stash) and added to p2.
  const remote = clone(base);
  remote.core.accountDataById.p1 = strip(profileData([draft('a', 'A')]));
  remote.core.currentAccountId = 'p2'; remote.core.drafts = [draft('b', 'B'), draft('b2', 'B2')];
  const merged = mergeProgressStates(base, local, remote);
  assert.equal(merged.core.currentAccountId, 'p1');
  assert.deepEqual(merged.core.drafts.map(d => d.id), ['a', 'a2']);
  assert.deepEqual(merged.core.accountDataById.p2.drafts.map(d => d.id), ['b', 'b2']);
  assert.ok(!('__sem-perfil__' in merged.core.accountDataById));
  assert.deepEqual(Object.keys(merged.core), Object.keys(local.core));
});

test('workout data saved on each device is combined', () => {
  const base = state({}, { nativeDataById: { local: { nativeHistory: [{ id: 's1' }] } } });
  const local = clone(base); local.fitness.nativeDataById.local.nativeHistory.push({ id: 's2' });
  const remote = clone(base); remote.fitness.nativeDataById.local.nativeHistory.push({ id: 's3' });
  const merged = mergeProgressStates(base, local, remote);
  assert.deepEqual(merged.fitness.nativeDataById.local.nativeHistory.map(s => s.id).sort(), ['s1', 's2', 's3']);
  assert.equal(merged.fitness.currentAccountId, 'local');
});

test('merging is idempotent: re-merging the result with either side changes nothing', () => {
  const base = state({ drafts: [draft('a', 'A')], user: user({ xp_water: 10 }) });
  const local = clone(base); local.core.drafts.push(draft('l', 'L')); local.core.user.xp_water = 12;
  const remote = clone(base); remote.core.drafts.push(draft('r', 'R')); remote.core.user.xp_water = 15;
  const once = mergeProgressStates(base, local, remote);
  const settled = { core: once.core, fitness: once.fitness };
  const again = mergeProgressStates(remote, settled, remote);
  assert.deepEqual(again.core, once.core);
  assert.equal(again.core.user.xp_water, 17);
});

test('first union of two devices that each created their own character keeps the XP of both', () => {
  // Every new device creates the character with a random id; keeping one whole record would drop the other's XP.
  const local = state({ user: { ...user({ xp_fire: 3 }), id: 'phone-user' } });
  const remote = state({ user: { ...user({ xp_air: 7, totalScore: 40 }), id: 'pc-user' } });
  const merged = mergeProgressStates(null, local, remote);
  assert.equal(merged.core.user.xp_fire, 3);
  assert.equal(merged.core.user.xp_air, 7);
  assert.equal(merged.core.user.totalScore, 40);
});

// ── One habit, one day, one completion (Matheus, 30/11/2026) ──
const habit = (id, completions = [], extra = {}) => ({ id, type: 'HABIT', name: id, recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01T00:00:00.000Z', startDate: '2026-11-01T00:00:00.000Z', childHabits: [], completions, streak: 0, longestStreak: 0, lastCompletedAt: null, ...extra });
const done = (id, habitId, day, xp = 10, element = 'ar') => ({ id, habitId, completionDate: `${day}T12:00:00.000Z`, dateKey: day, timeSpentMinutes: 10, scoreEarned: xp, xpAwarded: xp, xpElementId: element });
const withHabits = (habits, xp = {}) => state({ habits, actions: habits.map(h => ({ ...h })), user: user(xp) });

test('the same habit completed on the same day on two devices counts once, and its XP is taken back', () => {
  const base = withHabits([habit('h')]);
  const local = withHabits([habit('h', [done('phone', 'h', '2026-11-30')])], { xp_air: 10 });
  const remote = withHabits([habit('h', [done('pc', 'h', '2026-11-30')])], { xp_air: 10 });
  const merged = mergeProgressStates(base, local, remote);
  const kept = merged.core.habits[0].completions;
  assert.equal(kept.length, 1);
  assert.equal(merged.core.user.xp_air, 10, 'counted once: 0 + 10 + 10, minus the duplicate 10');
  assert.equal(merged.core.actions[0].completions.length, 1, 'the parallel actions list follows');
  assert.equal(merged.core.habits[0].streak, 1);
});

test('the completion already saved in the account is the one kept, even if the other was earlier', () => {
  const base = withHabits([habit('h')]);
  const local = withHabits([habit('h', [{ ...done('offline', 'h', '2026-11-30'), completionDate: '2026-11-30T08:00:00.000Z' }])], { xp_air: 10 });
  const remote = withHabits([habit('h', [{ ...done('saved', 'h', '2026-11-30'), completionDate: '2026-11-30T18:00:00.000Z' }])], { xp_air: 10 });
  const merged = mergeProgressStates(base, local, remote);
  assert.deepEqual(merged.core.habits[0].completions.map(c => c.id), ['saved']);
  assert.equal(merged.core.user.xp_air, 10);
});

test('different days both stay, and the streak is recomputed from the united completions', () => {
  const base = withHabits([habit('h')]);
  const local = withHabits([habit('h', [done('a', 'h', '2026-11-29')], { streak: 1, longestStreak: 1 })], { xp_air: 10 });
  const remote = withHabits([habit('h', [done('b', 'h', '2026-11-30')], { streak: 1, longestStreak: 1 })], { xp_air: 10 });
  const merged = mergeProgressStates(base, local, remote);
  const h = merged.core.habits[0];
  assert.deepEqual(h.completions.map(c => c.id).sort(), ['a', 'b']);
  assert.equal(merged.core.user.xp_air, 20);
  assert.equal(h.streak, 2); assert.equal(h.longestStreak, 2);
  assert.equal(typeof h.lastCompletedAt, 'string', 'dates stay text in the archive');
  assert.equal(merged.core.actions[0].streak, 2);
});

test('a duplicate that already existed on one device is left alone; nothing changes when the merge brings nothing new', () => {
  const twice = withHabits([habit('h', [done('x', 'h', '2026-11-30'), done('y', 'h', '2026-11-30')])], { xp_air: 20 });
  const merged = mergeProgressStates(twice, clone(twice), clone(twice));
  assert.equal(merged.core.habits[0].completions.length, 2);
  assert.equal(merged.core.user.xp_air, 20);
  const remote = clone(twice); remote.core.drafts = [draft('d', 'Outra coisa')];
  const other = mergeProgressStates(twice, clone(twice), remote);
  assert.equal(other.core.habits[0].completions.length, 2);
  assert.deepEqual(other.core.habits[0], twice.core.habits[0], 'untouched habits are not rewritten');
});
