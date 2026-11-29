import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
const require=createRequire(import.meta.url),tick=()=>new Promise(r=>setImmediate(r));
const flat=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(flat):[n,...flat(n.props?.children)];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n?.props?.children):String(n??'');
function fixture({released=true,recovery=false,empty=false,pending=false}={}){
 let si,ri,mounted=false,tree,cleanup;const slots=[],refs=[],calls=[];
 const versions={localArchive:empty?null:'local archive',remoteArchive:'online archive',pendingArchive:pending?'pending archive':null};
 const react={useState(initial){const i=si++;if(!(i in slots))slots[i]=initial;return[slots[i],next=>slots[i]=typeof next==='function'?next(slots[i]):next];},useRef(initial){return refs[ri++]??={current:initial};},useEffect(fn){if(!mounted)cleanup=fn();}};
 const mod={exports:{}};const source=ts.transpileModule(readFileSync('src/components/backup/AccountResolutionPanel.tsx','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 new Function('require','module','exports',source)(id=>id==='react'?react:id.endsWith('/progress-backup')?{MAX_BACKUP_BYTES:20*1024*1024}:require(id),mod,mod.exports);
 const props={versions:recovery?undefined:versions,resolution:recovery?{direction:'online'}:undefined,busy:false,released,onChoose:(...args)=>calls.push(['choose',...args]),onRecover:retry=>calls.push(['recover',retry]),onKeepLocal:()=>calls.push(['keep'])};
 const render=()=>{si=ri=0;tree=mod.exports.AccountResolutionPanel(props);mounted=true;};render();const nodes=()=>flat(tree);
 return {calls,props,render,content:()=>text(tree),unmount:()=>cleanup(),toggle(i,value=true){nodes().filter(n=>n.type==='input'&&n.props.type==='checkbox')[i].props.onChange({target:{checked:value}});render();},click(label){const n=nodes().find(n=>n.type==='button'&&text(n.props.children)===label);assert.ok(n,label);n.props.onClick();render();},file(i,value,size=10){const n=nodes().filter(n=>n.type==='input'&&n.props.type==='file')[i];n.props.onChange({target:{files:[{name:'copia-'+i+'.json',size,text:typeof value==='function'?value:async()=>value}],value:'file'}});render();},disabled(label){return nodes().find(n=>n.type==='button'&&text(n.props.children)===label).props.disabled;}};
}
async function verified(f,{empty=false,pending=false}={}){let i=0;if(!empty){f.file(i++,'local archive');await tick();f.render();}f.file(i++,'online archive');await tick();f.render();if(pending){f.file(i,'pending archive');await tick();f.render();}f.toggle(0);f.toggle(1);}

test('choice requires exact saved files, both explicit consents, and preserves separate local/online directions',async()=>{
 const f=fixture({pending:true});f.toggle(0);f.toggle(1);f.click('Usar o progresso deste aparelho');assert.deepEqual(f.calls,[]);await verified(f,{pending:true});assert.equal(f.disabled('Usar o progresso deste aparelho'),false);f.click('Usar o progresso deste aparelho');assert.deepEqual(f.calls,[['choose','local',{local:'local archive',online:'online archive',pending:'pending archive'}]]);f.click('Trazer o progresso da conta para este aparelho');assert.equal(f.calls[1][1],'online');f.unmount();
});
test('each cleared browser picker still shows its verified file and a visible progress count',async()=>{
 const f=fixture({pending:true});assert.match(f.content(),/0 de 3 arquivos conferidos/);f.file(0,'local archive');await tick();f.render();assert.match(f.content(),/1 de 3 arquivos conferidos/);assert.match(f.content(),/Conferido: copia-0.json/);f.file(1,'online archive');await tick();f.render();assert.match(f.content(),/2 de 3 arquivos conferidos/);f.file(2,'pending archive');await tick();f.render();assert.match(f.content(),/3 de 3 arquivos conferidos/);f.unmount();
});
test('an empty device can only receive online; closed release and disabled handlers cannot choose',async()=>{
 const empty=fixture({empty:true});await verified(empty,{empty:true});assert.equal(empty.disabled('Usar o progresso deste aparelho'),true);empty.click('Usar o progresso deste aparelho');assert.deepEqual(empty.calls,[]);empty.click('Trazer o progresso da conta para este aparelho');assert.equal(empty.calls[0][1],'online');empty.unmount();
 const closed=fixture({released:false});await verified(closed);closed.click('Trazer o progresso da conta para este aparelho');assert.deepEqual(closed.calls,[]);closed.unmount();
});
test('recovery receipt check cannot resend without a separate retry consent; keeping local is also explicit',()=>{
 const f=fixture({recovery:true});f.click('Verificar e terminar a escolha');assert.deepEqual(f.calls,[]);f.toggle(0);f.toggle(1);f.click('Verificar e terminar a escolha');f.click('Repetir a escolha guardada');assert.deepEqual(f.calls,[['recover',false]]);f.toggle(2);f.click('Repetir a escolha guardada');f.click('Manter este aparelho e avaliar de novo');assert.deepEqual(f.calls.slice(1),[['recover',true],['keep']]);f.unmount();
});
test('wrong, oversized and late selected files invalidate consent instead of enabling replacement',async()=>{
 const f=fixture();await verified(f);f.file(1,'wrong');await tick();f.render();assert.match(f.content(),/não corresponde/);assert.equal(f.disabled('Trazer o progresso da conta para este aparelho'),true);
 let release;f.file(1,()=>new Promise(r=>release=r));f.file(1,'wrong newer');await tick();f.render();release('online archive');await tick();f.render();f.toggle(0);f.toggle(1);assert.equal(f.disabled('Trazer o progresso da conta para este aparelho'),true);f.file(0,'local archive',21*1024*1024);await tick();f.render();assert.match(f.content(),/20 MB/);f.unmount();
});
