import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
const sqlite = new DatabaseSync(':memory:');
for(const migration of JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries)sqlite.exec(readFileSync(`drizzle/${migration.tag}.sql`,'utf8'));
const database={
 prepare(sql){let values=[];return {bind(...args){values=args;return this},async first(){return sqlite.prepare(sql).get(...values)||null},async all(){return {results:sqlite.prepare(sql).all(...values)}},async run(){return sqlite.prepare(sql).run(...values)}}},
 async batch(statements){sqlite.exec('SAVEPOINT d1_batch');try{const result=[];for(const s of statements)result.push(await s.run());sqlite.exec('RELEASE d1_batch');return result}catch(e){sqlite.exec('ROLLBACK TO d1_batch');sqlite.exec('RELEASE d1_batch');throw e}}
};
globalThis.__portfolioTest={env:{DB:database,STUDIO_PRIVATE_BOOTSTRAP:'true'},user:null};
const result=await build({stdin:{contents:"export {default as adminPage} from './app/admin/page.tsx'; export {default as homePage} from './app/page.tsx'; export {default as projectPage} from './app/work/[id]/page.tsx'; export {projectCardHref} from './lib/photo-story.ts'; export {default as workPage} from './app/work/page.tsx'; export * as photoGalleryRoute from './app/api/photo-gallery/route.ts'; export * as coverRoute from './app/api/video-cover/route.ts'; export {fetchVideoThumbnail,resolveVideoThumbnail,safeVideoThumbnail,openGraphThumbnail,videoCoverKey} from './lib/video-covers.ts'; export * as routes from './app/api/studio/route.ts'; export * as uploads from './app/api/studio/upload-signature/route.ts'; export {readPortfolio} from './lib/portfolio-store.ts'; export {embedUrl,videoDetails,instagramEmbedUrl} from './lib/portfolio-data.ts'; export {readPublicCatalog,readPublicWorkIndex,readPublicProject,readHomepage,shuffleProjects} from './lib/public-portfolio.ts';",resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false,format:'esm',platform:'node',plugins:[{name:'test-context',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'test'}));b.onResolve({filter:/chatgpt-auth$/},()=>({path:'auth',namespace:'test'}));b.onResolve({filter:/^next\/headers$/},()=>({path:'headers',namespace:'test'}));b.onResolve({filter:/^next\/navigation$/},()=>({path:'navigation',namespace:'test'}));b.onResolve({filter:/^\.\/studio$/},({importer})=>importer.endsWith('/app/admin/page.tsx')?({path:'studio',namespace:'test'}):undefined);b.onLoad({filter:/.*/,namespace:'test'},({path})=>({contents:path==='env'?'export const env=globalThis.__portfolioTest.env;':path==='headers'?'export async function headers(){return new Headers({host:"portfolio.example"});}':path==='navigation'?'export function notFound(){throw new Error("Not found");} export function redirect(path){const error=new Error("Redirect");error.redirectTo=path;throw error;}':path==='studio'?'export default function StudioMock(){return null;}':'export async function getChatGPTUser(){return globalThis.__portfolioTest.user;} export async function requireChatGPTUser(returnTo){const user=globalThis.__portfolioTest.user;if(!user){const error=new Error("Sign in");error.redirectTo="/signin-with-chatgpt?return_to="+encodeURIComponent(returnTo);throw error;}return user;}'}));}}]});
const mod=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const owner={userId:'test-owner',email:'owner@example.test',displayName:'Test owner'};
async function request(method='GET',body=null,id='',origin='https://portfolio.example'){
 const req=new Request('https://portfolio.example/api/studio'+id,{method,headers:{'Content-Type':'application/json',Origin:origin},body:body?JSON.stringify(body):undefined});
 const response=await mod.routes[method](req);return {status:response.status,data:await response.json()};
}
assert.equal((await request()).status,401);
assert.equal((await mod.adminPage()).type.name,'AdminLogin');
globalThis.__portfolioTest.user=owner;
assert.equal((await mod.adminPage()).type.name,'StudioMock');
let r=await request();assert.equal(r.status,200);assert.equal(r.data.projects.length,9);
const initialStarterProjects=r.data.projects;
assert.equal((await mod.readHomepage()).projects.length,4);
assert.equal((await mod.readHomepage()).showreel.previewClip,'/videos/showreel-preview.mp4');
assert.equal((await mod.readPublicCatalog({category:'Films'})).total,1);
assert.equal(await mod.readPublicProject('missing-project'),null);
const p={...r.data.projects[0],id:'qa-project',title:'Persistence check',published:false,demo:false,position:99};
assert.equal((await request('POST',{project:p})).status,200);
assert.equal((await mod.readPortfolio(false)).projects.some(x=>x.id===p.id),false);
r=await request();assert.ok(r.data.projects.some(x=>x.id===p.id));
assert.equal((await request('POST',{project:{...p,published:true}})).status,200);
assert.ok((await mod.readPortfolio(false)).projects.some(x=>x.id===p.id));
globalThis.__portfolioTest.user={...owner,userId:'another-user'};
assert.equal((await request()).status,403);
assert.equal((await mod.adminPage()).type.name,'AdminLogin');
assert.equal((await request('POST',{project:p})).status,403);
assert.equal((await request('PATCH',{settings:{name:'Unauthorised change'}})).status,403);
assert.equal((await request('DELETE',null,'?id=qa-project')).status,403);
assert.equal((await mod.uploads.POST(new Request('https://portfolio.example/api/studio/upload-signature',{method:'POST'}))).status,403);
globalThis.__portfolioTest.user=owner;
assert.equal((await request('POST',{project:p},'','https://outside.example')).status,403);
assert.equal((await request('POST',{project:{...p,videos:['https://evil.example/video']}})).status,400);
assert.equal((await request('POST',{project:{...p,cover:'javascript:alert(1)'}})).status,400);
assert.equal((await mod.uploads.POST(new Request('https://portfolio.example/api/studio/upload-signature',{method:'POST'}))).status,503);
r=await request();const order=r.data.projects.map(x=>x.id).reverse();
assert.equal((await request('PATCH',{order})).status,200);
assert.equal((await request()).data.projects[0].id,order[0]);
assert.equal((await request('PATCH',{settings:{name:'New studio',email:'hello@example.test',bio:'A new voice'}})).status,200);
assert.equal((await mod.readPortfolio(false)).settings.name,'New studio');
assert.equal((await request('PATCH',{settings:{email:'bad-address'}})).status,400);
assert.equal((await request('PATCH',{settings:{emailSecondary:'personal@example.test'}})).status,200);
assert.equal((await request()).data.settings.emailSecondary,'personal@example.test');
assert.equal((await request('PATCH',{settings:{bio:'Keep both addresses'}})).status,200);
assert.equal((await request()).data.settings.emailSecondary,'personal@example.test');
assert.equal((await request('PATCH',{settings:{emailSecondary:'bad-address'}})).status,400);
assert.equal((await request()).data.settings.emailSecondary,'personal@example.test');
assert.equal((await request('PATCH',{settings:{emailSecondary:''}})).status,200);
// Profile updates persist business contacts without changing project media.
const profileMediaBefore=(await request()).data.projects;
const businessProfile={businessName:'Example Studio',domain:'photographer-example.com',phone:'+234 806 123 4567',instagramSecondary:'https://www.instagram.com/example_person/',linkedin:'https://www.linkedin.com/in/example-person/'};
assert.equal((await request('PATCH',{settings:businessProfile})).status,200);
const savedBusinessProfile=(await request()).data;
assert.equal(savedBusinessProfile.settings.businessName,businessProfile.businessName);
assert.equal(savedBusinessProfile.settings.domain,businessProfile.domain);
assert.equal(savedBusinessProfile.settings.phone,'+2348061234567');
assert.equal(savedBusinessProfile.settings.instagramSecondary,businessProfile.instagramSecondary);
assert.equal(savedBusinessProfile.settings.linkedin,businessProfile.linkedin);
assert.deepEqual(savedBusinessProfile.projects,profileMediaBefore);
for(const settings of [{phone:'javascript:alert(1)'},{phone:'08061234567'},{domain:'https://example.com/path'},{instagramSecondary:'https://instagram.com.evil.test/person/'},{linkedin:'javascript:alert(1)'},{linkedin:'https://linkedin.com.evil.test/in/person/'}])assert.equal((await request('PATCH',{settings})).status,400);
assert.equal((await request('DELETE',null,'?id=qa-project')).status,200);
assert.equal((await request()).data.projects.length,9);
assert.equal(mod.embedUrl('https://youtu.be/aqz-KE-bpKQ'),'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0');
assert.equal(mod.embedUrl('https://vimeo.com/123456789/abc123'),'https://player.vimeo.com/video/123456789?h=abc123');
assert.equal(mod.embedUrl('https://youtube.com.evil.example/watch?v=aqz-KE-bpKQ'),null);
// Social sources are allowlisted; copied embed HTML is reduced to a validated URL.
const linkedin='<iframe src="https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:1234567890123456789?collapsed=1" width="504"></iframe><script>alert(1)</script>';
assert.equal(mod.videoDetails(linkedin).provider,'linkedin');
assert.equal(mod.videoDetails(linkedin).url,'https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:1234567890123456789?collapsed=1');
assert.equal(mod.videoDetails('https://www.instagram.com/reel/AbC123_xY/?igsh=tracking').url,'https://www.instagram.com/reel/AbC123_xY/');
assert.equal(mod.videoDetails('https://www.instagram.com/reel/AbC123_xY/').src,null);
for(const bad of ['https://linkedin.com.evil.test/embed/feed/update/urn:li:ugcPost:1234567890123456789','https://www.linkedin.com/in/person','https://instagram.com.evil.test/p/AbC123/','https://www.instagram.com/stories/private/','https://user:password@www.instagram.com/p/AbC123/','<iframe src="javascript:alert(1)"></iframe>'])assert.equal(mod.videoDetails(bad),null);
assert.equal((await request('POST',{project:{...p,id:'social-check',videos:[linkedin,'https://www.instagram.com/reel/AbC123_xY/']}})).status,200);
const social=(await request()).data.projects.find(p=>p.id==='social-check');
assert.ok(social.videos.every(v=>!v.includes('<')));
assert.equal((await request('DELETE',null,'?id=social-check')).status,200);
// A substantial collection is paged on the server, without serializing all album media.
for(let i=0;i<30;i++){
 const album={...p,id:`catalog-${i}`,title:`Collection ${i}`,published:true,position:100+i,category:i%2?'Summits':'Weddings',images:Array.from({length:80},(_,j)=>`https://images.example.test/${i}/${j}.jpg`)};
 assert.equal((await request('POST',{project:album})).status,200);
}
const first=await mod.readPublicCatalog({page:1}),second=await mod.readPublicCatalog({page:2});
assert.equal(first.total,39);assert.equal(first.projects.length,8);assert.equal(first.totalPages,5);
assert.ok(first.projects.every(p=>!('images' in p)&&!('videos' in p)&&!('description' in p)));
assert.ok(!first.projects.some(p=>second.projects.some(q=>q.id===p.id)));
const summit=await mod.readPublicCatalog({category:'Summits'});
assert.equal(summit.total,16);assert.ok(summit.projects.every(p=>p.category==='Summits'));
assert.equal((await mod.readPublicCatalog({category:'Summits',page:999})).page,2);
assert.equal((await mod.readPublicCatalog({page:NaN})).page,1);
const detail=await mod.readPublicProject('catalog-1');
assert.equal(detail.project.images.length,80);assert.equal(detail.related.length,4);
assert.ok(detail.related.every(p=>p.id!=='catalog-1'&&p.category==='Summits'&&!('images' in p)));
assert.equal((await mod.readHomepage()).projects.length,4);
assert.equal((await request('POST',{project:{...p,id:'private-album',published:false}})).status,200);
assert.equal(await mod.readPublicProject('private-album'),null);
assert.equal(await mod.readPublicProject("' OR 1=1 --"),null);
assert.equal((await request('PATCH',{settings:{showreelEnabled:false}})).status,200);
assert.equal((await mod.readHomepage()).showreel,null);
assert.equal((await mod.readPublicCatalog()).total,39);
assert.equal((await mod.readPortfolio(false)).settings.name,'New studio');
assert.equal((await request('PATCH',{settings:{showreelEnabled:true,showreelUrl:'https://vimeo.com/123456789',showreelCover:'https://images.example.test/reel.jpg'}})).status,200);
assert.equal((await mod.readHomepage()).showreel.url,'https://vimeo.com/123456789');
assert.equal((await request('PATCH',{settings:{showreelUrl:'https://evil.example/video'}})).status,400);
assert.equal((await request('PATCH',{settings:{showreelCover:'javascript:alert(1)'}})).status,400);
// Named events stay distinct inside one category; each retains its own media.
for(const [id,images,videos,published] of [
 ['conference-photo',['https://images.example.test/photo.jpg'],[],true],
 ['conference-film',[],['https://vimeo.com/987654321'],true],
 ['conference-mixed',Array.from({length:50},(_,j)=>`https://images.example.test/mixed/${j}.jpg`),['https://vimeo.com/987654322'],true],
 ['conference-draft',['https://images.example.test/draft.jpg'],['https://vimeo.com/987654323'],false]
])assert.equal((await request('POST',{project:{...p,id,title:id,category:'Conferences',images,videos,published,position:1000}})).status,200);
const allConference=await mod.readPublicCatalog({category:'Conferences'});
assert.equal(allConference.total,4); // includes the existing corporate sample
assert.equal(allConference.media,'');
assert.equal((await mod.readPublicCatalog({category:'Conferences',media:'films'})).total,2);
assert.equal((await mod.readPublicCatalog({category:'Conferences',media:'photos'})).total,3);
assert.ok((await mod.readPublicCatalog({category:'Conferences',media:'films'})).projects.every(p=>p.category==='Conferences'&&p.filmCount>0));
assert.equal((await mod.readPublicCatalog({category:'Conferences',media:'unknown'})).total,4);
const categoryPage=await mod.workPage({searchParams:Promise.resolve({category:'Conferences',media:'films'})});
assert.equal(categoryPage.props.total,4);assert.equal(categoryPage.props.media,'');
assert.equal(categoryPage.props.category,'Conferences');
const oldFilmPage=await mod.workPage({searchParams:Promise.resolve({category:'Films',media:'films'})});
assert.equal(oldFilmPage.props.category,'');assert.equal(oldFilmPage.props.media,'');
const mixed=await mod.readPublicProject('conference-mixed');
assert.equal(mixed.project.images.length,50);assert.equal(mixed.project.videos.length,1);
assert.equal(await mod.readPublicProject('conference-draft'),null);
const home=await mod.readHomepage();
assert.equal(home.projects.length,4);assert.ok(!('films' in home));
assert.ok(home.projects.every(p=>!('images' in p)&&!('videos' in p)));
assert.deepEqual((await mod.readPublicCatalog()).categories.slice(0,4),['Pictures','Conferences','Seminars','Documentaries']);
assert.equal((await mod.readPublicCatalog()).categories.at(-1),'Weddings');
const reviewIndex=await mod.readPublicWorkIndex();
const pictureIds=reviewIndex.allProjects.filter(p=>p.photoCount>0).map(p=>p.id);
assert.deepEqual((await mod.readPublicWorkIndex({category:'Pictures'})).allProjects,reviewIndex.allProjects);
assert.equal((await mod.readPublicCatalog({category:'Pictures'})).total,pictureIds.length);
assert.ok((await mod.readPublicCatalog({category:'Pictures',pageSize:24})).projects.every(p=>p.photoCount>0));
const seminarCount=reviewIndex.allProjects.filter(p=>['Summits','Seminars'].includes(p.category)).length;
assert.equal((await mod.readPublicCatalog({category:'Seminars'})).total,seminarCount);
assert.equal((await mod.readPublicWorkIndex({category:'Seminars'})).total,seminarCount);
// Short preview metadata survives saving and remains tied to the correct event/film.
const previewFilm='https://vimeo.com/987654322';
const previewProject={...mixed.project,filmPreviews:{[previewFilm]:'https://media.example.test/preview.mp4?version=2'}};
assert.equal((await request('POST',{project:previewProject})).status,200);
assert.equal((await mod.readPublicProject('conference-mixed')).project.filmPreviews[previewFilm],'https://media.example.test/preview.mp4?version=2');
const previewCard=(await mod.readPublicCatalog({category:'Conferences'})).projects.find(p=>p.id==='conference-mixed');
assert.equal(previewCard.previewClip,'https://media.example.test/preview.mp4?version=2');
assert.equal(previewCard.filmUrl,previewFilm);
assert.ok(!('filmPreviews' in previewCard));
assert.equal((await mod.readPublicProject('conference-photo')).project.videos.length,0);
assert.equal((await mod.readPublicProject('conference-film')).project.images.length,0);
for(const filmPreviews of [null,[],{[previewFilm]:'http://media.example.test/clip.mp4'},{[previewFilm]:'javascript:alert(1)'},{[previewFilm]:'https://media.example.test/file.html'},{'https://vimeo.com/11111111':'https://media.example.test/clip.mp4'},{[previewFilm]:7}]){
 assert.equal((await request('POST',{project:{...previewProject,filmPreviews}})).status,400);
}
assert.equal((await request('POST',{project:{...previewProject,filmPreviews:{[previewFilm]:'https://media.example.test/clip.webm'}}})).status,200);
assert.ok((await mod.readHomepage()).projects.some(p=>p.filmCount>0));
// Existing rows receive the empty default without rewriting their media.
assert.deepEqual((await mod.readPublicProject('conference-photo')).project.filmPreviews,{});
// The showreel uses its published project's preview or the owner's explicit clip.
assert.equal((await request('PATCH',{settings:{showreelUrl:previewFilm,showreelPreview:''}})).status,200);
assert.equal((await mod.readHomepage()).showreel.previewClip,'https://media.example.test/clip.webm');
assert.equal((await request('PATCH',{settings:{showreelPreview:'https://media.example.test/reel-preview.mp4'}})).status,200);
assert.equal((await mod.readHomepage()).showreel.previewClip,'https://media.example.test/reel-preview.mp4');
assert.equal((await request()).data.settings.showreelPreview,'https://media.example.test/reel-preview.mp4');
assert.equal((await request('PATCH',{settings:{showreelPreview:'/videos/nsitf-preview.mp4'}})).status,200);
assert.equal((await request()).data.settings.showreelPreview,'/videos/nsitf-preview.mp4');
for(const showreelPreview of ['javascript:alert(1)','http://media.example.test/reel.mp4','https://media.example.test/page.html'])assert.equal((await request('PATCH',{settings:{showreelPreview}})).status,400);
assert.equal((await request('PATCH',{settings:{showreelUrl:'https://vimeo.com/123456789',showreelPreview:''}})).status,200);
assert.equal((await mod.readHomepage()).showreel.previewClip,undefined);
// A stock autoplay preview is limited to placeholder portfolios. Real published
// work must never silently inherit unrelated footage, and saved clips always win.
sqlite.exec('SAVEPOINT showreel_autoplay_demo');
sqlite.exec('UPDATE projects SET demo=1');
const connectedShowreel='https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7444369047179124736?compact=1';
assert.equal((await request('PATCH',{settings:{showreelUrl:connectedShowreel,showreelPreview:''}})).status,200);
const demoReel=await mod.readHomepage();
assert.equal(demoReel.showreel.previewClip,'/videos/showreel-preview.mp4');
assert.equal(demoReel.showreel.url,connectedShowreel);
assert.equal(demoReel.showreel.demo,false);
assert.equal((await request('PATCH',{settings:{showreelPreview:'https://media.example.test/own-reel.mp4'}})).status,200);
assert.equal((await mod.readHomepage()).showreel.previewClip,'https://media.example.test/own-reel.mp4');
assert.equal((await request('PATCH',{settings:{showreelPreview:''}})).status,200);
sqlite.exec('UPDATE projects SET demo=0 WHERE id=(SELECT id FROM projects WHERE published=1 LIMIT 1)');
assert.equal((await mod.readHomepage()).showreel.previewClip,undefined);
sqlite.exec('ROLLBACK TO showreel_autoplay_demo');
sqlite.exec('RELEASE showreel_autoplay_demo');
// Reload selection preserves video representation, draft privacy and catalogue order.
const sourceOrder=(await mod.readPublicCatalog()).projects.map(p=>p.id);
const stableHero=(await mod.readHomepage()).hero;
for(let reload=0;reload<8;reload++){
 const page=await mod.readHomepage();
 assert.equal(page.projects.length,4);
 assert.equal(new Set(page.projects.map(p=>p.id)).size,4);
 assert.equal(page.projects.filter(p=>p.filmCount>0).length,2);
 assert.ok(page.projects.every(p=>p.id!=='conference-draft'&&p.id!=='private-album'&&!('images' in p)&&!('videos' in p)));
 assert.deepEqual(page.hero,stableHero);
 assert.equal(page.showreel.url,'https://vimeo.com/123456789');
}
assert.deepEqual((await mod.readPublicCatalog()).projects.map(p=>p.id),sourceOrder);
const unmodified=[1,2,3,4];
assert.deepEqual(mod.shuffleProjects(unmodified,()=>0),[2,3,4,1]);
assert.deepEqual(mod.shuffleProjects(unmodified,()=>0.999),[1,2,3,4]);
assert.deepEqual(unmodified,[1,2,3,4]);
// Small or film-only catalogues fill available slots without duplicate events.
sqlite.exec('SAVEPOINT homepage_inventory');
sqlite.exec('DELETE FROM projects');
assert.equal((await mod.readHomepage()).projects.length,0);
assert.equal((await mod.readHomepage()).hero,null);
for(let i=0;i<2;i++)assert.equal((await request('POST',{project:{...p,id:`home-photo-${i}`,published:true,position:i}})).status,200);
assert.equal((await mod.readHomepage()).projects.length,2);
assert.equal((await mod.readHomepage()).projects.filter(p=>p.filmCount>0).length,0);
assert.equal((await request('POST',{project:{...p,id:'home-film-0',videos:['https://vimeo.com/12345678'],images:[],published:true,position:2}})).status,200);
assert.equal((await mod.readHomepage()).projects.length,3);
assert.equal((await mod.readHomepage()).projects.filter(p=>p.filmCount>0).length,1);
for(let i=1;i<4;i++)assert.equal((await request('POST',{project:{...p,id:`home-film-${i}`,videos:[`https://vimeo.com/1234567${i}`],images:[],published:true,position:i+2}})).status,200);
assert.equal((await mod.readHomepage()).projects.filter(p=>p.filmCount>0).length,2);
sqlite.exec('DELETE FROM projects WHERE json_array_length(videos)=0');
const onlyFilms=await mod.readHomepage();
assert.equal(onlyFilms.projects.length,4);
assert.equal(new Set(onlyFilms.projects.map(p=>p.id)).size,4);
assert.ok(onlyFilms.projects.every(p=>p.filmCount>0));
sqlite.exec('ROLLBACK TO homepage_inventory');
sqlite.exec('RELEASE homepage_inventory');
// Playback previews exercise the real homepage component without saving settings.
async function playbackPreview(source){const page=await mod.homePage({searchParams:Promise.resolve({preview:source})});return page.type(page.props);}
const savedPreviewSettings=(await request()).data.settings;
const instagramPreview=await playbackPreview('instagram');
assert.equal(instagramPreview.props.playbackPreview,'instagram');
assert.equal(instagramPreview.props.showreel.url,'https://www.instagram.com/reel/Dfbu-5yIjzx/');
assert.equal(instagramPreview.props.showreel.previewClip,undefined);
const linkedinPreview=await playbackPreview('linkedin');
assert.equal(linkedinPreview.props.showreel.url,'https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7444369047179124736?compact=1');
const hoverPreview=await playbackPreview('sample');
assert.equal(hoverPreview.props.showreel.previewClip,'/videos/showreel-preview.mp4');
assert.equal(hoverPreview.props.showreel.demo,true);
assert.deepEqual((await request()).data.settings,savedPreviewSettings);
assert.equal((await mod.homePage()).props.playbackPreview,undefined);
for(const preview of ['https://evil.example/test','__proto__',['instagram','linkedin']])assert.equal((await mod.homePage({searchParams:Promise.resolve({preview})})).props.playbackPreview,undefined);
globalThis.__portfolioTest.user=null;
await assert.rejects(()=>playbackPreview('instagram'),e=>e.redirectTo==='/signin-with-chatgpt?return_to=%2F%3Fpreview%3Dinstagram');
globalThis.__portfolioTest.user={...owner,userId:'not-the-owner'};
await assert.rejects(()=>playbackPreview('linkedin'),e=>e.redirectTo==='/');
globalThis.__portfolioTest.user=owner;
// Publishing a film requires no photograph or poster; photos can publish alone too.
const videoOnly={...p,id:'video-without-photo',cover:'',images:[],videos:['https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7444369047179124736?compact=1'],published:true};
assert.equal((await request('POST',{project:videoOnly})).status,200);
const videoOnlySaved=(await mod.readPublicProject(videoOnly.id)).project;
assert.equal(videoOnlySaved.cover,'');assert.equal(videoOnlySaved.images.length,0);assert.equal(videoOnlySaved.videos.length,1);
assert.equal((await request('POST',{project:{...p,id:'photo-without-film',cover:'',images:['https://images.example.test/only.jpg'],videos:[],published:true}})).status,200);
const photoOnlySaved=(await mod.readPublicProject('photo-without-film')).project;
assert.equal(photoOnlySaved.cover,'https://images.example.test/only.jpg');assert.equal(photoOnlySaved.videos.length,0);
assert.equal((await request('POST',{project:{...p,id:'empty-published',cover:'',images:[],videos:[],published:true}})).status,400);
assert.equal((await request('POST',{project:{...p,id:'empty-draft',cover:'',images:[],videos:[],published:false}})).status,200);
assert.equal((await request('POST',{project:{...videoOnly,id:'invalid-cover',cover:'javascript:alert(1)'}})).status,400);
assert.equal(mod.instagramEmbedUrl('https://www.instagram.com/reel/Dfbu-5yIjzx/?utm_source=test'),'https://www.instagram.com/reel/Dfbu-5yIjzx/embed/?cr=1&v=14');
assert.equal(mod.instagramEmbedUrl('https://instagram.com.evil.example/reel/Dfbu-5yIjzx/'),null);
assert.equal(mod.instagramEmbedUrl('https://www.youtube.com/watch?v=aqz-KE-bpKQ'),null);

