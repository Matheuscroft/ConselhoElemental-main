import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './load-progress.mjs';
// The audit of the saved Treinos (one system, no profiles; 02/12/2026).
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const exercise={id:id(1),exerciseId:id(2),exerciseNameSnapshot:'Exercício sintético',order:0,sets:[{id:id(3),setNumber:1,measureMode:'reps',targetReps:10,targetLoadKg:5,completed:false,restSeconds:30}]};
const W=b=>b.stores.fitness.state;
const capture=async f=>(await f.inspectProgressBackup(await f.createProgressBackup(f.captureProgress('http://fixture.test')))).backup;
async function seed(){
 const f=fixture();const w=f.fitness;
 const template=w.getState().saveTemplate({name:'Plano sintético',source:'custom',modality:'strength',estimatedDurationMinutes:10,exercises:[exercise]});assert.ok(template);
 const session=w.getState().startSession(template.id);assert.ok(session);
 const e=session.exerciseResults[0];assert.ok(w.getState().logSet(e.id,e.sets[0].id,{completed:true,reps:10,loadKg:5}));
 assert.ok(w.getState().finishSession());
 // Keep another session active to exercise both saved paths.
 assert.ok(w.getState().startSession(template.id));
 assert.ok(w.getState().addBodyMeasurement({weightKg:70,heightCm:170}));
 assert.ok(w.getState().rateWorkout(w.getState().nativeHistory[0].id,5));
 assert.ok(w.getState().saveCustomExercise({name:'Força sintética',modality:'strength',measureMode:'reps'}));
 return {f,backup:await capture(f)};
}

test('the catalog comes from the app for everyone; the backup carries only exercises the person created (item 15)',async()=>{
 const f=fixture(),w=()=>f.fitness.getState();
 // Everyone reads the full catalog, with its descriptive profiles and muscle tags.
 const catalog=w().nativeCatalog;assert.ok(catalog.length>200);assert.equal(new Set(catalog.map(e=>e.id)).size,catalog.length);
 for(const group of ['obliques','serratus','tibialis'])assert.ok(catalog.some(e=>e.primaryMuscles?.includes(group)),group);
 assert.ok(catalog.some(e=>e.yogaProfile?.sourceReferences?.length));assert.ok(catalog.some(e=>e.strengthProfile?.equipmentIds?.length));
 assert.deepEqual(fixture().fitness.getState().nativeCatalog.map(e=>[e.id,e.legacyId]),catalog.map(e=>[e.id,e.legacyId]),'the same stable ids on every device');
 // The account keeps only what the person created.
 const own=w().saveCustomExercise({name:'Prancha lateral com giro',modality:'calisthenics',measureMode:'duration'});assert.ok(own);
 const captured=f.captureProgress('http://fixture.test');assert.deepEqual(f.auditCriticalProgress(captured),{issues:[],truncated:false});
 const backup=await capture(f);
 assert.deepEqual(f.auditCriticalProgress(backup),{issues:[],truncated:false});
 assert.deepEqual(W(backup).customExercises.map(e=>e.name),['Prancha lateral com giro']);
 await f.fitness.persist.rehydrate();assert.ok(w().nativeCatalog.some(e=>e.id===own.id),'the custom exercise comes back');
 assert.deepEqual(JSON.parse(JSON.stringify(captured.stores.fitness.state)),W(backup));
 for(const corrupt of [e=>e.primaryMuscles=['unknown'],e=>e.equipment=null,e=>e.source='unknown']){
   const broken=structuredClone(backup);corrupt(W(broken).customExercises[0]);assert.ok(f.auditCriticalProgress(broken).issues.length);
 }
});

test('real commands produce accepted snapshots without recalculation or writes',async()=>{
 const {f,backup}=await seed();const baseline=JSON.stringify(backup),memory=[...f.memory];
 assert.deepEqual(f.auditCriticalProgress(backup),{issues:[],truncated:false});
 assert.equal(JSON.stringify(backup),baseline);assert.deepEqual([...f.memory],memory);
});

test('series validate IDs, quantities, measurement modes, flags and optional RPE',async()=>{
 const {f,backup}=await seed();
 for(const change of [s=>s.reps=-1,s=>s.setNumber=0,s=>s.durationSeconds=30,s=>s.perceivedExertion=11,s=>s.loadFactor=4,s=>s.completed='true',s=>s.skipped=true,s=>s.id='bad']){
  const b=structuredClone(backup);change(W(b).nativeHistory[0].exerciseResults[0].sets[0]);
  assert.ok(f.auditCriticalProgress(b).issues.length>0);
 }
 const old=structuredClone(backup);delete W(old).nativeHistory[0].exerciseResults[0].sets[0].perceivedExertion;
 assert.equal(f.auditCriticalProgress(old).issues.length,0);
});

