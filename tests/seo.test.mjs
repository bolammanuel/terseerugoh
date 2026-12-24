import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const sqlite=new DatabaseSync(':memory:');
for(const migration of JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries)sqlite.exec(readFileSync(`drizzle/${migration.tag}.sql`,'utf8'));
const database={prepare(sql){let values=[];return {bind(...args){values=args;return this},async first(){return sqlite.prepare(sql).get(...values)||null},async all(){return {results:sqlite.prepare(sql).all(...values)}},async run(){return sqlite.prepare(sql).run(...values)}}}};
const env={DB:database};globalThis.__seoTest={env};
const compiled=await build({stdin:{contents:`
export * from './lib/seo.ts';
export {cleanFilmAccessibility} from './lib/portfolio-store.ts';
export {readSearchProjects} from './lib/public-portfolio.ts';
export {default as sitemap} from './app/sitemap.ts';
export {default as robots} from './app/robots.ts';
export {generateMetadata as homeMetadataRoute} from './app/page.tsx';
export {generateMetadata as workMetadataRoute} from './app/work/page.tsx';
export {generateMetadata as projectMetadataRoute} from './app/work/[id]/page.tsx';
export {default as FilmPage,generateMetadata as filmMetadataRoute} from './app/work/[id]/films/[number]/page.tsx';
export {default as ProfilePage} from './app/profile-page.tsx';
export {generateMetadata as projectPageMetadataRoute} from './app/work/[id]/page.tsx';
export {default as ProjectDetail} from './app/work/[id]/project-detail.tsx';
export {default as VideoModal} from './app/video-modal.tsx';
export {default as worker} from './worker/index.ts';
export {renderToStaticMarkup} from 'react-dom/server';
export {createElement} from 'react';
`,resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,format:'esm',platform:'node',banner:{js:"import {createRequire} from 'node:module';const require=createRequire(process.cwd()+'/tests/seo.test.mjs');"},define:{'import.meta.env.DEV':'false'},plugins:[{name:'seo-context',setup(b){
  b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'test'}));
  b.onResolve({filter:/chatgpt-auth$/},()=>({path:'auth',namespace:'test'}));
  b.onResolve({filter:/^next\/headers$/},()=>({path:'headers',namespace:'test'}));
  b.onResolve({filter:/^next\/navigation$/},()=>({path:'navigation',namespace:'test'}));
  b.onResolve({filter:/^vinext\/server\/fetch-handler$/},()=>({path:'handler',namespace:'test'}));
  b.onLoad({filter:/.*/,namespace:'test'},({path})=>({contents:path==='env'?'export const env=globalThis.__seoTest.env;':path==='headers'?'export async function headers(){return new Headers();}':path==='navigation'?'export function notFound(){throw new Error("Not found");}export function redirect(){throw new Error("Redirect");}':path==='handler'?'export default {async fetch(request){return new Response("Fixture response",{status:new URL(request.url).pathname==="/missing"?404:200});}};':'export async function getChatGPTUser(){return null;}export async function requireChatGPTUser(){throw new Error("Sign in");}'}));
}}]});
const mod=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64')).catch(error=>{console.error(error.message);process.exit(1);});
const settings={name:'TerseerUgoh',businessName:'DIRECTOR TEE MEDIA',bio:'A photographer and cinematographer.',email:'studio@example.com',phone:'+2348060000000',instagram:'https://www.instagram.com/example/',instagramSecondary:'',linkedin:'https://www.linkedin.com/in/example/',tagline:'Photography & film',location:''};
const privateConfig=mod.searchConfig({}),publicConfig=mod.searchConfig({PUBLIC_SITE_URL:'https://portfolio.example.com',SEO_INDEXING_ENABLED:'true'});
assert.equal(privateConfig.indexing,false);assert.equal(publicConfig.indexing,true);
for(const url of ['http://portfolio.example.com','https://person:pass@portfolio.example.com','https://portfolio.example.com/path','https://portfolio.example.com/?x=1','https://portfolio.example.com/#x','https://127.0.0.1','https://localhost','https://private.local'])assert.deepEqual(mod.searchConfig({PUBLIC_SITE_URL:url,SEO_INDEXING_ENABLED:'true'}),privateConfig);
assert.equal(mod.searchConfig({PUBLIC_SITE_URL:'https://portfolio.example.com'}).indexing,false);
assert.match(mod.homeMetadata(settings,publicConfig).title,/Abuja, Nigeria/);
assert.match(mod.homeMetadata(settings,publicConfig).description,/videographer/);
assert.equal(mod.categorySearchTitle('Conferences'),'Conference Photography & Video');
assert.equal(mod.homeMetadata(settings,privateConfig).alternates,undefined);
assert.equal(mod.homeMetadata(settings,publicConfig,true).robots.index,false);
assert.equal(mod.homeMetadata(settings,publicConfig).alternates.canonical,'https://portfolio.example.com/');
assert.equal(mod.homeMetadata(settings,publicConfig).openGraph.images[0].width,1638);
assert.equal(mod.searchRobots(privateConfig).rules.disallow,'/');
assert.equal(mod.searchRobots(publicConfig).rules.allow,'/');
assert.ok(mod.searchRobots(publicConfig).rules.disallow.includes('/admin'));
const injection='</script><img src=x onerror=alert(1)>\u2028';
assert.ok(!mod.structuredJson({name:injection}).includes('<'));
assert.equal(JSON.parse(mod.structuredJson({name:injection})).name,injection);
const graph=mod.identityGraph(settings,publicConfig);
assert.ok(!JSON.stringify(graph).includes('Abuja'));
assert.ok(!JSON.stringify(graph).includes('aggregateRating'));
assert.ok(!JSON.stringify(graph).includes('streetAddress'));

