import {PGlite} from '@electric-sql/pglite';
import {readFileSync,readdirSync} from 'node:fs';

/**
 * An in-memory database built like the hosted one: Supabase's roles and Auth, then every file of
 * supabase/migrations in order. No network, server connection, env or real Auth.
 * Function-source guards inside the migrations are byte-exact, so Windows line endings are normalized.
 */
const migrations=readdirSync('supabase/migrations').filter(name=>name.endsWith('.sql')).sort()
 .map(name=>readFileSync(`supabase/migrations/${name}`,'utf8').replace(/\r\n/g,'\n')
  // The optional pgcrypto extension is not available here; gen_random_uuid is built in.
  .replace('create extension if not exists pgcrypto;',''));

export async function createAccountDatabase({release=true}={}){
 const db=new PGlite();
 try{
  await db.exec(`create role anon nologin;create role authenticated nologin;create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  grant usage on schema public,auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;
  create schema storage;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;
  grant usage on schema storage to anon,authenticated;grant select,insert,delete on storage.objects to authenticated;`);
  for(const sql of migrations)await db.exec(sql);
  if(release)await db.exec('update progress_private.release_gate set writes_enabled=true where singleton'); // test-only postgres owner
  return db;
 }catch(error){await db.close();throw error;}
}
export async function userQuery(db,userId,sql,args=[],role='authenticated'){
 return db.transaction(async tx=>{
  // Role is a test-controlled enum; user values always use bound parameters.
  if(!['authenticated','anon'].includes(role))throw Error('Invalid test role');
  await tx.exec('set local role '+role);
  await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[userId??'']);
  return tx.query(sql,args);
 });
}