test('active sessions and check-ins are audited without requiring deleted templates',async()=>{
 const {f,backup}=await seed();const b=structuredClone(backup);
 W(b).templates=[];assert.equal(f.auditCriticalProgress(b).issues.length,0); // historical snapshot remains valid
 W(b).activeNativeSession.durationSeconds='bad';
 W(b).nativeCheckins[id(10)]={...W(b).nativeHistory[0],earnedXp:-1};
 const findings=f.auditCriticalProgress(b).issues;
 for(const path of ['activeNativeSession','nativeCheckins'])assert.ok(findings.some(i=>i.path.includes(path)),path);
});

test('session snapshots and receipt correlations fail without silently correcting rewards',async()=>{
 const {f,backup}=await seed();
 for(const change of [s=>s.earnedXp='2',s=>s.totalER=-1,s=>s.status='unknown',s=>delete s.completedAt,s=>s.exerciseResults=null,s=>s.coreExecutionLogId=id(99)]){
  const b=structuredClone(backup),s=W(b).nativeHistory[0];
  assert.ok(s.coreReceipt);change(s);assert.ok(f.auditCriticalProgress(b).issues.length>0);
 }
 const valid=structuredClone(backup);delete W(valid).nativeHistory[0].earnedXp;delete W(valid).nativeHistory[0].coreReceipt;
 assert.equal(f.auditCriticalProgress(valid).issues.length,0);
});

test('malformed internal lists and duplicate series are reported, not dropped',async()=>{
 const {f,backup}=await seed();const b=structuredClone(backup),n=W(b);
 n.templates[0].exercises[0].sets.push({...n.templates[0].exercises[0].sets[0]});
 n.activeNativeSession.exerciseResults[0].sets={};
 const before=JSON.stringify(b),issues=f.auditCriticalProgress(b).issues;
 for(const phrase of ['repetida','Lista interna'])assert.ok(issues.some(i=>i.message.includes(phrase)),phrase);
 assert.equal(JSON.stringify(b),before);
});

test('custom exercises: malformed fields are reported, optional metadata may be absent',async()=>{
 const {f,backup}=await seed();
 for(const change of [e=>e.name='',e=>e.id='',e=>e.instructions={},e=>e.benefits=[4],e=>e.defaultLoadKg=-1,e=>e.defaultReps='10',e=>e.source='unknown',e=>e.measureMode='unknown',e=>e.muscleDistribution=[{muscleId:'core',percentage:101}],e=>e.primaryMuscles=[null],e=>e.equipment='none',e=>e.videoUrl={},e=>e.modality='unknown']){
  const b=structuredClone(backup);change(W(b).customExercises[0]);const before=JSON.stringify(b);
  assert.ok(f.auditCriticalProgress(b).issues.length);assert.equal(JSON.stringify(b),before);
 }
 const b=structuredClone(backup);W(b).customExercises.push(structuredClone(W(b).customExercises[0]));assert.ok(f.auditCriticalProgress(b).issues.some(i=>i.message.includes('repetida')));
 const old=structuredClone(backup);for(const e of W(old).customExercises)for(const key of ['imageUrl','videoUrl','primaryMuscles','secondaryMuscles','legacyId','equipment'])delete e[key];
 assert.equal(f.auditCriticalProgress(old).issues.length,0);
});

test('ratings and body measurements report corrupt values and duplicates',async()=>{
 const {f,backup}=await seed();
 for(const change of [d=>d.ratings=null,d=>d.ratings[0].stars=0,d=>d.ratings[0].stars=1.5,d=>d.ratings[0].sessionId='',d=>d.ratings[0].updatedAt='bad',d=>d.ratings.push({...d.ratings[0]}),
   d=>d.bodyMeasurements[0].measuredAt='bad',d=>d.bodyMeasurements[0].weightKg=-1,d=>d.bodyMeasurements[0].id='x',d=>d.bodyMeasurements.push({...d.bodyMeasurements[0]})]){
  const b=structuredClone(backup);change(W(b));
  const before=JSON.stringify(b);assert.ok(f.auditCriticalProgress(b).issues.length);assert.equal(JSON.stringify(b),before);
 }
});

