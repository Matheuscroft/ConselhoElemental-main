import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Metas do céu, fase 2 (ADR-015): a meta conta sozinha o que já foi feito na janela dela, sem gravar outro número.
process.env.TZ = 'America/Recife';

const out = await build({ stdin: { contents: `export * from './src/lib/metas-do-ceu/contagem'; export { toRecords, fromRecords } from './src/lib/sync/records';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { contar, frase, perdida, validarLigacao, toRecords } = mod.exports;

const em = (chave, hora = 12) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, hora); };
const encargo = (id, completedAt, extra = {}) => ({ id, title: id, type: 'TASK', lifecycleType: 'ACTION', semanticType: null, parentId: null,
  isCompleted: !!completedAt, completedAt: completedAt ? em(completedAt) : null, childItems: [], elementId: 'terra', ...extra });
const ciclo = (id, dias, extra = {}) => ({ id, title: id, type: 'HABIT', lifecycleType: 'HABIT', parentId: null, elementId: 'agua', childHabits: [],
  completions: dias.map((dia, i) => typeof dia === 'string' ? { id: `${id}-${i}`, habitId: id, dateKey: dia, completionDate: em(dia) } : dia), ...extra });
const vazio = { tasks: [], habits: [], quests: [], projects: [], books: [], nativeHistory: [] };
// Capricórnio de 2026: de 21/12 a 19/01.
const JANELA = ['2026-12-21', '2027-01-19'];

test('dias de um ciclo: cada dia conta uma vez, só os da janela, e pelo dia local da conclusão', () => {
  const fontes = { ...vazio, habits: [ciclo('Meditar', ['2026-12-20', '2026-12-21', '2026-12-21', '2027-01-19', '2027-01-20',
    // Sem dateKey (conclusão antiga): vale o dia local de completionDate, mesmo à meia-noite e meia.
    { id: 'antiga', habitId: 'Meditar', completionDate: new Date(2026, 11, 25, 0, 30).toISOString() }])] };
  const conta = contar({ tipo: 'ciclo', id: 'Meditar' }, ...JANELA, fontes, 8);
  assert.deepEqual(conta, { feito: 3, alvo: 8, unidade: 'dias', nome: 'Meditar' });
  assert.equal(frase(conta), '3 de 8 dias de Meditar');
  assert.equal(frase(contar({ tipo: 'ciclo', id: 'Meditar' }, '2026-12-21', '2026-12-21', fontes)), '1 dia de Meditar');
});

test('encargos concluídos: só os concluídos por inteiro na janela; desfazer tira da conta', () => {
  const fontes = { ...vazio, tasks: [
    encargo('a', '2026-12-22'), encargo('b', '2026-12-10'), encargo('c', null),
    encargo('d', '2026-12-23', { childItems: [{ id: 'd1', isCompleted: false, childItems: [], semanticType: 'ACTION' }] }),
    encargo('e', '2026-12-24', { completedAt: '2026-12-24T15:00:00.000Z' }),
  ] };
  assert.equal(contar({ tipo: 'encargos' }, ...JANELA, fontes).feito, 2, 'a e e; d tem passo aberto');
  fontes.tasks[0] = { ...fontes.tasks[0], isCompleted: false };
  assert.equal(contar({ tipo: 'encargos' }, ...JANELA, fontes).feito, 1);
});

test('treinos terminados e livros terminados, com a releitura contando de novo', () => {
  const fontes = { ...vazio,
    nativeHistory: [
      { id: '1', status: 'completed', startedAt: em('2026-12-22').toISOString(), completedAt: em('2026-12-22').toISOString() },
      { id: '2', status: 'cancelled', startedAt: em('2026-12-23').toISOString() },
      { id: '3', status: 'completed', startedAt: em('2026-12-01').toISOString() },
      { id: '4', status: 'completed', startedAt: em('2027-01-02').toISOString() },
    ],
    books: [{ id: 'l1', concluidoEm: [{ volta: 1, dia: '2026-12-30' }, { volta: 2, dia: '2027-01-10' }] }, { id: 'l2', concluidoEm: [{ volta: 1, dia: '2026-11-01' }] }, { id: 'l3' }],
  };
  assert.equal(frase(contar({ tipo: 'treinos' }, ...JANELA, fontes, 12)), '2 de 12 treinos');
  assert.equal(frase(contar({ tipo: 'livros' }, ...JANELA, fontes, 1)), '2 de 1 livro terminado');
  assert.equal(frase(contar({ tipo: 'livros' }, ...JANELA, fontes)), '2 livros terminados');
});

test('passos de uma obra: encargos dela concluídos e dias dos ciclos dela, inclusive os das missões', () => {
  const missao = { id: 'm', title: 'Cozinha', tasks: [], habits: [] };
  const obra = { id: 'o', title: 'Reformar a casa', status: 'active', isCompleted: false, missions: [missao], quests: [], tasks: [], habits: [], elementId: 'terra' };
  const fontes = { ...vazio, projects: [obra],
    tasks: [encargo('pintar', '2026-12-22', { parentId: 'o' }), encargo('azulejo', '2026-12-28', { parentId: 'm' }), encargo('fora', '2026-12-22'), encargo('antes', '2026-12-01', { parentId: 'o' })],
    habits: [ciclo('arrumar', ['2026-12-22', '2026-12-23'], { parentId: 'm' }), ciclo('solto', ['2026-12-22'])],
  };
  assert.equal(frase(contar({ tipo: 'trilha', de: 'project', id: 'o' }, ...JANELA, fontes, 10)), '4 de 10 passos de Reformar a casa');
});

test('o item ligado apagado não derruba a meta: ela volta para a avaliação da pessoa', () => {
  assert.equal(perdida(contar({ tipo: 'ciclo', id: 'sumiu' }, ...JANELA, vazio)), true);
  assert.equal(perdida(contar({ tipo: 'trilha', de: 'quest', id: 'sumiu' }, ...JANELA, vazio)), true);
  assert.equal(perdida(contar({ tipo: 'treinos' }, ...JANELA, vazio)), false);
});

test('a ligação gravada é limpa, e o número é inteiro de 1 a 999', () => {
  assert.deepEqual(validarLigacao({ tipo: 'treinos', id: 'lixo' }, 8), { ligacao: { tipo: 'treinos' }, alvo: 8 });
  assert.deepEqual(validarLigacao({ tipo: 'ciclo', id: ' x ' }), { ligacao: { tipo: 'ciclo', id: 'x' } });
  for (const alvo of [0, 1.5, 1000, Number.NaN]) assert.throws(() => validarLigacao({ tipo: 'treinos' }, alvo), /1 a 999/);
  assert.throws(() => validarLigacao({ tipo: 'ciclo', id: '' }), /Escolha/);
  assert.throws(() => validarLigacao({ tipo: 'trilha', de: 'outra', id: 'x' }), /Escolha/);
});

test('ligar, mudar e desligar a contagem; "Levo adiante" leva a contagem; nada disso mexe em XP ou Prana; vai e volta no sync', async () => {
  const { core, captureProgress, createProgressBackup } = fixture(), s = () => core.getState();
  const pontos = () => [s().user.xp_fire, s().user.xp_earth, s().user.xp_water, s().user.xp_air, s().user.totalScore, s().user.prana_level];
  const antes = pontos();
  s().definirMeta('sign', 'Treinar 8 vezes', undefined, em('2026-12-22'));
  s().ligarMeta('sign:2026-12', { tipo: 'treinos' }, 8);
  assert.deepEqual([s().metasDoCeu[0].ligacao, s().metasDoCeu[0].alvo], [{ tipo: 'treinos' }, 8]);
  s().ligarMeta('sign:2026-12', { tipo: 'livros' });
  assert.equal('alvo' in s().metasDoCeu[0], false, 'sem número, o anterior sai');
  assert.throws(() => s().ligarMeta('sign:2026-12', { tipo: 'treinos' }, 0), /1 a 999/);
  s().definirMeta('sign', 'Treinar de verdade', undefined, em('2026-12-23'));
  assert.deepEqual(s().metasDoCeu[0].ligacao, { tipo: 'livros' }, 'mudar o texto não tira a contagem');

  s().ligarMeta('sign:2026-12', { tipo: 'treinos' }, 8);
  const text = await createProgressBackup(captureProgress('http://fixture.test'));
  const linha = toRecords(JSON.parse(text).stores ? { core: JSON.parse(text).stores.core.state, fitness: JSON.parse(text).stores.fitness.state } : {})
    .find(row => row.table === 'period_goals');
  assert.deepEqual([linha.data.ligacao, linha.data.alvo], [{ tipo: 'treinos' }, 8]);

  s().fecharMeta('sign:2026-12', 'adiante', '', em('2027-01-20'));
  assert.deepEqual([s().metasDoCeu[1].id, s().metasDoCeu[1].ligacao, s().metasDoCeu[1].alvo], ['sign:2027-01', { tipo: 'treinos' }, 8]);
  assert.throws(() => s().ligarMeta('sign:2026-12', null), /Reabra/);
  s().ligarMeta('sign:2027-01', null);
  assert.equal('ligacao' in s().metasDoCeu[1], false);
  assert.deepEqual(pontos(), antes);
});
