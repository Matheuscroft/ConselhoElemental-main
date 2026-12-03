import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../backup/load-progress.mjs';

// Item 11d-2: the copies inside journeys, grandes obras and missions follow their originals.
function setup() {
  const f = fixture(), s = () => f.core.getState();
  const quest = s().addQuest({ title: 'Correio' });
  s().addTaskToQuest(quest.id, { title: 'Comprar papel' });
  s().addHabitToQuest(quest.id, { title: 'Conferir rastreio' });
  const project = s().addProject({ title: 'Ficar forte' });
  s().addMissionToProject(project.id, { title: 'Fase 1' });
  const mission = s().projects.find(p => p.id === project.id).missions[0];
  s().addTaskToMission(project.id, mission.id, { title: 'Avaliação física' });
  return { f, s, quest, project, mission };
}
const questCopy = (s, questId, title) => s().quests.find(q => q.id === questId).tasks.find(t => t.title.startsWith(title));

test('renaming or completing an encargo updates its copy inside the journey and the mission', () => {
  const { s, quest, project, mission } = setup();
  const paper = questCopy(s, quest.id, 'Comprar papel');
  s().updateTask(paper.id, { title: 'Comprar papel kraft' });
  assert.equal(questCopy(s, quest.id, 'Comprar papel').title, 'Comprar papel kraft');
  const exam = s().projects.find(p => p.id === project.id).missions.find(m => m.id === mission.id).tasks[0];
  s().updateTask(exam.id, { title: 'Avaliação com o professor' });
  s().completeTask(exam.id, 15);
  const copy = s().projects.find(p => p.id === project.id).missions.find(m => m.id === mission.id).tasks[0];
  assert.equal(copy.title, 'Avaliação com o professor');
  assert.equal(copy.isCompleted, true);
  const habit = s().quests.find(q => q.id === quest.id).habits[0];
  s().updateHabit(habit.id, { title: 'Conferir o rastreio' });
  assert.equal(s().quests.find(q => q.id === quest.id).habits[0].title, 'Conferir o rastreio');
});

test('a journey inside a grande obra follows the journey itself', () => {
  const { f, s, quest, project } = setup();
  // Put the journey inside the grande obra, as the old screens did, with a stale copy.
  const stale = { ...s().quests.find(q => q.id === quest.id), title: 'nome velho' };
  f.core.setState(state => ({ projects: state.projects.map(p => p.id === project.id ? { ...p, quests: [stale] } : p) }));
  s().updateQuest(quest.id, { title: 'Resolver o correio' });
  assert.equal(s().projects.find(p => p.id === project.id).quests[0].title, 'Resolver o correio');
});

test('a copy whose original was removed stays as it was; unchanged goals keep their identity', () => {
  const { s, quest } = setup();
  const paper = questCopy(s, quest.id, 'Comprar papel');
  s().deleteTask(paper.id);
  assert.equal(questCopy(s, quest.id, 'Comprar papel').title, 'Comprar papel', 'kept, as before');
  const before = s().quests;
  s().addDraft('Ideia solta');
  assert.equal(s().quests, before, 'an unrelated change does not rebuild the goals');
});

test('stale copies saved by an older version are refreshed when the store loads', async () => {
  const { f, s, quest } = setup();
  const key = f.STORE_KEYS.core, saved = JSON.parse(f.memory.get(key));
  saved.state.quests = saved.state.quests.map(q => q.id === quest.id ? { ...q, tasks: q.tasks.map(t => ({ ...t, title: 'velho' })) } : q);
  f.memory.set(key, JSON.stringify(saved));
  await f.core.persist.rehydrate();
  assert.equal(s().quests.find(q => q.id === quest.id).tasks[0].title, 'Comprar papel');
});