// Automatic covers use provider metadata, remain independent of photo albums, and are cached.
const actualFetch=globalThis.fetch;
const metadataRequests=[];
globalThis.fetch=async(url,options)=>{
 metadataRequests.push({url:String(url),options});
 const u=new URL(url);
 if(u.hostname==='vimeo.com')return Response.json({thumbnail_url:'https://i.vimeocdn.com/video/vimeo-cover.jpg'});
 if(u.hostname==='www.linkedin.com')return new Response('<meta content="https://dms.licdn.com/video/linkedin-cover.jpg?x=1&amp;y=2" property="og:image">');
 if(u.hostname==='www.instagram.com')return new Response("<meta property='og:image' content='https://scontent.cdninstagram.com/video/instagram-cover.jpg'>");
 throw new Error('Unexpected metadata host');
};
const instagram='https://www.instagram.com/reel/Dfbu-5yIjzx/';
const linkedinSource=videoOnly.videos[0];
assert.equal(mod.openGraphThumbnail('<meta content="https://dms.licdn.com/a.jpg?a=1&amp;b=&#50;" property="og:image">','linkedin'),'https://dms.licdn.com/a.jpg?a=1&b=2');
assert.equal(mod.openGraphThumbnail('<meta name="twitter:image" content="https://s.cdninstagram.com/a.jpg">','instagram'),'https://s.cdninstagram.com/a.jpg');
for(const unsafe of ['http://dms.licdn.com/a.jpg','https://dms.licdn.com.evil.test/a.jpg','https://user:password@dms.licdn.com/a.jpg','https://127.0.0.1/a.jpg','https://dms.licdn.com:8080/a.jpg','javascript:alert(1)'])assert.equal(mod.safeVideoThumbnail(unsafe,'linkedin'),null);
assert.equal(await mod.fetchVideoThumbnail('https://evil.test/video'),null);
assert.equal(await mod.fetchVideoThumbnail('https://youtu.be/aqz-KE-bpKQ'),'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg');
assert.equal(await mod.fetchVideoThumbnail('https://vimeo.com/123456789/abc123'),'https://i.vimeocdn.com/video/vimeo-cover.jpg');
assert.ok(metadataRequests.at(-1).url.includes(encodeURIComponent('https://vimeo.com/123456789/abc123')));
assert.equal(metadataRequests.at(-1).options.redirect,'manual');
const before=metadataRequests.length;
assert.deepEqual(await Promise.all([mod.resolveVideoThumbnail(instagram),mod.resolveVideoThumbnail(instagram)]),['https://scontent.cdninstagram.com/video/instagram-cover.jpg','https://scontent.cdninstagram.com/video/instagram-cover.jpg']);
assert.equal(metadataRequests.length,before+1);
assert.equal(await mod.resolveVideoThumbnail(instagram),'https://scontent.cdninstagram.com/video/instagram-cover.jpg');assert.equal(metadataRequests.length,before+1);
sqlite.prepare('UPDATE video_covers SET expires_at=0 WHERE video_url=?').run(mod.videoCoverKey(instagram));
await mod.resolveVideoThumbnail(instagram);assert.equal(metadataRequests.length,before+2);
assert.equal(await mod.resolveVideoThumbnail(linkedinSource),'https://dms.licdn.com/video/linkedin-cover.jpg?x=1&y=2');
const unknownSource='https://www.instagram.com/reel/BlockedSource/';
let failures=0;globalThis.fetch=async()=>{failures++;return new Response('Blocked',{status:403});};
assert.equal(await mod.resolveVideoThumbnail(unknownSource),null);assert.equal(await mod.resolveVideoThumbnail(unknownSource),null);assert.equal(failures,1);
assert.equal(await mod.fetchVideoThumbnail('https://vimeo.com/123456',async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1/private'}})),null);
assert.equal(await mod.fetchVideoThumbnail('https://vimeo.com/123456',async()=>new Response('x'.repeat(1_000_001))),null);
assert.equal(await mod.fetchVideoThumbnail('https://vimeo.com/123456',async()=>Response.json({thumbnail_url:'https://evil.test/a.jpg'})),null);
globalThis.fetch=actualFetch;
async function coverRequest(url){return mod.coverRoute.GET(new Request('https://portfolio.example/api/video-cover?video='+encodeURIComponent(url)));}
assert.equal((await coverRequest('https://evil.test/video')).status,400);
globalThis.__portfolioTest.user=null;
assert.equal((await coverRequest(instagram)).status,401); // unsaved links are owner-only
const coverResponse=await coverRequest(linkedinSource); // existing published video-only project
assert.equal(coverResponse.status,302);assert.equal(coverResponse.headers.get('location'),'https://dms.licdn.com/video/linkedin-cover.jpg?x=1&y=2');
assert.equal(coverResponse.headers.get('referrer-policy'),'no-referrer');
globalThis.__portfolioTest.user={...owner,userId:'another-user'};
assert.equal((await coverRequest(instagram)).status,403);
globalThis.__portfolioTest.user=owner;
assert.equal((await coverRequest(instagram)).status,302);
const untouched=(await request()).data.projects.find(p=>p.id===videoOnly.id);
assert.equal(untouched.cover,'');assert.deepEqual(untouched.images,[]); // thumbnail is not stored as a photograph
assert.equal((await coverRequest(unknownSource)).status,404); // missing covers never prevent publishing
// Accessibility metadata persists, is bounded, and follows publication privacy.
const accessiblePhoto='https://images.example.test/accessible.jpg';
const accessibleFilm='https://vimeo.com/834567890';
const accessibilityProject={...p,id:'accessibility-check',published:true,images:[accessiblePhoto],videos:[accessibleFilm],imageDescriptions:{[accessiblePhoto]:'A speaker addresses delegates at a conference.','https://images.example.test/removed.jpg':'Obsolete description'},filmAccessibility:{[accessibleFilm]:{title:'Conference highlights',transcript:'Speaker: Welcome to the conference. [Applause]',audioDescriptionUrl:'https://youtu.be/aqz-KE-bpKQ',captionsReviewed:true}}};
assert.equal((await request('POST',{project:accessibilityProject})).status,200);
const accessibleSaved=(await mod.readPublicProject('accessibility-check')).project;
assert.deepEqual(accessibleSaved.imageDescriptions,{[accessiblePhoto]:'A speaker addresses delegates at a conference.'});
assert.equal(accessibleSaved.filmAccessibility[accessibleFilm].transcript,accessibilityProject.filmAccessibility[accessibleFilm].transcript);
assert.equal(accessibleSaved.filmAccessibility[accessibleFilm].captionsReviewed,true);
assert.ok(!('filmAccessibility' in (await mod.readPublicCatalog()).projects[0]));
for(const patch of [{imageDescriptions:{[accessiblePhoto]:'x'.repeat(1001)}},{imageDescriptions:[]},{filmAccessibility:{[accessibleFilm]:{audioDescriptionUrl:'javascript:alert(1)'}}},{filmAccessibility:{[accessibleFilm]:{transcript:'x'.repeat(20001)}}},{filmAccessibility:{[accessibleFilm]:{captionsReviewed:'yes'}}}])assert.equal((await request('POST',{project:{...accessibilityProject,...patch}})).status,400);
assert.equal((await request('POST',{project:{...accessibilityProject,published:false}})).status,200);
assert.equal(await mod.readPublicProject('accessibility-check'),null);
const showreelAccessibility={transcript:'Opening scene. Speaker: Welcome.',captionsReviewed:true,audioDescriptionUrl:accessibleFilm};
assert.equal((await request('PATCH',{settings:{showreelAccessibility}})).status,200);
assert.deepEqual((await request()).data.settings.showreelAccessibility,showreelAccessibility);
assert.deepEqual((await mod.readHomepage()).showreel?.accessibility,showreelAccessibility);
assert.equal((await request('PATCH',{settings:{showreelAccessibility:{audioDescriptionUrl:'https://evil.test/video'}}})).status,400);
assert.equal((await request('DELETE',null,'?id=accessibility-check')).status,200);
console.log('PASS: photo descriptions, transcripts, safe audio-described video links, captions settings, draft privacy, metadata bounds, and showreel accessibility persistence.');
console.log('PASS: persistence, drafts, publication, project order, profile settings, deletion, ownership, origin restrictions, media validation disconnected uploads, bounded public pagination, 2,400 additional photos, project pages, related work, draft privacy combined category/media filters, optional showreel settings, event isolation, preview persistence/validation, a mixed homepage, owner-only admin page rendering, shuffled homepage selection, reserved video spots, stable hero/showreel, small-catalogue fallbacks, persisted/validated showreel hover clips, exact-source homepage playback previews, preview settings isolation, owner-only preview access, video-only publishing without covers, photo-only publishing, empty draft support, validated Instagram fallback URLs, automatic video cover parsing, provider allowlists, metadata bounds, private draft covers, cached/expiring thumbnails, and independent video-only galleries.');

// Drive URLs and pasted iframes are canonicalised without accepting arbitrary hosts.
const driveId='1FNKju9x8pzJCRCBwt7IWngJhCmtIp1gM';
const drive=`https://drive.google.com/file/d/${driveId}/preview`;
const driveInput=`<iframe src="${drive}" width="640" height="480"></iframe>`;
assert.deepEqual(mod.videoDetails(driveInput),{provider:'drive',url:drive,src:drive});
assert.equal(mod.videoDetails(`https://drive.google.com/file/d/${driveId}/view?usp=sharing`).url,drive);
assert.equal(mod.embedUrl(`https://drive.google.com/open?id=${driveId}`),drive);
assert.equal(mod.videoDetails(`${drive}?resourcekey=0-test_key&tracking=discard`).src,`${drive}?resourcekey=0-test_key`);
for(const bad of [`http://drive.google.com/file/d/${driveId}/preview`,`https://drive.google.com.evil.test/file/d/${driveId}/preview`,`https://user:pass@drive.google.com/file/d/${driveId}/preview`,`https://drive.google.com:8443/file/d/${driveId}/preview`,`https://drive.google.com/drive/folders/${driveId}`,`${drive}?resourcekey=https://evil.test`])assert.equal(mod.videoDetails(bad),null);
const driveCover=`https://drive.google.com/thumbnail?id=${driveId}&sz=w1200`;
assert.equal(await mod.fetchVideoThumbnail(drive),driveCover);
assert.equal(mod.safeVideoThumbnail(`https://lh3.googleusercontent.com/d/${driveId}=w1200`,'drive'),`https://lh3.googleusercontent.com/d/${driveId}=w1200`);
assert.equal(mod.safeVideoThumbnail('https://drive.google.com/uc?export=download&id='+driveId,'drive'),null);
assert.equal(mod.safeVideoThumbnail('https://googleusercontent.com.evil.test/image.jpg','drive'),null);
const driveProject={...p,id:'drive-film-check',title:'Drive conference',category:'Conferences',year:'',cover:'',images:[],videos:[driveInput],filmPreviews:{},published:false,demo:false};
assert.equal((await request('POST',{project:driveProject})).status,200);
globalThis.__portfolioTest.user={...owner,userId:'different-owner'};
assert.equal((await coverRequest(drive)).status,403);
globalThis.__portfolioTest.user=owner;
assert.equal((await request('POST',{project:{...driveProject,published:true}})).status,200);
globalThis.__portfolioTest.user=null;
const drivePublished=(await mod.readPublicProject('drive-film-check')).project;
assert.equal(drivePublished.cover,'');assert.deepEqual(drivePublished.images,[]);assert.deepEqual(drivePublished.videos,[drive]);assert.equal(drivePublished.year,'');
const driveResponse=await coverRequest(drive);assert.equal(driveResponse.status,302);assert.equal(driveResponse.headers.get('location'),driveCover);
globalThis.__portfolioTest.user=owner;
assert.equal((await request('DELETE',null,'?id=drive-film-check')).status,200);
console.log('PASS: Drive embed/share-link validation, resource keys, automatic covers, draft privacy, video-only publication and optional project year.');

// Future projects need individual names; drafts can keep a temporary category label.
for(const [index,category] of ['Conferences','Summits','Documentaries','Weddings','Concerts','Portraits','Custom category'].entries()){
 const future={...p,id:`future-title-${index}`,category,title:` ${category.toUpperCase()}. `,published:false};
 assert.equal((await request('POST',{project:future})).status,200);
 const rejected=await request('POST',{project:{...future,published:true}});
 assert.equal(rejected.status,400);assert.equal(rejected.data.error,'Use an event or client name for this project.');
 assert.equal((await request('POST',{project:{...future,title:`Client event ${index}`,published:true}})).status,200);
 assert.equal((await request('DELETE',null,`?id=${future.id}`)).status,200);
}
console.log('PASS: event names are required for publication across all current and future categories; draft labels and custom project titles remain editable.');

// Browser-side category filtering must receive summaries of published work only.
const indexDraft={...p,id:'index-private-draft',title:'Private work index draft',published:false};
assert.equal((await request('POST',{project:indexDraft})).status,200);
const workIndex=await mod.readPublicWorkIndex({category:'Conferences',page:999});
assert.ok(workIndex.allProjects.length>0);
assert.ok(!workIndex.allProjects.some(project=>project.id===indexDraft.id));
assert.ok(workIndex.projects.every(project=>project.category==='Conferences'));
assert.equal(workIndex.page,workIndex.totalPages);
assert.ok(workIndex.allProjects.every(project=>!('images' in project)&&!('videos' in project)&&!('description' in project)));
assert.equal((await mod.readPublicWorkIndex({category:'Films'})).category,'');
assert.equal((await request('DELETE',null,'?id='+indexDraft.id)).status,200);
console.log('PASS: the immediate work filter receives published card summaries, preserves category pagination and excludes private drafts and full galleries.');

// Replace the client's unchanged starter reel in both public and studio reads,
// without touching contact details or a later owner-selected reel.
sqlite.exec('SAVEPOINT client_reel_replacement');
const ownReel=JSON.parse(readFileSync('data/client-showreel.json','utf8'));
const priorProfile=JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value);
const oldClientProfile={...priorProfile,domain:ownReel.domain,email:'keep@example.test',showreelEnabled:true,showreelUrl:ownReel.replacesUrl,showreelPreview:ownReel.replacesPreview,showreelCover:ownReel.replacesCover};
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(oldClientProfile));
const actualReel=await mod.readHomepage();
assert.equal(actualReel.showreel.url,ownReel.url);
assert.equal(actualReel.showreel.cover,ownReel.cover);
assert.equal(actualReel.showreel.previewClip,ownReel.preview);
const savedOwnProfile=JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value);
assert.equal(savedOwnProfile.email,'keep@example.test');
assert.equal(savedOwnProfile.showreelPreview,ownReel.preview);
assert.equal((await mod.readPortfolio(true)).settings.showreelUrl,ownReel.url);
for(const cover of ['',ownReel.replacesCover]){
 const stored={...savedOwnProfile,showreelCover:cover,showreelPreview:'https://media.example.test/nsitf-preview.mp4',showreelAccessibility:{title:'NSITF conference film'}};
 sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(stored));
 const repaired=await mod.readHomepage();
 assert.equal(repaired.showreel.cover,ownReel.cover);
 assert.equal(repaired.showreel.previewClip,stored.showreelPreview);
 assert.equal(repaired.showreel.accessibility.title,stored.showreelAccessibility.title);
 const persisted=JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value);
 assert.deepEqual(persisted,{...stored,showreelCover:ownReel.cover});
}
const customCover={...savedOwnProfile,showreelCover:'/images/custom-showreel.jpg'};
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(customCover));
assert.equal((await mod.readHomepage()).showreel.cover,customCover.showreelCover);
const later={...savedOwnProfile,showreelUrl:'https://vimeo.com/123456789',showreelPreview:'https://media.example.test/client-preview.mp4'};
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(later));
assert.equal((await mod.readHomepage()).showreel.url,later.showreelUrl);
assert.equal((await mod.readHomepage()).showreel.previewClip,later.showreelPreview);
for(const untouched of [{...oldClientProfile,domain:'another.example'},{...oldClientProfile,showreelPreview:'https://media.example.test/real-preview.mp4'}]){
 sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(untouched));
 assert.equal((await mod.readPortfolio(true)).settings.showreelUrl,untouched.showreelUrl);
}
sqlite.exec('ROLLBACK TO client_reel_replacement');sqlite.exec('RELEASE client_reel_replacement');
console.log('PASS: client showreel uses the supplied NSITF film, removes the foreign preview, preserves contact details and respects later studio choices.');

