import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {Miniflare} from 'miniflare';
import {productionSeedSQL,initialAccountSQL,validateProductionBuild} from '../scripts/production.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const config=read('dist/server/wrangler.json');validateProductionBuild(config);
const fixture=new DatabaseSync(':memory:');
const migrations=read('drizzle/meta/_journal.json').entries.map(item=>readFileSync(`drizzle/${item.tag}.sql`,'utf8'));
for(const sql of migrations)fixture.exec(sql);
fixture.exec(productionSeedSQL());
const password='Disposable production runtime passphrase 847';
const cloudinaryFixture={CLOUDINARY_CLOUD_NAME:'fixture-cloud',CLOUDINARY_API_KEY:'fixture-key',CLOUDINARY_API_SECRET:'disposable-upload-fixture-secret'};
fixture.exec(initialAccountSQL('test-owner',password));
const runtime=new Miniflare({
  name:'production-runtime-test',modulesRoot:resolve('dist/server'),
  modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(path=>path!=='index.js'&&path.endsWith('.js'))].map(path=>({type:'ESModule',path:resolve('dist/server',path)})),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  d1Databases:{DB:config.d1_databases[0].database_id},bindings:{...config.vars,...cloudinaryFixture},
  assets:{directory:resolve('dist/client'),routerConfig:{has_user_worker:true}},
  outboundService:()=>new Response('External services excluded from the production smoke test',{status:503}),
});
const origin='https://production-test.example';
try{
  const database=await runtime.getD1Database('DB');
  for(const migration of migrations)for(const sql of migration.replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean))await database.prepare(sql).run();
  for(const table of ['studio_settings','projects','studio_credentials'])for(const row of fixture.prepare(`SELECT * FROM ${table}`).all()){
    const keys=Object.keys(row);await database.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')})`).bind(...Object.values(row)).run();
  }
  for(const path of ['/','/work','/work?category=Documentaries','/contact','/behind-the-lens','/admin']){
    const response=await runtime.dispatchFetch(origin+path);assert.equal(response.status,200,path);assert.match(response.headers.get('X-Robots-Tag'),/noindex/);
    const html=await response.text();assert.ok(path==='/admin'?html.includes('Studio sign in'):html.includes('DIRECTOR TEE MEDIA'),`${path}: expected page branding`);assert.ok(!html.includes(password));
    if(path==='/work?category=Documentaries')assert.match(html,/VOICES FROM THE HALLS 6/);
  }
  for(const film of read('data/client-drive-videos.json')){
    const response=await runtime.dispatchFetch(`${origin}/work/${film.id}/films/1`);assert.equal(response.status,200,film.id);const html=await response.text();
    assert.ok(html.includes(film.fileId));assert.match(html,/<iframe\b/,'Connected production serves original provider players.');assert.doesNotMatch(html,/Offline sample|Full film needs internet/);
  }
  const api=(path,method='GET',body,cookie='')=>runtime.dispatchFetch(origin+'/api/studio'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,'oai-authenticated-user-id':'spoofed-owner','oai-authenticated-user-email':'spoofed@example.test'},body:body?JSON.stringify(body):undefined});
  assert.equal((await api('')).status,401);
  const login=await api('/session','POST',{username:'test-owner',password});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/__Host-portfolio-studio=.*HttpOnly.*Secure/);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const studio=await api('','GET',undefined,cookie);assert.equal(studio.status,200);const portfolio=await studio.json();assert.equal(portfolio.projects.filter(p=>p.published).length,5);
  assert.equal(portfolio.photosConnected,true);
  assert.equal((await api('/upload-signature','POST',{})).status,401);
  const signed=await api('/upload-signature','POST',{},cookie);assert.equal(signed.status,200);
  const upload=await signed.json();
  assert.equal(upload.cloudName,cloudinaryFixture.CLOUDINARY_CLOUD_NAME);assert.equal(upload.apiKey,cloudinaryFixture.CLOUDINARY_API_KEY);
  assert.ok(Math.abs(Date.now()/1000-upload.timestamp)<60);
  assert.equal(upload.signature,createHash('sha1').update(`folder=${upload.folder}&timestamp=${upload.timestamp}${cloudinaryFixture.CLOUDINARY_API_SECRET}`).digest('hex'));
  assert.ok(!JSON.stringify(upload).includes(cloudinaryFixture.CLOUDINARY_API_SECRET));
  assert.equal((await api('','PATCH',{settings:{emailSecondary:'runtime-test@example.test'}},cookie)).status,200);
  assert.equal((await (await api('','GET',undefined,cookie)).json()).settings.emailSecondary,'runtime-test@example.test');
  assert.equal((await api('/session','DELETE',undefined,cookie)).status,200);assert.equal((await api('','GET',undefined,cookie)).status,401);
  console.log('PASS: compiled production Worker serves all five original films, preserves draft/noindex boundaries, rejects spoofed owner headers, and supports HTTPS admin sign-in/save/sign-out with the initial salted account.');
  console.log('PASS: configured Cloudinary upload signing requires studio authentication, uses the exact signed fields, and keeps the fixture API secret server-side.');
}finally{fixture.close();await runtime.dispose();}
