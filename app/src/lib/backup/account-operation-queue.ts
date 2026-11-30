/** Durable, idempotent mutation queue foundation for bidirectional account sync.
 * This module is intentionally not wired to domain stores or Supabase yet. */
export const ACCOUNT_OPERATION_QUEUE_PREFIX='ce:account-operation-queue:v1:';
export const ACCOUNT_OPERATION_DEVICE_KEY='ce:account-operation-device:v1';
export const MAX_QUEUED_ACCOUNT_OPERATIONS=5000;
export const MAX_ACCOUNT_OPERATION_BYTES=256*1024;

export type AccountMutationKind='upsert'|'delete';
export interface AccountOperation {
  operationId:string; deviceId:string; sequence:number; entityType:string; entityId:string;
  kind:AccountMutationKind; baseHash:string|null; payload:Record<string,unknown>|null; createdAt:string;
}
export interface AccountOperationQueue {format:'conselho-elemental-operation-queue';version:1;origin:string;userId:string;deviceId:string;nextSequence:number;operations:AccountOperation[]}
export interface AccountOperationQueueEnvelope {payload:string;checksum:string}
export interface AccountOperationStorage extends Pick<Storage,'getItem'|'setItem'|'removeItem'>{}

const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const uuid=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
const hash=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const fail=():never=>{throw new Error('A fila de sincronização local precisa de revisão. Preserve as cópias deste aparelho.');};
const digest=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const keyFor=(origin:string,userId:string)=>`${ACCOUNT_OPERATION_QUEUE_PREFIX}${encodeURIComponent(origin)}:${userId}`;
function assertOperation(value:unknown):asserts value is AccountOperation{
  if(!object(value)||Object.keys(value).length!==9||!['operationId','deviceId','sequence','entityType','entityId','kind','baseHash','payload','createdAt'].every(key=>Object.hasOwn(value,key)))fail();
  if(!uuid(value.operationId)||!uuid(value.deviceId)||!Number.isSafeInteger(value.sequence)||Number(value.sequence)<1
    // JSON Pointer style paths emitted by account-operation-diff include
    // escaped field names (~0/~1) and reserved markers such as __order__.
    ||typeof value.entityType!=='string'||!/^[a-z][a-z0-9_./~@-]{0,511}$/.test(value.entityType)
    ||typeof value.entityId!=='string'||value.entityId.length<1||value.entityId.length>512
    ||(value.kind!=='upsert'&&value.kind!=='delete')||(value.baseHash!==null&&!hash(value.baseHash))
    ||(value.kind==='upsert'&&!object(value.payload))||(value.kind==='delete'&&value.payload!==null)
    ||typeof value.createdAt!=='string'||!Number.isFinite(Date.parse(value.createdAt)))fail();
  const encoded=JSON.stringify(value);if(new TextEncoder().encode(encoded).byteLength>MAX_ACCOUNT_OPERATION_BYTES)fail();
}
function assertQueue(value:unknown,origin:string,userId:string):asserts value is AccountOperationQueue{
  if(!object(value)||Object.keys(value).length!==7||value.format!=='conselho-elemental-operation-queue'||value.version!==1
    ||value.origin!==origin||value.userId!==userId||!uuid(value.deviceId)||!Number.isSafeInteger(value.nextSequence)||Number(value.nextSequence)<1
    ||!Array.isArray(value.operations)||value.operations.length>MAX_QUEUED_ACCOUNT_OPERATIONS)fail();
  let previous=0;const ids=new Set<string>();
  for(const operation of value.operations){assertOperation(operation);if(operation.deviceId!==value.deviceId||operation.sequence<=previous||operation.sequence>=Number(value.nextSequence)||ids.has(operation.operationId))fail();previous=operation.sequence;ids.add(operation.operationId);}
}
async function encode(value:AccountOperationQueue){const payload=JSON.stringify(value);return JSON.stringify({payload,checksum:await digest(payload)} satisfies AccountOperationQueueEnvelope);}
async function read(storage:AccountOperationStorage,origin:string,userId:string):Promise<AccountOperationQueue|null>{
  const raw=storage.getItem(keyFor(origin,userId));if(raw===null)return null;
  let envelope:unknown;try{envelope=JSON.parse(raw);}catch{return fail();}
  if(!object(envelope)||Object.keys(envelope).length!==2||typeof envelope.payload!=='string'||!hash(envelope.checksum)||await digest(envelope.payload)!==envelope.checksum)return fail();
  let value:unknown;try{value=JSON.parse(envelope.payload);}catch{return fail();}
  assertQueue(value,origin,userId);return value;
}
function ensureDevice(storage:AccountOperationStorage){
  const existing=storage.getItem(ACCOUNT_OPERATION_DEVICE_KEY);if(existing!==null){if(!uuid(existing))fail();return existing;}
  const id=crypto.randomUUID();storage.setItem(ACCOUNT_OPERATION_DEVICE_KEY,id);if(storage.getItem(ACCOUNT_OPERATION_DEVICE_KEY)!==id)fail();return id;
}
async function write(storage:AccountOperationStorage,key:string,queue:AccountOperationQueue){
  assertQueue(queue,queue.origin,queue.userId);const raw=await encode(queue);storage.setItem(key,raw);if(storage.getItem(key)!==raw)fail();
}

