import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomBytes,scryptSync} from 'node:crypto';
import {Miniflare} from 'miniflare';

assert.ok(existsSync('dist/server/wrangler.json'),'Run npm run build:offline first.');
const seed=JSON.parse(readFileSync('data/local-portfolio.json','utf8'));
const outbound=[];
const runtime=new Miniflare({
  name:'terseerugoh-local-test',modulesRoot:resolve('dist/server'),
  modules:['index.js',...readdirSync('dist/server',{recursive:true}).filter(path=>path!=='index.js'&&path.endsWith('.js'))]
    .map(path=>({type:'ESModule',path:resolve('dist/server',path)})),
  compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],
  d1Databases:{DB:'00000000-0000-4000-8000-000000000000'},
  bindings:{SEO_INDEXING_ENABLED:'false',PUBLIC_SITE_URL:''},
  assets:{directory:resolve('dist/client'),routerConfig:{has_user_worker:true}},
  outboundService:request=>{outbound.push(request.url);return new Response('External network disabled for this test',{status:503});},
});
const origin='http://localhost:5173';
try{
  const db=await runtime.getD1Database('DB');
  for(const migration of JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries){
    for(const sql of readFileSync(`drizzle/${migration.tag}.sql`,'utf8').replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
  }
  await db.prepare("INSERT INTO studio_settings (key,value) VALUES ('initialized','true'),('profile',?)").bind(JSON.stringify(seed.settings)).run();
  for(const p of seed.projects)await db.prepare('INSERT INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(p.id,p.title,p.category,p.description,p.location,p.year,p.cover,JSON.stringify(p.images),JSON.stringify(p.videos),JSON.stringify(p.filmPreviews||{}),p.published?1:0,p.position,p.demo?1:0,JSON.stringify({imageDescriptions:p.imageDescriptions||{},filmAccessibility:p.filmAccessibility||{}})).run();
  const password='Disposable offline review test passphrase 52',salt=randomBytes(16);
  const hash=`scrypt-v1:${salt.toString('hex')}:${scryptSync(password,salt,32,{N:16384,r:8,p:5,maxmem:32*1024*1024}).toString('hex')}`;
  await db.prepare("INSERT INTO studio_credentials (key,username,password_hash,updated_at) VALUES ('client','test-review',?,?)").bind(hash,Date.now()).run();
  const assets=new Set(['/fonts/manrope.woff2','/fonts/manrope-semibold.woff2','/fonts/cormorant.woff2','/fonts/cormorant-italic.woff2','/videos/showreel-preview.mp4','/videos/sample-preview.mp4','/videos/nsitf-preview.mp4','/videos/asw-preview.mp4','/videos/payf-preview.mp4','/videos/wedding-preview.mp4','/images/lens-hero.webp','/images/lens-hero-small.webp']);
  const films=JSON.parse(readFileSync('data/client-drive-videos.json','utf8'));
  const paths=['/','/work','/work?page=2','/work?category=Conferences','/behind-the-lens','/contact','/admin',...films.flatMap(p=>[`/work/${p.id}`,`/work/${p.id}/films/1`])];
  for(const path of paths){
    const response=await runtime.dispatchFetch(origin+path);assert.equal(response.status,200,path);
    const html=await response.text();assert.match(html,/TerseerUgoh/,path);
    for(const font of ['cormorant','cormorant-italic','manrope']){
      const link=[...html.matchAll(/<link\b[^>]*>/g)].map(match=>match[0]).find(tag=>tag.includes(`/fonts/${font}.woff2`));
      assert.ok(link,`${path}: critical font preload ${font}`);
      assert.match(link,/rel="preload"/);assert.match(link,/as="font"/);assert.match(link,/type="font\/woff2"/);assert.match(link,/crossorigin="anonymous"/i);
      assert.ok(html.indexOf(link)<html.indexOf('<body'),`${path}: fonts discovered before body`);
    }
    if(path.includes('/films/')){
      const ownFilm=films.some(p=>path.startsWith(`/work/${p.id}/films/`));
      if(ownFilm){assert.doesNotMatch(html,/<video\b|Offline sample/);assert.match(html,/Full film needs internet/);}
      else{assert.match(html,/<video\b/);assert.match(html,/Offline sample/);}
      assert.doesNotMatch(html,/<iframe\b/);
      assert.doesNotMatch(html,/<img[^>]*src=""/,"A film without an offline poster must not render a broken image.");
    }
    for(const [,source] of html.matchAll(/(?:src|href)="(\/(?:_next|images|fonts|videos)\/[^"?]+)(?:\?[^"']*)?"/g))assets.add(source.replaceAll('&amp;','&'));
  }
  for(const p of seed.projects)for(const src of [p.cover,...p.images])if(src.startsWith('/'))assets.add(src);
  for(const asset of assets){
    const response=await runtime.dispatchFetch(origin+asset);assert.equal(response.status,200,asset);assert.ok((await response.arrayBuffer()).byteLength>0,asset);
  }
  const range=await runtime.dispatchFetch(origin+'/videos/nsitf-preview.mp4',{headers:{Range:'bytes=0-31'}});
  assert.ok([200,206].includes(range.status));
  const delivered=(await range.arrayBuffer()).byteLength;
  assert.equal(delivered,range.status===206?32:readFileSync('public/videos/nsitf-preview.mp4').byteLength);
  async function api(path='',method='GET',body,cookie='',extra={}){
    const response=await runtime.dispatchFetch(origin+'/api/studio'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,...extra},body:body?JSON.stringify(body):undefined});
    return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  }
  assert.equal((await api()).status,401);
  assert.equal((await api('','GET',undefined,'',{'oai-authenticated-user-id':'forged','oai-authenticated-user-email':'forged@example.test'})).status,401);
  let response=await api('/session','POST',{username:'test-review',password});assert.equal(response.status,200);assert.ok(response.cookie);
  const cookie=response.cookie,studio=await api('','GET',undefined,cookie);
  for(const path of ['/?preview=photos','/work?preview=photos','/work/the-way-we-love?preview=photos&media=photos']){
    const anonymous=await runtime.dispatchFetch(origin+path,{redirect:'manual'});
    assert.ok([302,303,307].includes(anonymous.status),`${path}: expected sign-in redirect, got ${anonymous.status}`);
    assert.match(anonymous.headers.get('location'),/\/admin$/);
    const review=await runtime.dispatchFetch(origin+path,{headers:{Cookie:cookie}});assert.equal(review.status,200,path);
    assert.match(await review.text(),/Photo-story preview/);assert.match(review.headers.get('Cache-Control'),/private.*no-store/);
  }

  const galleryPath='/api/photo-gallery?id=the-way-we-love&preview=photos';
  assert.equal((await runtime.dispatchFetch(origin+galleryPath)).status,401);
  const sampleGallery=await runtime.dispatchFetch(origin+galleryPath,{headers:{Cookie:cookie}});
  assert.equal(sampleGallery.status,200);assert.equal((await sampleGallery.json()).images.length,3);
  assert.match(sampleGallery.headers.get('Cache-Control'),/private.*no-store/);assert.equal(sampleGallery.headers.get('X-Robots-Tag'),'noindex, nofollow');
  assert.equal(studio.status,200);assert.equal(studio.body.projects.length,seed.projects.length+Number(!seed.projects.some(p=>p.id==='voices-from-the-halls-6')));
  for(const film of films){
    const saved=studio.body.projects.find(p=>p.id===film.id);assert.ok(saved);assert.equal(saved.title,film.title);
    assert.ok(saved.videos.includes(`https://drive.google.com/file/d/${film.fileId}/preview`));
  }
  const admin=await runtime.dispatchFetch(origin+'/admin',{headers:{Cookie:cookie,Host:'localhost:5173'}});
  const adminHtml=await admin.text();assert.equal(admin.status,200);assert.match(adminHtml,/Your projects/);assert.doesNotMatch(adminHtml,/These starter collections/);
  const project=studio.body.projects.find(p=>p.id==='somewhere-in-between');
  assert.equal(project.images.length,4);assert.equal(project.videos.length,2);
  const title='Temporary offline test edit';
  assert.equal((await api('','POST',{project:{...project,title}},cookie)).status,200);
  assert.equal((await api('','GET',undefined,cookie)).body.projects.find(p=>p.id===project.id).title,title);
  assert.equal((await api('','POST',{project},cookie)).status,200);
  assert.equal((await api('/session','DELETE',undefined,cookie)).status,200);
  assert.equal((await api('','GET',undefined,cookie)).status,401);
  assert.deepEqual(outbound,[],'The offline presentation must not fetch an external service.');
  console.log(`PASS: built offline pages, ${assets.size} bundled assets, local film players/video delivery, spoofed-header rejection, password login/admin page, project grids/data, saved/restored edits, logout and zero external fetches.`);
}finally{await runtime.dispose();}
