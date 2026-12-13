import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';

// Run the authored routes, native crypto and D1 together, without an external service.
const compiled=await build({stdin:{contents:"import * as session from './app/api/studio/session/route.ts';import * as account from './app/api/studio/account/route.ts';import * as studio from './app/api/studio/route.ts';import {hashStudioPassword} from './lib/studio-password.ts';export default {async fetch(request){const path=new URL(request.url).pathname;if(path==='/test-hash')return Response.json({hash:await hashStudioPassword('Disposable runtime test passphrase 912')});const routes=path.endsWith('/session')?session:path.endsWith('/account')?account:studio;return routes[request.method](request);}}",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'neutral',external:['node:crypto','cloudflare:workers'],plugins:[{name:'local-auth-fixture',setup(b){b.onResolve({filter:/chatgpt-auth$/},()=>({path:'auth',namespace:'test'}));b.onResolve({filter:/^next\/headers$/},()=>({path:'headers',namespace:'test'}));b.onLoad({filter:/.*/,namespace:'test'},({path})=>({contents:path==='auth'?'export async function getChatGPTUser(){return null;}':'export async function headers(){return new Headers();}'}));}}]});
const runtime=new Miniflare({modules:true,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],script:compiled.outputFiles[0].text,d1Databases:{DB:'00000000-0000-4000-8000-000000000000'}});
try{
 const database=await runtime.getD1Database('DB');
 for(const migration of JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries){
   for(const sql of readFileSync(`drizzle/${migration.tag}.sql`,'utf8').replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean))await database.prepare(sql).run();
 }
 const hashed=await (await runtime.dispatchFetch('https://local.test/test-hash')).json();
 assert.match(hashed.hash,/^scrypt-v1:/);
 await database.prepare("INSERT INTO studio_credentials (key,username,password_hash,updated_at) VALUES ('client','test-client',?,?)").bind(hashed.hash,Date.now()).run();
 async function request(path,method='GET',body,cookie=''){
   const response=await runtime.dispatchFetch('https://local.test/api/studio'+path,{method,headers:{Origin:'https://local.test','Content-Type':'application/json',Cookie:cookie},body:body?JSON.stringify(body):undefined});
   return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
 }
 assert.equal((await request('')).status,401);
 let result=await request('/session','POST',{username:'test-client',password:'Disposable runtime test passphrase 912'});
 assert.equal(result.status,200);assert.ok(result.cookie);
 const cookie=result.cookie;
 assert.equal((await request('','GET',undefined,cookie)).status,200);
 assert.equal((await request('/account','GET',undefined,cookie)).body.requiresCurrentPassword,true);
 result=await request('/account','POST',{username:'test-client',password:'Replacement runtime test passphrase 123',confirmPassword:'Replacement runtime test passphrase 123',currentPassword:'Disposable runtime test passphrase 912'},cookie);
 assert.equal(result.status,200);assert.ok(result.cookie);
 assert.equal((await request('','GET',undefined,cookie)).status,401);
 const fresh=result.cookie;
 assert.equal((await request('','GET',undefined,fresh)).status,200);
 assert.equal((await request('/session','DELETE',undefined,fresh)).status,200);
 assert.equal((await request('','GET',undefined,fresh)).status,401);
 console.log('PASS: native Workers scrypt, D1 migrations, sign-in, protected studio/account access, credential changes, replacement sessions, logout and revocation.');
}finally{await runtime.dispose();}
