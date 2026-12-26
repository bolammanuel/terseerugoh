import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const sqlite=new DatabaseSync(':memory:');
for(const migration of JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries)sqlite.exec(readFileSync(`drizzle/${migration.tag}.sql`,'utf8'));
let interfere=false;
const database={prepare(sql){let values=[];return {bind(...args){values=args;return this;},async first(){return sqlite.prepare(sql).get(...values)||null;},async all(){return {results:sqlite.prepare(sql).all(...values)};},async run(){
 if(interfere&&sql.startsWith('INSERT INTO studio_settings')){interfere=false;sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='client-reviews'").run(JSON.stringify({version:1,revision:999,reviews:[]}));}
 const result=sqlite.prepare(sql).run(...values);return {meta:{changes:Number(result.changes)}};
}};}};
const owner={userId:'fixture-review-owner',displayName:'Test owner',email:'owner@example.test'};
globalThis.__reviewsTest={env:{DB:database,STUDIO_PRIVATE_BOOTSTRAP:'true'},user:null};
const compiled=await build({stdin:{contents:"export * as route from './app/api/studio/reviews/route';export * from './lib/reviews';export * from './lib/reviews-store';export {readHomepage} from './lib/public-portfolio';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'reviews-context',setup(b){
 b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'fixture'}));
 b.onResolve({filter:/chatgpt-auth$/},()=>({path:'auth',namespace:'fixture'}));
 b.onResolve({filter:/^next\/headers$/},()=>({path:'headers',namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({contents:path==='env'?'export const env=globalThis.__reviewsTest.env;':path==='headers'?'export async function headers(){return new Headers();}':'export async function getChatGPTUser(){return globalThis.__reviewsTest.user;}'}));
}}]});
const mod=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const origin='https://reviews.example.test';
async function request(method='GET',body,source=origin){
 const response=await mod.route[method](new Request(origin+'/api/studio/reviews',{method,headers:{Origin:source,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}));
 return {status:response.status,headers:response.headers,data:await response.json()};
}
const fixture={id:'fixture-review',name:'Fixture reviewer',quote:'Fixture feedback for automated tests only.',attribution:'Fixture company',email:'reviewer@example.test',published:false};
try{
 assert.ok(JSON.parse(readFileSync('data/testimonials.json','utf8')).every(review=>review.placeholder===true),'Display samples remain explicitly marked and are never seeded into client review storage.');
 assert.deepEqual(await mod.readPublicReviews(),[]);assert.deepEqual((await mod.readHomepage()).reviews,[]);
 for(const method of ['GET','POST','DELETE'])assert.equal((await request(method,method==='GET'?undefined:{revision:0,review:fixture})).status,401);
 globalThis.__reviewsTest.user=owner;
 const empty=await request();assert.equal(empty.status,200);assert.deepEqual(empty.data,{reviews:[],revision:0});assert.match(empty.headers.get('Cache-Control'),/private, no-store/);
 const profile='{"name":"Fixture owner","bio":"Keep this biography exactly."}';
 sqlite.prepare("INSERT INTO studio_settings (key,value) VALUES ('profile',?)").run(profile);
 sqlite.prepare("INSERT INTO studio_settings (key,value) VALUES ('initialized','true')").run();
 const unchanged=()=>{assert.equal(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value,profile);assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM projects').get().count,0);};
 assert.equal((await request('POST',{review:fixture,revision:0},'https://other.example')).status,403);
 globalThis.__reviewsTest.user={...owner,userId:'another-user'};assert.equal((await request()).status,403);globalThis.__reviewsTest.user=owner;
 for(const review of [{...fixture,quote:''},{...fixture,name:''},{...fixture,quote:'x'.repeat(1501)},{...fixture,email:'bad-email'},{...fixture,published:'true'},{...fixture,id:'../not-an-id'},{...fixture,placeholder:true}])assert.equal((await request('POST',{review,revision:0})).status,400);
 const tooLarge=await request('POST',{revision:0,extra:'x'.repeat(9000)});assert.equal(tooLarge.status,413);
 let saved=await request('POST',{review:fixture,revision:0});assert.equal(saved.status,200);assert.equal(saved.data.revision,1);unchanged();
 assert.deepEqual(await mod.readPublicReviews(),[]);assert.deepEqual((await mod.readHomepage()).reviews,[]);
 const publicFixture={...fixture,published:true};
 saved=await request('POST',{review:publicFixture,revision:1});assert.equal(saved.status,200);assert.equal(saved.data.reviews.length,1);
 const draft={...fixture,id:'private-review',quote:'Private draft quote must never be public.',email:'private-draft@example.test'};
 saved=await request('POST',{review:draft,revision:2});assert.equal(saved.status,200);
 const visible=await mod.readPublicReviews();assert.equal(visible.length,1);assert.equal(visible[0].quote,fixture.quote);assert.ok(!('published' in visible[0]));
 const homepage=JSON.stringify(await mod.readHomepage());assert.ok(homepage.includes(fixture.quote));assert.ok(!homepage.includes(draft.quote));assert.ok(!homepage.includes(draft.email));unchanged();
 const before=sqlite.prepare("SELECT value FROM studio_settings WHERE key='client-reviews'").get().value;
 assert.equal((await request('POST',{review:{...fixture,quote:'Stale edit'},revision:1})).status,409);
 assert.equal(sqlite.prepare("SELECT value FROM studio_settings WHERE key='client-reviews'").get().value,before);
 saved=await request('POST',{review:fixture,revision:3});assert.equal(saved.status,200);assert.deepEqual(await mod.readPublicReviews(),[]);
 assert.equal((await request('DELETE',{id:fixture.id,revision:3})).status,409);
 assert.equal((await request('DELETE',{id:'unknown',revision:4})).status,404);
 saved=await request('DELETE',{id:fixture.id,revision:4});assert.equal(saved.status,200);assert.deepEqual(saved.data.reviews.map(r=>r.id),[draft.id]);
 for(let i=0;i<mod.MAX_REVIEWS-1;i++){saved=await request('POST',{review:{...fixture,id:'fixture-'+i},revision:saved.data.revision});assert.equal(saved.status,200);}
 assert.equal((await request('POST',{review:{...fixture,id:'too-many'},revision:saved.data.revision})).status,400);
 interfere=true;assert.equal((await request('POST',{review:{...fixture,id:draft.id},revision:saved.data.revision})).status,409);
 assert.equal((await request()).data.revision,999,'A concurrent write must survive the stale transaction.');
 sqlite.prepare("UPDATE studio_settings SET value='broken json' WHERE key='client-reviews'").run();
 assert.deepEqual(await mod.readPublicReviews(),[]);assert.equal((await request()).status,503);assert.equal((await request('POST',{review:fixture,revision:0})).status,503);unchanged();
 console.log('PASS: real-review storage, private drafts/public-only serialization, authenticated bounded CRUD, origin/owner checks, stale-window/concurrent-write protection, safe empty/corrupt data and unchanged profile/projects.');
}finally{sqlite.close();delete globalThis.__reviewsTest;}
