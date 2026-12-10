import test from 'node:test';
import { grantXp } from '../support/grant-xp.mjs';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const xp = s => ['xp_earth','xp_fire','xp_water','xp_air'].reduce((sum,k)=>sum+s.user[k],0);
// An area of Água: with no area the points would wait for one (10/12/2026).
const root = store => store.getState().addTask({title:'Praticar',elementId:'agua',areaId:'area-emocoes',baseValue:10});
const task = (store,id) => store.getState().tasks.find(t=>t.id===id);
function child(store,id,baseValue=10,parentId=null) {
  store.getState().addTaskItem(id,{title:'Etapa',baseValue},parentId);
  const items=parentId ? task(store,id).childItems.find(i=>i.id===parentId).childItems : task(store,id).childItems;
  return items.at(-1).id;
}

// Encargos pay their points 1:1 plus the Faísca de Fogo (Matheus, 01/12/2026).
const spark = amount => Math.round(amount * 0.1 * 1000) / 1000;

test('an encargo pays its points 1:1 and a Faísca de Fogo, persists payment and undoes the original reward after edits', async () => {
  const {store}=fixture(); const t=root(store);
  grantXp(store, 40, 'terra');
  const transitions=[];const off=store.subscribe((next,prev)=>{if(next.tasks!==prev.tasks)transitions.push(next);});
  const score=store.getState().completeTask(t.id,10);off();
  const amount=Math.round(score); assert.ok(amount>0);
  assert.equal(transitions.length,1); assert.equal(transitions[0].user.xp_water,amount); assert.equal(transitions[0].user.xp_fire,spark(amount));
  assert.deepEqual(task(store,t.id).completionXp,{amount,points:amount,fireSpark:spark(amount),elementId:'agua',ruleset:'ritual-leaf-xp-v1'});
  store.getState().completeTask(t.id,50); assert.equal(xp(store.getState()),40+amount+spark(amount));
  await store.persist.rehydrate(); assert.equal(xp(store.getState()),40+amount+spark(amount));
  store.getState().updateTask(t.id,{elementId:'fogo',baseValue:999});
  store.getState().uncompleteTask(t.id);store.getState().uncompleteTask(t.id);
  assert.equal(xp(store.getState()),40);assert.equal(store.getState().user.xp_earth,40);
  assert.equal(task(store,t.id).completionXp,undefined);
});

test('individual leaf payment survives partial parent close/reopen without duplicated XP', () => {
  const {store}=fixture();const t=root(store);const a=child(store,t.id);child(store,t.id,20);
  store.getState().updateTaskItem(t.id,a,{elementId:'ar'});
  store.getState().completeTaskItem(t.id,a); const earned=xp(store.getState());assert.ok(earned>0);
  const paid=task(store,t.id).childItems.find(i=>i.id===a).completionXp.amount;
  assert.equal(store.getState().user.xp_air,paid); assert.equal(earned,paid+spark(paid),'the step lights Fogo too');
  store.getState().completeTaskItem(t.id,a);assert.equal(xp(store.getState()),earned);
  store.getState().completeTask(t.id);assert.equal(xp(store.getState()),earned);
  assert.equal(task(store,t.id).completionXp.amount,0);
  store.getState().uncompleteTask(t.id);assert.equal(xp(store.getState()),earned);
  store.getState().updateTaskItem(t.id,a,{elementId:'fogo',baseValue:999});
  store.getState().uncompleteTaskItem(t.id,a);assert.equal(xp(store.getState()),0);
});

test('nested parent cascade pays each leaf once and reverses its snapshots', () => {
  const {store}=fixture();const t=root(store);const branch=child(store,t.id);child(store,t.id,10,branch);child(store,t.id,20,branch);
  store.getState().completeTask(t.id);
  const current=task(store,t.id);const leaves=current.childItems[0].childItems;
  const expected=leaves.reduce((sum,i)=>sum+i.completionXp.amount+i.completionXp.fireSpark,0);
  assert.ok(expected>0);assert.equal(xp(store.getState()),expected);
  assert.equal(current.completionXp.amount,0);assert.equal(current.childItems[0].completionXp.amount,0);
  store.getState().completeTaskItem(t.id,branch);assert.equal(xp(store.getState()),expected);
  store.getState().uncompleteTask(t.id);assert.equal(xp(store.getState()),0);
  store.getState().completeTask(t.id);assert.equal(xp(store.getState()),expected);
});

test('notes, structural items, legacy completions and native adapter do not receive inferred XP', () => {
  const {store}=fixture();const t=root(store);
  for(const semanticType of ['NOTE','VALUELESS','text','structural']) {
    const id=child(store,t.id);store.getState().updateTaskItem(t.id,id,{semanticType});
    store.getState().completeTaskItem(t.id,id);assert.equal(xp(store.getState()),0);
  }
  const legacy=root(store);grantXp(store, 23, 'fogo');
  store.getState().updateTask(legacy.id,{isCompleted:true,completedScore:100});
  store.getState().uncompleteTask(legacy.id);assert.equal(xp(store.getState()),23);
  const {withTaskXpUpdate}=loadComponent('src/lib/task-rewards.ts');
  const before={...legacy,sourceModule:'modulo_treino',childItems:[]};
  const update={tasks:[{...before,isCompleted:true,completedScore:100}],user:{...store.getState().user,xp_earth:50}};
  const result=withTaskXpUpdate({tasks:[before],user:store.getState().user},update);
  assert.equal(result.user.xp_earth,50);assert.equal(result.tasks[0].completionXp,undefined);
});