/** Creates a queue only for its explicit account and app origin. No remote work. */
export async function inspectAccountOperationQueue(storage:AccountOperationStorage,origin:string,userId:string){
  if(!origin||!uuid(userId))fail();const queue=await read(storage,origin,userId);
  return queue?Object.freeze({...queue,operations:Object.freeze(queue.operations.map(operation=>Object.freeze({...operation,payload:operation.payload&&Object.freeze({...operation.payload})})))}):null;
}

/** Append is idempotent by operationId and records deletes as tombstones. */
export async function enqueueAccountOperation(storage:AccountOperationStorage,input:{origin:string;userId:string;entityType:string;entityId:string;kind:AccountMutationKind;baseHash:string|null;payload:Record<string,unknown>|null;operationId?:string;createdAt?:string}){
  if(!input.origin||!uuid(input.userId))fail();
  const current=await read(storage,input.origin,input.userId),deviceId=current?.deviceId??ensureDevice(storage);
  const duplicate=input.operationId?current?.operations.find(existing=>existing.operationId===input.operationId):undefined;
  if(duplicate){
    const same=duplicate.entityType===input.entityType&&duplicate.entityId===input.entityId&&duplicate.kind===input.kind
      &&duplicate.baseHash===input.baseHash&&JSON.stringify(duplicate.payload)===JSON.stringify(input.payload);
    if(!same)fail();return duplicate.operationId;
  }
  const operation:AccountOperation={operationId:input.operationId??crypto.randomUUID(),deviceId,sequence:current?.nextSequence??1,
    entityType:input.entityType,entityId:input.entityId,kind:input.kind,baseHash:input.baseHash,
    payload:input.payload===null?null:JSON.parse(JSON.stringify(input.payload)),createdAt:input.createdAt??new Date().toISOString()};
  assertOperation(operation);
  const queue:AccountOperationQueue={format:'conselho-elemental-operation-queue',version:1,origin:input.origin,userId:input.userId,deviceId,nextSequence:operation.sequence+1,operations:[...(current?.operations??[]),operation]};
  if(queue.operations.length>MAX_QUEUED_ACCOUNT_OPERATIONS)fail();
  await write(storage,keyFor(input.origin,input.userId),queue);return operation.operationId;
}

/** Acknowledge explicit operation IDs only after a future server receipt. */
export async function acknowledgeAccountOperations(storage:AccountOperationStorage,input:{origin:string;userId:string;operationIds:readonly string[]}){
  if(!input.origin||!uuid(input.userId)||input.operationIds.some(id=>!uuid(id)))fail();
  const queue=await read(storage,input.origin,input.userId);if(!queue)return 0;
  const acknowledged=new Set(input.operationIds);if([...acknowledged].some(id=>!queue.operations.some(operation=>operation.operationId===id)))fail();
  const retained=queue.operations.filter(operation=>!acknowledged.has(operation.operationId));if(retained.length===queue.operations.length)return 0;
  await write(storage,keyFor(input.origin,input.userId),{...queue,operations:retained});return queue.operations.length-retained.length;
}
