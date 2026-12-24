import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Ajustar, arquivar e apagar uma Grande Obra (24/12/2026): nada paga, nada tira ponto e nenhum encargo fica sem a obra dele.
const out = await build({ stdin: { contents: `export * from './src/lib/obra'; export { buildQuestTrails } from './src/lib/quest-trails'; export * from './src/lib/temporal/selectors';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { recordsFaithfully } from './src/lib/sync/records';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value));
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, u.totalScore]; };
const trilha = (s, id) => lib.buildQuestTrails(s()).find(item => item.id === id);
const ajuste = extra => lib.conferirObra({ titulo: 'Meu livro', descricao: '', prazo: '', recompensa: '', ...extra });
const vencem = s => lib.buildTemporalCommitments({ ...s() }, new Date(2027, 2, 1), new Date(2027, 2, 31)).map(item => item.title);

test('ajustar: nome obrigatório, prazo no dia escolhido, e elemento e bônus intocados', () => {
  const { f, s } = loja(), obra = s().addProject({ title: 'Livro', elementId: 'ar', xpBonus: 50 }), antes = pontos(s);
  assert.throws(() => ajuste({ titulo: '  ' }), /nome/); assert.throws(() => ajuste({ prazo: 'amanhã' }), /prazo/);
  s().updateProject(obra.id, ajuste({ titulo: ' Meu   livro ', descricao: ' Contos ', prazo: '2027-03-10', recompensa: ' Um jantar ' }));
  const lida = s().projects[0];
  assert.deepEqual([lida.title, lida.description, lib.diaDoPrazo(lida.dueDate), lida.reward, lida.elementId, lida.xpBonus], ['Meu livro', 'Contos', '2027-03-10', 'Um jantar', 'ar', 50]);
  assert.deepEqual(vencem(s), ['Meu livro']);
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s()))));
  assert.equal(lib.diaDoPrazo(lib.decodeCore(core).projects[0].dueDate), '2027-03-10', 'o prazo sobrevive à cópia');
  assert.ok(lib.recordsFaithfully({ core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }));
  s().updateProject(obra.id, ajuste({}));
  assert.equal(s().projects[0].dueDate, null); assert.equal(s().projects[0].reward, undefined);
  assert.deepEqual(pontos(s), antes);
});

test('arquivar: sai das ativas e da agenda, volta quando a pessoa quiser, e os pontos ficam', () => {
  const { s } = loja(), obra = s().addProject({ title: 'Horta', elementId: 'terra' });
  s().updateProject(obra.id, ajuste({ titulo: 'Horta', prazo: '2027-03-10' }));
  s().addMissionToProject(obra.id, { title: 'Preparar', elementId: 'terra' });
  s().addTaskToMission(obra.id, s().projects[0].missions[0].id, { title: 'Adubar', elementId: 'terra' });
  s().completeTask(s().tasks[0].id);
  const antes = pontos(s);
  assert.ok(antes.some(valor => valor > 0), 'o encargo pagou');
  assert.ok(lib.podeArquivar(trilha(s, obra.id)));
  s().updateProject(obra.id, { status: 'archived' });
  assert.equal(trilha(s, obra.id).archived, true); assert.equal(lib.podeArquivar(trilha(s, obra.id)), false);
  assert.deepEqual(vencem(s), []); assert.equal(s().tasks.length, 1);
  assert.deepEqual(pontos(s), antes);
  s().updateProject(obra.id, { status: 'active' });
  assert.equal(trilha(s, obra.id).archived, false); assert.deepEqual(vencem(s), ['Horta']);
  assert.deepEqual(pontos(s), antes);
});

test('apagar: só a obra sem etapas', () => {
  const { s } = loja(), obra = s().addProject({ title: 'Engano' }), pode = () => lib.podeApagar(s().projects.find(item => item.id === obra.id), trilha(s, obra.id));
  assert.ok(pode());
  s().addMissionToProject(obra.id, { title: 'Vazio' });
  assert.ok(pode(), 'capítulo vazio não impede');
  s().addTaskToMission(obra.id, s().projects[0].missions[0].id, { title: 'Etapa' });
  assert.equal(pode(), false);
});
