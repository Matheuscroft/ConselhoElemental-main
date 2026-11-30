import type { AccountMutationKind } from './account-operation-queue';

/** One entity-level delta before it receives a durable operationId/device seq. */
export interface AccountEntityDelta {
  entityType:string; entityId:string; kind:AccountMutationKind; baseHash:string|null; payload:Record<string,unknown>|null;
}
type JsonValue=null|boolean|number|string|JsonValue[]|{[key:string]:JsonValue};
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const json=(value:unknown):string=>JSON.stringify(value);
function canonical(value:unknown):string{
  if(Array.isArray(value))return `[${value.map(canonical).join(',')}]`;
  if(object(value))return `{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value)??'null';
}
async function hash(value:unknown):Promise<string>{
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json(value)))),byte=>byte.toString(16).padStart(2,'0')).join('');
}
const pathPart=(value:string)=>value.replaceAll('~','~0').replaceAll('/','~1');
function identified(values:unknown[]):values is Record<string,unknown>[] {
  if(!values.every(object))return false;
  const ids=values.map(value=>value.id);
  return ids.every(id=>typeof id==='string'&&id.length>0)&&new Set(ids).size===ids.length;
}

/**
 * Converts two JSON-compatible store projections into atomic entity deltas.
 * An entity (including its nested children) is replaced as one unit; concurrent
 * edits to that same entity must be surfaced as a conflict by the future merger.
 * This helper does not apply, queue, or upload any delta.
 */
export async function diffAccountEntityStates(before:unknown,after:unknown):Promise<AccountEntityDelta[]> {
  const deltas:AccountEntityDelta[]=[];
  const emit=async(entityType:string,entityId:string,kind:AccountMutationKind,oldValue:unknown,payload:Record<string,unknown>|null)=>{
    deltas.push({entityType,entityId,kind,baseHash:oldValue===undefined?null:await hash(oldValue),payload});
  };
  const visit=async(path:string,oldValue:unknown,newValue:unknown,existsBefore:boolean,existsAfter:boolean):Promise<void>=>{
    if(existsBefore&&existsAfter&&canonical(oldValue)===canonical(newValue))return;
    if(Array.isArray(oldValue)||Array.isArray(newValue)){
      const oldItems=Array.isArray(oldValue)?oldValue:[],newItems=Array.isArray(newValue)?newValue:[];
      if(identified(oldItems)&&identified(newItems)){
        const oldById=new Map(oldItems.map(item=>[item.id as string,item]));
        const newById=new Map(newItems.map(item=>[item.id as string,item]));
        for(const [id,item] of oldById)if(!newById.has(id))await emit(path,id,'delete',item,null);
        for(const [id,item] of newById){const previous=oldById.get(id);if(!previous||canonical(previous)!==canonical(item))await emit(path,id,'upsert',previous,{value:item});}
        const oldOrder=oldItems.map(item=>item.id),newOrder=newItems.map(item=>item.id);
        if(canonical(oldOrder)!==canonical(newOrder))await emit(`${path}/__order__`,'order', 'upsert',oldOrder,{value:newOrder});
        return;
      }
      await emit(path,'@collection',existsAfter?'upsert':'delete',existsBefore?oldValue:undefined,existsAfter?{value:newItems}:null);return;
    }
    if(object(oldValue)||object(newValue)){
      const oldObject=object(oldValue)?oldValue:{},newObject=object(newValue)?newValue:{};
      const keys=[...new Set([...Object.keys(oldObject),...Object.keys(newObject)])].sort();
      for(const key of keys){const inOld=Object.hasOwn(oldObject,key),inNew=Object.hasOwn(newObject,key);
        await visit(`${path}/${pathPart(key)}`,oldObject[key],newObject[key],inOld&&existsBefore,inNew&&existsAfter);}
      return;
    }
    await emit(path,'@value',existsAfter?'upsert':'delete',existsBefore?oldValue:undefined,existsAfter?{value:newValue as JsonValue}:null);
  };
  await visit('progress',before,after,true,true);
  return deltas;
}
