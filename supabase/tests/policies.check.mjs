import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
// Runs the migrations on an in-memory Postgres with stand-ins for Supabase's auth and storage, then tries to break the rules.

const OWN='11111111-1111-1111-1111-111111111111',MGR='22222222-2222-2222-2222-222222222222',MGR2='44444444-4444-4444-4444-444444444444',NOBODY='33333333-3333-3333-3333-333333333333';
let pass=0,fail=0;
const db=new PGlite();
async function as(uid){await db.exec('reset role');if(uid){await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role authenticated');}else{await db.query("select set_config('request.jwt.claim.sub','',false)");await db.exec('set role anon');}}
async function ok(name,fn){try{await fn();pass++;console.log('  ok  ',name)}catch(e){fail++;console.log('  FAIL',name,'-',e.message)}}
async function rejects(name,sql,params,re){await ok(name,async()=>{let err=null;try{await db.query(sql,params||[])}catch(e){err=e}if(!err)throw new Error('expected an error');if(re&&!re.test(err.message))throw new Error('wrong error: '+err.message)})}
async function zero(name,sql,params){await ok(name,async()=>{const r=await db.query(sql,params||[]);if((r.affectedRows??r.rows.length)!==0)throw new Error('expected 0 rows, got '+(r.affectedRows??r.rows.length))})}
(async()=>{
await db.exec(`
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated;
create schema auth; create schema storage;
grant usage on schema auth, storage to anon, authenticated;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects(id uuid default gen_random_uuid() primary key, bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
grant select, insert on storage.objects to authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant execute on function storage.foldername(text) to authenticated;
`);
for (const f of ['0001_profiles.sql', '0002_bi.sql', '0001_profiles.sql']) await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
await db.exec(`insert into auth.users(id,email) values ('${OWN}','owner@x.co'),('${MGR}','mgr@x.co'),('${MGR2}','mgr2@x.co'),('${NOBODY}','none@x.co');`);
await db.exec(`delete from public.profiles where id='${NOBODY}'; update public.profiles set role='Owner' where id='${OWN}';`);
console.log('profiles:',(await db.query('select email,role from public.profiles order by email')).rows.map(r=>r.email+':'+r.role).join(' '));

console.log('\nprofiles');
await as(MGR);
await zero('manager cannot promote self',`update public.profiles set role='Owner' where id='${MGR}'`);
await as(NOBODY);
await ok('user without profile sees no profiles',async()=>{if((await db.query('select * from public.profiles')).rows.length)throw new Error('saw rows')});


const q=async(sql,p)=>(await db.query(sql,p)).rows;
const good='{"minCashRunwayMonths":10,"maxOverdueInvoices":2,"minInventoryFillRatePct":93,"maxProjectOverrunPct":90,"maxAttritionPct":8.5}';
console.log('\nbi');
await as(MGR);
await rejects('manager cannot save thresholds',`insert into public.bi_settings(key,value) values ('thresholds','${good}')`,[],/row-level security/);
await as(OWN);
await ok('owner saves thresholds; author is recorded',async()=>{const r=(await q(`insert into public.bi_settings(key,value,updated_by) values ('thresholds','${good}','${MGR}') returning updated_by`))[0];if(r.updated_by!==OWN)throw new Error('spoofed')});
await rejects('missing field rejected',`update public.bi_settings set value='{"minCashRunwayMonths":1}'`,[],/Missing threshold/);
await rejects('negative value rejected',`update public.bi_settings set value=jsonb_set('${good}'::jsonb,'{maxOverdueInvoices}','-1')`,[],/out of range/);
await rejects('percentage above 100 rejected',`update public.bi_settings set value=jsonb_set('${good}'::jsonb,'{maxAttritionPct}','150')`,[],/above 100/);
await ok('owner updates thresholds',async()=>{await db.query(`update public.bi_settings set value=jsonb_set('${good}'::jsonb,'{maxOverdueInvoices}','5')`)});
await as(MGR);
await ok('manager can read thresholds',async()=>{const r=await q('select value from public.bi_settings');if(r.length!==1||r[0].value.maxOverdueInvoices!==5)throw new Error(JSON.stringify(r))});
await ok('manager cannot change thresholds (0 rows)',async()=>{const r=await db.query(`update public.bi_settings set value=jsonb_set('${good}'::jsonb,'{maxOverdueInvoices}','0')`);if(r.affectedRows!==0)throw new Error('changed')});
await as(NOBODY);
await ok('non-staff sees nothing',async()=>{if((await q('select * from public.bi_settings')).length)throw new Error('saw')});
await as(null);
await rejects('anonymous cannot read','select * from public.bi_settings',[],/permission denied/);
console.log('\n'+pass+' passed, '+fail+' failed');
process.exit(fail?1:0);
})();
