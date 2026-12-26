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
const previewServiceCalls=[];
fixture.exec(initialAccountSQL('test-owner',password));
const runtime=new Miniflare({
  name:'production-runtime-test',modulesRoot:resolve('dist/server'),
  modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(path=>path!=='index.js'&&path.endsWith('.js'))].map(path=>({type:'ESModule',path:resolve('dist/server',path)})),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  d1Databases:{DB:config.d1_databases[0].database_id},bindings:{...config.vars,...cloudinaryFixture},
  assets:{directory:resolve('dist/client'),routerConfig:{has_user_worker:true}},
  outboundService:async request=>{
    const url=new URL(request.url);
    previewServiceCalls.push(url.hostname+url.pathname);
    if(url.hostname==='drive.google.com'&&url.pathname==='/uc')return new Response(new Uint8Array([0]),{status:206,headers:{'Content-Type':'video/mp4','Content-Range':'bytes 0-0/1000','Content-Length':'1'}});
    if(url.hostname==='api.cloudinary.com'&&url.pathname==='/v1_1/fixture-cloud/video/upload'){
      const fields=new URLSearchParams(await request.text()),id=fields.get('folder')+'/'+fields.get('public_id');
      return Response.json({secure_url:'https://res.cloudinary.com/fixture-cloud/video/upload/v1/'+id+'.mp4',public_id:id,resource_type:'video',format:'mp4',duration:15,bytes:2000000,width:1280,height:720});
    }
    return new Response('External services excluded from the production smoke test',{status:503});
  },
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

  assert.equal((await api('/preview-video','POST',{action:'signature'})).status,401);
  const videoSignature=await api('/preview-video','POST',{action:'signature'},cookie);assert.equal(videoSignature.status,200);
  assert.match(videoSignature.headers.get('Cache-Control'),/no-store/);
  const videoUpload=await videoSignature.json();assert.match(videoUpload.parameters.transformation,/du_15/);assert.match(videoUpload.parameters.transformation,/ac_none/);
  assert.equal(videoUpload.signature,createHash('sha256').update(Object.keys(videoUpload.parameters).sort().map(key=>key+'='+videoUpload.parameters[key]).join('&')+cloudinaryFixture.CLOUDINARY_API_SECRET).digest('hex'));
  assert.ok(!JSON.stringify(videoUpload).includes(cloudinaryFixture.CLOUDINARY_API_SECRET));
  const crossSite=await runtime.dispatchFetch(origin+'/api/studio/preview-video',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({action:'signature'})});assert.equal(crossSite.status,403);
  assert.equal((await api('/preview-video','POST',{action:'unknown'},cookie)).status,400);
  assert.equal((await api('/preview-video','POST',{action:'import-drive',driveUrl:'https://evil.test/file.mp4'},cookie)).status,400);
  assert.equal((await api('/preview-video','POST',{action:'signature',extra:'x'.repeat(9000)},cookie)).status,413);
  const importResponse=await api('/preview-video','POST',{action:'import-drive',driveUrl:'https://drive.google.com/file/d/fixturevideo12345/view'},cookie);assert.equal(importResponse.status,200,(await importResponse.clone().text())+' '+JSON.stringify(previewServiceCalls));
  const imported=await importResponse.json();assert.match(imported.url,/^https:\/\/res\.cloudinary\.com\/fixture-cloud\/video\/upload\//);
  const payf=portfolio.projects.find(project=>project.id==='payf-2026-highlights'),film=payf.videos[0];
  assert.equal((await api('','POST',{project:{...payf,filmPreviews:{...payf.filmPreviews,[film]:imported.url}}},cookie)).status,200);
  const savedPreview=(await (await api('','GET',undefined,cookie)).json()).projects.find(project=>project.id===payf.id);
  assert.equal(savedPreview.filmPreviews[film],imported.url);assert.deepEqual(savedPreview.videos,payf.videos);
  assert.equal((await api('','PATCH',{settings:{showreelPreview:imported.url}},cookie)).status,200);
  const savedSettings=(await (await api('','GET',undefined,cookie)).json()).settings;assert.equal(savedSettings.showreelPreview,imported.url);assert.equal(savedSettings.showreelUrl,portfolio.settings.showreelUrl);

  const beforeReviews=await (await api('','GET',undefined,cookie)).json();
  assert.equal((await api('/reviews')).status,401);
  let reviewsResponse=await api('/reviews','GET',undefined,cookie);assert.equal(reviewsResponse.status,200);assert.match(reviewsResponse.headers.get('Cache-Control'),/private, no-store/);
  let reviewList=await reviewsResponse.json();assert.deepEqual(reviewList,{reviews:[],revision:0});
  const review={id:'runtime-review',name:'Fixture reviewer',quote:'Published feedback fixture for runtime checks.',attribution:'Fixture company',email:'',published:false};
  reviewsResponse=await api('/reviews','POST',{review,revision:reviewList.revision},cookie);assert.equal(reviewsResponse.status,200);reviewList=await reviewsResponse.json();
  assert.ok(!(await (await runtime.dispatchFetch(origin+'/')).text()).includes(review.quote));
  reviewsResponse=await api('/reviews','POST',{review:{...review,published:true},revision:reviewList.revision},cookie);assert.equal(reviewsResponse.status,200);reviewList=await reviewsResponse.json();
  const privateReview={...review,id:'runtime-draft',name:'Private fixture reviewer',quote:'Private draft fixture must stay out of public HTML.',email:'private-fixture@example.test'};
  reviewsResponse=await api('/reviews','POST',{review:privateReview,revision:reviewList.revision},cookie);assert.equal(reviewsResponse.status,200);reviewList=await reviewsResponse.json();
  const reviewedHome=await (await runtime.dispatchFetch(origin+'/')).text();assert.ok(reviewedHome.includes(review.quote));assert.ok(reviewedHome.includes(review.name));assert.ok(!reviewedHome.includes(privateReview.quote));assert.ok(!reviewedHome.includes(privateReview.email));assert.ok(!reviewedHome.includes('Client Full Name'));
  assert.equal((await api('/reviews','POST',{review,revision:0},cookie)).status,409);
  reviewsResponse=await api('/reviews','POST',{review,revision:reviewList.revision},cookie);assert.equal(reviewsResponse.status,200);reviewList=await reviewsResponse.json();
  const sampleHome=await (await runtime.dispatchFetch(origin+'/')).text();assert.ok(sampleHome.includes('class="home-testimonials"'));assert.ok(sampleHome.includes('Client Full Name'));assert.ok(!sampleHome.includes(review.quote));assert.ok(!sampleHome.includes(privateReview.quote));assert.ok(!sampleHome.includes(privateReview.email));assert.ok(!sampleHome.includes('mailto:client.one@example.com'));
  for(const id of [review.id,privateReview.id]){reviewsResponse=await api('/reviews','DELETE',{id,revision:reviewList.revision},cookie);assert.equal(reviewsResponse.status,200);reviewList=await reviewsResponse.json();}
  assert.deepEqual(reviewList.reviews,[]);
  const afterReviews=await (await api('','GET',undefined,cookie)).json();assert.deepEqual(afterReviews.projects,beforeReviews.projects);assert.deepEqual(afterReviews.settings,beforeReviews.settings);

  assert.equal((await api('','PATCH',{settings:{emailSecondary:'runtime-test@example.test'}},cookie)).status,200);
  assert.equal((await (await api('','GET',undefined,cookie)).json()).settings.emailSecondary,'runtime-test@example.test');
  assert.equal((await api('/session','DELETE',undefined,cookie)).status,200);assert.equal((await api('','GET',undefined,cookie)).status,401);
  console.log('PASS: compiled production Worker serves all five original films, preserves draft/noindex boundaries, rejects spoofed owner headers, and supports HTTPS admin sign-in/save/sign-out with the initial salted account.');
  console.log('PASS: preview upload/import auth, origin and payload checks, 15-second signed conversion, project association and showreel persistence with mocked media services.');
  console.log('PASS: configured Cloudinary upload signing requires studio authentication, uses the exact signed fields, and keeps the fixture API secret server-side.');
  console.log('PASS: compiled review CRUD and public rendering keep drafts private, restore display samples when empty, replace samples with published feedback, reject stale edits and preserve profile/projects.');
}finally{fixture.close();await runtime.dispose();}