test('ratings survive removed workouts and sessions',async()=>{
 const {f,backup}=await seed(),w=f.fitness;
 w.getState().deleteTemplate(W(backup).templates[0].id);
 const b=await capture(f);
 W(b).nativeHistory=[];
 assert.equal(W(b).templates.length,0);assert.equal(W(b).ratings.length,1);
 const before=JSON.stringify(b);assert.deepEqual(f.auditCriticalProgress(b),{issues:[],truncated:false});assert.equal(JSON.stringify(b),before);
});

async function linkedSessionSeed() {
 const f=fixture(),w=f.fitness;
 const template=w.getState().saveTemplate({name:'Treino diário sintético',source:'custom',modality:'strength',estimatedDurationMinutes:10,exercises:[exercise]});assert.ok(template);
 const habitId=w.getState().scheduleWorkoutAsHabit(template.id,[0,1,2,3,4,5,6]);assert.ok(habitId);
 w.getState().updateHabitCheckin(habitId,0,0,{completed:true,reps:10,loadKg:5});
 return {f,w,template,habitId,capture:()=>capture(f)};
}

test('real check-in, live execution, receipt, undo and deletion preserve identity without requiring old targets',async()=>{
 const {f,w,template,habitId,capture}=await linkedSessionSeed();
 assert.equal(f.auditCriticalProgress(await capture()).issues.length,0);
 assert.ok(w.getState().beginHabitWorkout(habitId));assert.equal(f.auditCriticalProgress(await capture()).issues.length,0);
 const done=w.getState().finishSession();assert.ok(done?.coreReceipt);
 assert.equal(f.auditCriticalProgress(await capture()).issues.length,0);
 w.getState().undoHabitWorkout(habitId,new Date());
 const undo=await capture();assert.equal(W(undo).nativeCheckins[habitId].status,'in_progress');assert.equal(f.auditCriticalProgress(undo).issues.length,0);
 w.getState().deleteTemplate(template.id);f.core.getState().deleteHabit(habitId);
 const after=await capture(),raw=JSON.stringify(after),memory=[...f.memory];
 assert.ok(W(after).nativeCheckins[habitId]);assert.equal(W(after).templates.length,0);
 assert.deepEqual(f.auditCriticalProgress(after),{issues:[],truncated:false});assert.equal(JSON.stringify(after),raw);assert.deepEqual([...f.memory],memory);
});

test('session identities and check-in keys cannot describe two different live states',async()=>{
 const {f,w,habitId,capture}=await linkedSessionSeed();const checkin=await capture();
 for(const change of [n=>n.nativeCheckins[habitId].coreHabitId=id(90),n=>n.nativeCheckins[habitId].status='completed',n=>n.nativeCheckins.wrong=n.nativeCheckins[habitId],n=>n.activeNativeSession=structuredClone(n.nativeCheckins[habitId])]){
  const b=structuredClone(checkin);change(W(b));const raw=JSON.stringify(b);assert.ok(f.auditCriticalProgress(b).issues.length);assert.equal(JSON.stringify(b),raw);
 }
 w.getState().beginHabitWorkout(habitId);w.getState().finishSession();const finished=await capture();
 for(const change of [n=>n.activeNativeSession={...n.nativeHistory[0],status:'in_progress'},n=>n.activeNativeSession={...n.nativeHistory[0],id:id(90)}]){
  const b=structuredClone(finished);change(W(b));assert.ok(f.auditCriticalProgress(b).issues.length);
 }
});

test('receipt links and execution metadata are checked without requiring a historical target in the main store',async()=>{
 const {f,w,capture}=await linkedSessionSeed();w.getState().beginHabitWorkout(Object.keys(w.getState().nativeCheckins)[0]);w.getState().finishSession();const backup=await capture();
 for(const change of [s=>s.coreReceipt.subjectId=id(91),s=>s.coreReceipt.sourceRefId=id(92),s=>s.coreReceipt.sourceModule='other',s=>s.coreReceipt.subjectType='ACTION',s=>s.coreEntityId=id(93),s=>s.effortLevel=6,s=>s.executionMode='other',s=>s.durationSource='other']){
  const b=structuredClone(backup);change(W(b).nativeHistory[0]);const raw=JSON.stringify(b);
  assert.ok(f.auditCriticalProgress(b).issues.some(i=>i.path.includes('nativeHistory')));assert.equal(JSON.stringify(b),raw);
 }
 const old=structuredClone(backup),s=W(old).nativeHistory[0];
 for(const field of ['coreReceipt','executionMode','durationSource','effortLevel'])delete s[field];
 old.stores.core.state.executionLogs=[];
 assert.equal(f.auditCriticalProgress(old).issues.length,0);
});