sqlite.prepare('INSERT INTO studio_settings (key,value) VALUES (?,?)').run('initialized','1');
sqlite.prepare('INSERT INTO studio_settings (key,value) VALUES (?,?)').run('profile',JSON.stringify(settings));
const film='https://youtu.be/aqz-KE-bpKQ',photo='https://res.cloudinary.com/example/image/upload/conference.jpg';
const project={id:'real-conference',title:'Client conference',category:'Conferences',description:'',location:'',year:'2026',cover:photo,images:[photo],videos:[film],position:12,published:true,demo:false,filmAccessibility:{[film]:{title:'Conference film',uploadDate:'2026-12-01',thumbnailUrl:'https://images.example.com/film.jpg'}}};
assert.ok(!mod.projectMetadata({...project,images:[]},settings,publicConfig).description.includes('photography'));
function insert(p){sqlite.prepare('INSERT INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,accessibility,published,position,demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(p.id,p.title,p.category,p.description,p.location,p.year,p.cover,JSON.stringify(p.images),JSON.stringify(p.videos),'{}',JSON.stringify({filmAccessibility:p.filmAccessibility||{}}),Number(p.published),p.position,Number(p.demo));}
for(let i=0;i<12;i++)insert({...project,id:`sample-${i}`,position:i,demo:true});
insert(project);insert({...project,id:'private-draft',position:99,published:false});
assert.deepEqual(await mod.sitemap(),[]);
Object.assign(env,{PUBLIC_SITE_URL:publicConfig.origin,SEO_INDEXING_ENABLED:'true'});
const projects=await mod.readSearchProjects();assert.equal(projects.length,1);assert.equal(projects[0].page,2);assert.equal(projects[0].categoryPage,2);
const sitemap=await mod.sitemap(),urls=sitemap.map(entry=>entry.url);
assert.ok(urls.includes('https://portfolio.example.com/work?page=2'));
assert.ok(urls.includes('https://portfolio.example.com/work?category=Conferences&page=2'));
assert.ok(urls.includes('https://portfolio.example.com/work/real-conference/films/1'));
assert.ok(!urls.some(url=>/sample|private-draft/.test(url)));
assert.ok(!urls.includes('https://portfolio.example.com/work'));
assert.deepEqual(sitemap.find(entry=>entry.url.endsWith('/work/real-conference')).images,[photo]);
assert.equal((await mod.workMetadataRoute({searchParams:Promise.resolve({page:'2',category:'Conferences',utm_source:'test',media:'films'})})).alternates.canonical,'https://portfolio.example.com/work?category=Conferences&page=2');
assert.equal((await mod.workMetadataRoute({searchParams:Promise.resolve({page:'999',category:'Conferences'})})).alternates.canonical,'https://portfolio.example.com/work?category=Conferences&page=2');
assert.equal((await mod.workMetadataRoute({searchParams:Promise.resolve({category:'No such category'})})).robots.index,false);
assert.equal((await mod.homeMetadataRoute({searchParams:Promise.resolve({preview:'linkedin'})})).robots.index,false);
assert.equal((await mod.projectMetadataRoute({params:Promise.resolve({id:'sample-0'})})).robots.index,false);
assert.equal((await mod.projectMetadataRoute({params:Promise.resolve({id:'private-draft'})})).robots.index,false);
assert.equal(mod.videoGraph({...project,demo:true},0,publicConfig),null);
assert.equal(mod.videoGraph({...project,filmAccessibility:{}},0,publicConfig),null);
assert.equal(mod.videoGraph(project,0,publicConfig).uploadDate,'2026-12-01');
assert.equal(mod.cleanFilmAccessibility(project.filmAccessibility[film]).thumbnailUrl,'https://images.example.com/film.jpg');
for(const invalid of [{uploadDate:'2026-02-30'},{uploadDate:'2026-13-01'},{uploadDate:'last week'},{thumbnailUrl:'javascript:alert(1)'},{thumbnailUrl:'https://user:password@images.example.com/film.jpg'}])assert.throws(()=>mod.cleanFilmAccessibility(invalid));
const rendered=mod.renderToStaticMarkup(await mod.FilmPage({params:Promise.resolve({id:project.id,number:'1'})}));
assert.match(rendered,/<iframe[^>]*src="https:\/\/www.youtube-nocookie.com\/embed\//);assert.match(rendered,/loading="eager"/);assert.match(rendered,/VideoObject/);assert.match(rendered,/<time[^>]*datetime="2026-12-01"/i);
assert.match(rendered,/href="\/behind-the-lens"/);assert.match(rendered,/href="\/contact"/);
assert.equal((await mod.workMetadataRoute({searchParams:Promise.resolve({preview:'photos'})})).robots.index,false);
assert.equal((await mod.projectPageMetadataRoute({params:Promise.resolve({id:'the-way-we-love'}),searchParams:Promise.resolve({preview:'photos'})})).robots.index,false);
const about=mod.renderToStaticMarkup(mod.createElement(mod.ProfilePage,{settings,kind:'about'}));
const twoContacts={...settings,emailSecondary:'personal@example.test',instagramSecondary:'https://www.instagram.com/personal_example/'};
for(const kind of ['about','contact']){
 const html=mod.renderToStaticMarkup(mod.createElement(mod.ProfilePage,{settings:twoContacts,kind}));
 assert.match(html,/href="mailto:personal@example.test"/);
 assert.ok(html.indexOf('href="mailto:personal@example.test"')<html.indexOf('href="mailto:studio@example.com"'),'Personal email comes before the business address.');
 assert.ok(html.indexOf('https://www.instagram.com/personal_example/')<html.indexOf('https://www.instagram.com/example/'),'Personal Instagram comes first in the shared footer.');
 const profileLinks=html.slice(html.indexOf('class="profile-social-links"'));
 assert.ok(profileLinks.indexOf('personal_example')<profileLinks.indexOf('instagram.com/example'),'Profile links use the same order.');
 if(kind==='contact')assert.match(html,/Director Tee Media \| Terseer Ugoh/);
}
assert.doesNotMatch(about,/mailto:undefined|mailto:null/);
assert.match(about,/<h1>About\.<\/h1>/);assert.ok(!about.includes('Abuja'));assert.match(about,/A photographer and cinematographer\./);
const detail=mod.renderToStaticMarkup(mod.createElement(mod.ProjectDetail,{project,settings,related:[]}));
assert.match(detail,/href="\/work\/real-conference\/films\/1"/);assert.match(detail,/alt="Client conference/);assert.match(detail,/hidden=""/);
assert.match(detail,/aria-label="Back to projects"/);
assert.doesNotMatch(detail,/aria-label="(?:Enter|Exit) fullscreen"|film-fullscreen|is-expanded/);
assert.doesNotMatch(detail,/<iframe\b/);
assert.match(detail,/deferred-film-cover/);
assert.match(rendered,/allow="[^"]*fullscreen[^"]*"/);
assert.doesNotMatch(detail,/event-film-play|cinema-backdrop|autoplay=1/);
assert.match(rendered,/aria-label="Back to project"/);
for(const [index,category] of ['Conferences','Summits','Documentaries','Weddings','Concerts','Portraits','Future category'].entries()){
 const future={...project,id:`future-layout-${index}`,title:`Client event ${index}`,category,location:'',year:''};
 const page=mod.renderToStaticMarkup(mod.createElement(mod.ProjectDetail,{project:future,settings,related:[]}));
 const heading=page.match(/<header class="project-heading">([\s\S]*?)<\/header>/)?.[1]||'';
 assert.match(heading,new RegExp(`Client event ${index}`));
 assert.equal((page.match(/<h1(?:\s|>)/g)||[]).length,1);
 assert.doesNotMatch(heading,/eyebrow|project-byline/);
 assert.doesNotMatch(page,/class="back-to-work"/);
 assert.match(page,new RegExp(`/work/${future.id}/films/1`));
 assert.match(page,/aria-label="Back to projects"/);
 assert.doesNotMatch(page,/aria-label="(?:Enter|Exit) fullscreen"|film-fullscreen|is-expanded/);
 assert.doesNotMatch(page,/event-film-play|cinema-backdrop/);
}
assert.doesNotMatch(rendered,/class="back-to-work"/);
// Source proportions must not change the landscape player frame or rewrite the film.
for(const supplied of JSON.parse(readFileSync('data/client-drive-videos.json','utf8'))){
 const url=`https://drive.google.com/file/d/${supplied.fileId}/preview`;
 const p={...project,id:supplied.id,title:supplied.title,category:supplied.category,cover:'',images:[],videos:[url],filmAccessibility:{}};
 insert(p);
 const surfaces=[
  mod.renderToStaticMarkup(mod.createElement(mod.ProjectDetail,{project:p,settings,related:[]})),
  mod.renderToStaticMarkup(await mod.FilmPage({params:Promise.resolve({id:p.id,number:'1'})})),
  mod.renderToStaticMarkup(mod.createElement(mod.VideoModal,{url,title:p.title,demo:false,onClose:()=>{}})),
 ];
 for(const [surface,html] of surfaces.entries()){
  const aspects=Array.from(html.matchAll(/--film-aspect:([^;\"]+)/g),match=>Number(match[1]));
  assert.ok(aspects.length>0,p.id);
  assert.ok(aspects.every(aspect=>Math.abs(aspect-16/9)<.000001),`${p.id} must use a landscape frame on every surface`);
  if(surface===0){assert.doesNotMatch(html,/<iframe\b/);assert.match(html,/deferred-film-cover/);}
  else assert.ok(html.includes(`src="${url}"`),`${p.id} must retain the original provider source`);
  assert.doesNotMatch(html,/event-film-play/);
  assert.doesNotMatch(html,/aria-label="(?:Enter|Exit) fullscreen"|film-fullscreen|is-expanded/);
  if(surface!==0)assert.match(html,/allow="[^"]*fullscreen[^"]*"/);
 }
}
console.log('PASS: all five supplied films use 16:9 project, watch and modal frames while preserving their original Drive sources.');
console.log('PASS: concise project headings and film navigation are shared by every current category and newly added categories.');
console.log('PASS: project players wait for visibility, dedicated watch pages retain searchable provider players, native fullscreen and one provider play step.');
await assert.rejects(()=>mod.FilmPage({params:Promise.resolve({id:project.id,number:'999'})}),/Not found/);
await assert.rejects(()=>mod.FilmPage({params:Promise.resolve({id:'private-draft',number:'1'})}),/Not found/);
const ctx={props:{}};
for(const [url,config,expected] of [
 ['https://portfolio.example.com/',{},'noindex, follow'],
 ['https://portfolio.example.com/',env,null],
 ['https://review.example.com/',env,'noindex, follow'],
 ['https://portfolio.example.com/?preview=sample',env,'noindex, follow'],
 ['https://portfolio.example.com/admin',env,'noindex, nofollow'],
 ['https://portfolio.example.com/api/studio',env,'noindex, nofollow'],
 ['https://portfolio.example.com/api/video-cover',env,'noindex, follow'],
 ['https://portfolio.example.com/api/photo-gallery?id=project',env,'noindex, nofollow'],
 ['https://portfolio.example.com/missing',env,'noindex, follow'],
])assert.equal((await mod.worker.fetch(new Request(url),config,ctx)).headers.get('X-Robots-Tag'),expected);
console.log('PASS: explicit launch gating, unique metadata, canonical pagination, safe JSON-LD, truthful video markup, real-work image sitemap, draft/sample exclusion, server-rendered watch players, crawlable profile links, and private/admin/preview/error headers.');
