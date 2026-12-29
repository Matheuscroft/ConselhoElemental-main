import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { loadComponent } from '../elemental/load-component.mjs';
import { fixture } from '../backup/load-progress.mjs';

const { lerPersonagem, personagemDe, camadasDoMago, ELEMENTOS_DO_MAGO, ESCOLHAS_INICIAIS, VERSAO_DO_PERSONAGEM } = loadComponent('src/lib/personagem/personagem.ts');

const { vidaDoMago } = loadComponent('src/lib/personagem/vida.ts');

const bundled = await build({ stdin: { contents: `export * from './src/lib/backup/account-merge';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false });
const merge = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), merge, merge.exports);
const { mergeProgressStates } = merge.exports;

const quando = new Date('2026-12-13T12:00:00.000Z');
const maga = { forma: 'feminino', elemento: 'ar', chapeu: false, barba: false };

test('toda figura tem o mapa de profundidade do 2.5D', () => {
  for (const forma of ['masculino', 'feminino']) for (const elemento of ELEMENTOS_DO_MAGO) for (const chapeu of [true, false]) {
    const base = camadasDoMago({ forma, elemento, chapeu, barba: false })[0].replace('/personagem/', '');
    assert.ok(existsSync(`public/personagem/profundidade/${base}`), base);
  }
});

test('ler um personagem estranho nunca lança; lixo é nenhum personagem', () => {
  for (const lixo of [undefined, null, 'x', 3, [], {}, { versao: 2 }]) assert.equal(lerPersonagem(lixo), null);
  const lido = lerPersonagem({ versao: 1, elemento: 'eter', chapeu: 'sim', updatedAt: 'ontem' });
  assert.deepEqual([lido.forma, lido.elemento, lido.chapeu, lido.barba], ['masculino', 'fogo', true, false]);
  assert.equal(lido.updatedAt, new Date(0).toISOString());
  assert.equal(personagemDe(maga, quando, 'r1').versao, VERSAO_DO_PERSONAGEM);
});

test('toda combinação aponta para imagens que existem, e a barba só entra no mago', () => {
  for (const forma of ['masculino', 'feminino']) for (const elemento of ELEMENTOS_DO_MAGO) for (const chapeu of [true, false]) for (const barba of [true, false]) {
    const camadas = camadasDoMago({ forma, elemento, chapeu, barba });
    assert.equal(camadas.length, forma === 'masculino' && barba && elemento !== 'tempo' ? 2 : 1);
    for (const url of camadas) assert.ok(existsSync(`public${url}`), url);
  }
});

test('o personagem viaja na cópia de segurança e volta igual, sem mexer no XP', async () => {
  const f = fixture();
  const s = () => f.core.getState();
  const personagem = personagemDe(maga, quando, 'r1', { rosto: 'h6', pele: '#7d5139', marca: 'sardas', corte: 'ondulado', cabelo: '#8a2b1e', barba: 'nenhuma', corDaBarba: null, olho: '#4f7a68', sobrancelha: 'maga', oculos: 'redondo', altura: 158, traje: 'gala' });
  const xpAntes = s().user.xp_air;
  s().updateUser({ name: 'Lyra', personagem });
  const { backup } = await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  assert.deepEqual(backup.stores.core.state.user.personagem, personagem);
  assert.equal(backup.stores.core.state.user.xp_air, xpAntes);
});

test('na mescla de aparelhos fica uma aparência inteira', () => {
  const user = (personagem) => ({ id: 'u1', name: 'Lyra', avatar: 'a', xp_fire: 0, xp_earth: 0, xp_water: 0, xp_air: 0, totalScore: 0, streak: 0, longestStreak: 0, joinedAt: '2026-01-01T00:00:00.000Z', ...(personagem ? { personagem } : {}) });
  const state = (personagem) => ({ core: { executionLogs: [], user: user(personagem), onboarding: { step: 0, selectedAreas: [], avatar: 'a', isComplete: true }, customAreas: [], customSubareas: {}, actions: [], tasks: [], habits: [], cycleSequences: [], sequenceMemberships: [], commitments: [], projects: [], quests: [], drafts: [] }, fitness: {} });
  const base = personagemDe(ESCOLHAS_INICIAIS, quando, 'r0');
  const local = personagemDe({ ...ESCOLHAS_INICIAIS, barba: true }, quando, 'r1');
  const remoto = personagemDe(maga, quando, 'r2');
  assert.deepEqual(mergeProgressStates(state(base), state(base), state(remoto)).core.user.personagem, remoto);
  const ambos = mergeProgressStates(state(base), state(local), state(remoto)).core.user.personagem;
  assert.ok([local, remoto].some((p) => JSON.stringify(p) === JSON.stringify(ambos)));
});

test('toda figura ganha movimento, com os olhos acima do pescoço e a chama só no chapéu do Fogo', () => {
  for (const forma of ['masculino', 'feminino']) for (const elemento of ELEMENTOS_DO_MAGO) for (const chapeu of [true, false]) {
    const vida = vidaDoMago({ forma, elemento, chapeu, barba: false });
    assert.ok(vida);
    for (const [, y] of vida.olhos) assert.ok(y < vida.pescoco);
    assert.equal(vida.chama !== null, chapeu && elemento === 'fogo');
  }
});