// A client review leads with the supplied films; sample albums stay editable
// drafts, while newly supplied photographs can still be published normally.
sqlite.exec('SAVEPOINT client_film_first');
const clientSeed={settings:{...oldClientProfile,showreelUrl:ownReel.url,showreelCover:ownReel.cover,showreelPreview:ownReel.preview},projects:[
 ...JSON.parse(readFileSync('data/client-drive-videos.json','utf8')).map((film,index)=>({id:film.id,title:film.title,category:film.category,year:film.year,location:'',description:'',cover:film.poster,images:[],videos:[`https://drive.google.com/file/d/${film.fileId}/preview`],published:true,position:index,demo:false})),
 ...initialStarterProjects,
]};
const collectionUpdate=JSON.parse(readFileSync('data/client-collection-update.json','utf8'));
sqlite.exec('DELETE FROM projects');
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(clientSeed.settings));
sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(collectionUpdate.key);
const insertClient=sqlite.prepare('INSERT INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
for(const project of clientSeed.projects)insertClient.run(project.id,project.title,project.category,project.description,project.location,project.year,project.cover,JSON.stringify(project.images),JSON.stringify(project.videos),JSON.stringify(project.filmPreviews||{}),1,project.position,project.demo?1:0,JSON.stringify({imageDescriptions:project.imageDescriptions||{},filmAccessibility:project.filmAccessibility||{}}));
const filmHomepage=await mod.readHomepage();
assert.equal(filmHomepage.projects.length,4);
assert.ok(filmHomepage.projects.every(project=>project.filmCount>0&&!project.demo));
assert.equal(filmHomepage.hero.kind,'lens');
assert.equal(filmHomepage.hero.cover,'/images/lens-hero.webp');
assert.equal((await mod.readPublicCatalog()).total,5);
assert.deepEqual((await mod.readPublicWorkIndex()).categories,['Pictures','Conferences','Seminars','Documentaries','Weddings']);
assert.equal((await mod.readPublicWorkIndex({category:'Pictures'})).total,0,'Video covers are not gallery photographs.');
assert.equal((await mod.readPublicCatalog({category:'Pictures'})).total,0);
const storedClient=await mod.readPortfolio(true);
const filmPreviewUpdate=JSON.parse(readFileSync('data/client-film-previews.json','utf8'));
for(const preview of filmPreviewUpdate.previews){
 const project=storedClient.projects.find(project=>project.id===preview.projectId);
 if(!project.videos.includes(preview.filmUrl)){
  assert.equal(project.filmPreviews[preview.filmUrl],undefined,'The revised film must not inherit the previous cut’s hover clip.');
  continue;
 }
 assert.equal(project.filmPreviews[preview.filmUrl],preview.preview);
 assert.deepEqual(project.videos,[preview.filmUrl],'The original full film remains unchanged.');
 assert.equal((await mod.readPublicWorkIndex()).allProjects.find(project=>project.id===preview.projectId).previewClip,preview.preview);
 assert.equal((await request('POST',{project})).status,200,'Bundled client clips remain valid when the owner saves a project.');
}
assert.equal(storedClient.projects.length,14);
assert.equal(storedClient.projects.filter(project=>project.demo&&!project.published).length,9);
assert.equal(await mod.readPublicProject(clientSeed.projects.find(project=>project.demo).id),null);
assert.ok((await mod.readPublicProject('nsitf-film')).related.every(project=>!project.demo));
const actualPhoto={...p,id:'client-real-photos',title:'An approved photo story',category:'Portraits',videos:[],images:['https://images.example.test/approved.jpg'],published:true,demo:false};
assert.equal((await request('POST',{project:actualPhoto})).status,200);
assert.equal((await mod.readPublicCatalog()).total,6);
assert.ok((await mod.readPublicProject(actualPhoto.id)).project.images.length>0);
const restoredSample={...storedClient.projects.find(project=>project.demo),published:true};
assert.equal((await request('POST',{project:restoredSample})).status,200);
assert.ok((await mod.readPublicProject(restoredSample.id)).project.published,'A later deliberate owner publication is preserved.');
sqlite.exec('ROLLBACK TO client_film_first');sqlite.exec('RELEASE client_film_first');
console.log('PASS: the client homepage and work grid select from five real films, preserve nine starter drafts and accept later approved photo projects and owner publications.');

sqlite.exec('SAVEPOINT personal_contact');
const personalUpdate=JSON.parse(readFileSync('data/client-contact-update.json','utf8'));
sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(personalUpdate.key);
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify({...clientSeed.settings,emailSecondary:''}));
const personalHome=await mod.readHomepage();
assert.equal(personalHome.settings.emailSecondary,personalUpdate.email);
assert.equal((await mod.readPortfolio(true)).settings.emailSecondary,personalUpdate.email);
assert.equal(personalHome.settings.email,clientSeed.settings.email,'The business email stays unchanged.');
assert.equal((await request('PATCH',{settings:{emailSecondary:'new-personal@example.test'}})).status,200);
assert.equal((await mod.readHomepage()).settings.emailSecondary,'new-personal@example.test');
assert.equal((await request('PATCH',{settings:{emailSecondary:''}})).status,200);
assert.equal((await mod.readHomepage()).settings.emailSecondary,'');
sqlite.exec('ROLLBACK TO personal_contact');sqlite.exec('RELEASE personal_contact');
// Owner-only photo review uses the same albums on Home, Work and project pages.
const previewCalls=[
 ()=>mod.homePage({searchParams:Promise.resolve({preview:'photos'})}),
 ()=>mod.workPage({searchParams:Promise.resolve({preview:'photos'})}),
 ()=>mod.projectPage({params:Promise.resolve({id:'the-way-we-love'}),searchParams:Promise.resolve({preview:'photos'})}),
];
globalThis.__portfolioTest.user=null;
for(const call of previewCalls)await assert.rejects(call,error=>error.redirectTo==='/admin');
globalThis.__portfolioTest.user={...owner,userId:'not-the-owner'};
for(const call of previewCalls)await assert.rejects(call,error=>error.redirectTo==='/');
globalThis.__portfolioTest.user=owner;
await mod.readHomepage();
const beforePhotoReview=sqlite.prepare('SELECT id,published,images,videos FROM projects ORDER BY id').all();
const photoHome=await previewCalls[0](),photoWork=await previewCalls[1]();
assert.equal(photoHome.props.photoReview,true);assert.equal(photoHome.props.projects.length,3);
assert.deepEqual(photoHome.props.projects,photoWork.props.allProjects);
for(const card of photoHome.props.projects){
 const page=await mod.projectPage({params:Promise.resolve({id:card.id}),searchParams:Promise.resolve({preview:'photos',media:'photos'})});
 assert.equal(page.props.project.id,card.id);assert.equal(page.props.initialMedia,'photos');
 assert.ok(card.previewImages.length>=2&&card.previewImages.length<=3);
 assert.ok(card.previewImages.every(src=>page.props.project.images.includes(src)));
 assert.equal(new URL(mod.projectCardHref(card.id,true,true),'https://portfolio.example').pathname,'/work/'+card.id);
}
assert.deepEqual(sqlite.prepare('SELECT id,published,images,videos FROM projects ORDER BY id').all(),beforePhotoReview,'The private demonstration must not publish or rewrite albums.');
for(const card of (await mod.readPublicWorkIndex()).allProjects){
 const detail=await mod.readPublicProject(card.id);
 assert.ok(card.previewImages.length<=3);
 assert.ok(card.previewImages.every(src=>detail.project.images.includes(src)));
}
console.log('PASS: bounded photo stories use their own project galleries, private review is owner-only across all three surfaces, and review never changes publication or gallery data.');
// The on-demand slideshow endpoint exposes exactly one published photo album.
const photoRequest=(id,preview=false)=>mod.photoGalleryRoute.GET(new Request('https://portfolio.example/api/photo-gallery?id='+encodeURIComponent(id)+(preview?'&preview=photos':'')));
globalThis.__portfolioTest.user=null;
const requestedAlbum=(await mod.readPublicWorkIndex()).allProjects.find(p=>p.photoCount>0);assert.ok(requestedAlbum);
const expectedGallery=(await mod.readPublicProject(requestedAlbum.id)).project;
let albumResponse=await photoRequest(requestedAlbum.id);assert.equal(albumResponse.status,200);
const publicAlbum=await albumResponse.json();assert.equal(publicAlbum.id,requestedAlbum.id);assert.deepEqual(publicAlbum.images,expectedGallery.images);
assert.deepEqual(Object.keys(publicAlbum).sort(),['category','cover','id','imageDescriptions','images','title'].sort());
assert.match(albumResponse.headers.get('Cache-Control'),/private.*no-store/);assert.equal(albumResponse.headers.get('X-Robots-Tag'),'noindex, nofollow');
assert.equal((await photoRequest('private-album')).status,404);assert.equal((await photoRequest('missing-project')).status,404);assert.equal((await photoRequest("' OR 1=1 --")).status,400);
assert.equal((await photoRequest('the-way-we-love',true)).status,401);
globalThis.__portfolioTest.user={...owner,userId:'not-the-owner'};assert.equal((await photoRequest('the-way-we-love',true)).status,403);
globalThis.__portfolioTest.user=owner;albumResponse=await photoRequest('the-way-we-love',true);assert.equal(albumResponse.status,200);assert.equal((await albumResponse.json()).images.length,3);
assert.equal((await photoRequest('private-album',true)).status,404,'The review endpoint exposes only its fixed demonstration albums, never drafts.');
assert.deepEqual(sqlite.prepare('SELECT id,published,images,videos FROM projects ORDER BY id').all(),beforePhotoReview);
console.log('PASS: on-demand photo slideshows return one album only, preserve draft privacy and owner-only previews, and never modify projects.');
sqlite.close();
delete globalThis.__portfolioTest;
