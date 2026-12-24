import {photoStoryImages,photoStoryCard} from "./photo-story";
import {projectDisplayTitle} from "./project-titles";
import {clientCollectionSettingKey,clientPreviewSettingKey,refreshClientShowreel} from "./client-showreel";
import {refreshClientFilmUpdates} from "./client-film-updates";
import {refreshClientFilmPreviews} from "./client-film-previews";
import {refreshClientContact} from "./client-contact";
import {readPublicReviews} from "./reviews-store";
import {publicWorkFilters,matchesWorkFilter} from "./work-filters";
import clientHero from "../data/client-hero.json";
import {env} from "cloudflare:workers";
import {db} from "./portfolio-store";
import {defaultSettings,demoProjects,videoDetails,type Project,type ProjectCardData,type StudioSettings} from "./portfolio-data";

export const WORK_PAGE_SIZE=8;
const publicCategories=(categories:string[])=>publicWorkFilters(categories);
type Context={settings:StudioSettings;initialized:boolean};
type ProjectRow=Omit<Project,"images"|"videos"|"filmPreviews"|"published"|"demo"> & {images:string;videos:string;film_previews:string;accessibility:string;published:number;demo:number};
type CardRow=Omit<ProjectCardData,"demo"|"previewImages"> & {demo:number;preview_images:string};
const cardColumns="id,title,category,location,year,cover,demo,position,json_array_length(images) AS photoCount,json_array_length(videos) AS filmCount,json_extract(videos,'$[0]') AS filmUrl,(SELECT value FROM json_each(projects.film_previews) WHERE key=json_extract(projects.videos,'$[0]') LIMIT 1) AS previewClip,(SELECT value FROM json_each(json_extract(projects.accessibility,'$.imageDescriptions')) WHERE key=projects.cover LIMIT 1) AS coverDescription,json_array(json_extract(images,'$[0]'),json_extract(images,'$[1]'),json_extract(images,'$[2]')) AS preview_images";
const card=photoStoryCard;
const fromCard=(p:CardRow):ProjectCardData=>{const {preview_images,...fields}=p;return {...fields,title:projectDisplayTitle(p),demo:!!p.demo,previewImages:photoStoryImages(JSON.parse(preview_images||"[]"))};};
const fromProject=(p:ProjectRow):Project=>{const {film_previews,accessibility,...fields}=p;return {...fields,...JSON.parse(accessibility||"{}"),title:projectDisplayTitle(p),images:JSON.parse(p.images),videos:JSON.parse(p.videos),filmPreviews:JSON.parse(film_previews||"{}"),demo:!!p.demo,published:!!p.published};};

async function context():Promise<Context>{
  if(!env.DB)return {settings:defaultSettings,initialized:false};
  const result=await db().prepare("SELECT key,value FROM studio_settings").all<{key:string;value:string}>();
  const values=Object.fromEntries(result.results.map(r=>[r.key,r.value]));
  values.profile=await refreshClientShowreel(db(),values.profile||"{}",!!values[clientPreviewSettingKey],!!values[clientCollectionSettingKey]);
  await refreshClientFilmUpdates(db(),values);
  await refreshClientFilmPreviews(db(),values);
  await refreshClientContact(db(),values);
  return {settings:{...defaultSettings,...JSON.parse(values.profile||"{}")} as StudioSettings,initialized:!!values.initialized};
}

export async function readPublicSettings(){return (await context()).settings;}

// Search discovery reads small summaries only; drafts and bundled sample work never enter a sitemap.
export async function readSearchProjects(){
  const ctx=await context();if(!ctx.initialized||!env.DB)return [];
  const result=await db().prepare(`SELECT * FROM (
    SELECT id,category,position,demo,images,json_array_length(videos) AS filmCount,
      CAST((ROW_NUMBER() OVER(ORDER BY position,id)-1)/8 AS INTEGER)+1 AS page,
      CAST((ROW_NUMBER() OVER(PARTITION BY category ORDER BY position,id)-1)/8 AS INTEGER)+1 AS categoryPage
    FROM projects WHERE published=1
  ) WHERE demo=0 ORDER BY position,id`).all<Omit<import("./seo").SearchProject,"images"> & {images:string}>();
  return result.results.map(project=>({...project,images:JSON.parse(project.images).slice(0,1000) as string[]}));
}

// Public listings send cover cards only. Full image/video arrays belong to one project page.
export async function readPublicCatalog(options:{page?:number;pageSize?:number;category?:string;media?:string}={}){
  const ctx=await context();
  const pageSize=Math.min(24,Math.max(1,Math.floor(options.pageSize||WORK_PAGE_SIZE)));
  const requestedPage=Number.isFinite(options.page)?Math.max(1,Math.floor(options.page!)):1;
  // Preserve old film-only links while keeping categories and media independent.
  const category=options.category==="Films"?"":(options.category||"").slice(0,60);
  const media=options.media==="photos"||options.media==="films"?options.media:options.category==="Films"?"films":"";
  if(!ctx.initialized){
    const published=demoProjects.filter(p=>p.published).sort((a,b)=>a.position-b.position);
    const categories=publicCategories(published.map(p=>p.category));
    const filtered=published.filter(p=>matchesWorkFilter(card(p),category)&&(!media||(media==="films"?p.videos.length>0:p.images.length>0)));
    const total=filtered.length,totalPages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(requestedPage,totalPages);
    return {...ctx,projects:filtered.slice((page-1)*pageSize,page*pageSize).map(card),categories,total,totalPages,page,pageSize,category,media};
  }
  const where=[category==="Pictures"?"AND json_array_length(images)>0":category==="Seminars"?"AND category IN ('Seminars','Summits')":category?"AND category=?":"",media==="films"?"AND json_array_length(videos)>0":media==="photos"?"AND json_array_length(images)>0":""].join(" ");
  const values=category&&!["Pictures","Seminars"].includes(category)?[category]:[];
  const count=await db().prepare(`SELECT COUNT(*) AS total FROM projects WHERE published=1 ${where}`).bind(...values).first<{total:number}>();
  const total=count?.total||0,totalPages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(requestedPage,totalPages);
  const result=await db().prepare(`SELECT ${cardColumns} FROM projects WHERE published=1 ${where} ORDER BY position ASC,id ASC LIMIT ? OFFSET ?`).bind(...values,pageSize,(page-1)*pageSize).all<CardRow>();
  const cats=await db().prepare("SELECT category FROM projects WHERE published=1 GROUP BY category ORDER BY MIN(position),category").all<{category:string}>();
  return {...ctx,projects:result.results.map(fromCard),categories:publicCategories(cats.results.map(c=>c.category)),total,totalPages,page,pageSize,category,media};
}

// The work index receives lightweight card summaries once, then filters and
// paginates in the browser so changing category does not reload the document.
export async function readPublicWorkIndex(options:{page?:number;category?:string}={}){
  const ctx=await context();
  const pageSize=WORK_PAGE_SIZE;
  const requestedPage=Number.isFinite(options.page)?Math.max(1,Math.floor(options.page!)):1;
  const category=options.category==="Films"?"":(options.category||"").slice(0,60);
  let allProjects:ProjectCardData[],categories:string[];
  if(!ctx.initialized){
    const published=demoProjects.filter(p=>p.published).sort((a,b)=>a.position-b.position);
    allProjects=published.map(card);
    categories=publicCategories(published.map(p=>p.category));
  }else{
    const result=await db().prepare(`SELECT ${cardColumns} FROM projects WHERE published=1 ORDER BY position ASC,id ASC`).all<CardRow>();
    allProjects=result.results.map(fromCard);
    categories=publicCategories(allProjects.map(p=>p.category));
  }
  const filtered=allProjects.filter(p=>matchesWorkFilter(p,category));
  const total=filtered.length,totalPages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(requestedPage,totalPages);
  return {...ctx,projects:filtered.slice((page-1)*pageSize,page*pageSize),allProjects,categories,total,totalPages,page,pageSize,category,media:""};
}

export type ShowreelData={url:string;cover:string;demo:boolean;previewClip?:string;instagramFallback?:boolean;accessibility?:import("./media-accessibility").FilmAccessibility};
export type HeroData={cover:string;title:string;description?:string;smallCover?:string;kind?:"lens"};

export function shuffleProjects<T>(items:readonly T[],random:()=>number=Math.random):T[]{
  const shuffled=[...items];
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
  return shuffled;
}

export async function readHomepage(){
  // The hero and showreel stay stable; only the selected project cards rotate.
  const catalog=await readPublicCatalog({pageSize:1});
  const first=catalog.projects[0];
  const hero:HeroData|null=catalog.settings.domain===clientHero.domain
    ?{cover:clientHero.cover,smallCover:clientHero.smallCover,title:clientHero.title,description:clientHero.description,kind:"lens"}
    :first?{cover:first.cover,title:first.title,description:first.coverDescription}:null;
  let film:ProjectCardData|null=null,projects:ProjectCardData[]=[];
  if(!catalog.initialized){
    const published=demoProjects.filter(p=>p.published).sort((a,b)=>a.position-b.position);
    const firstFilm=published.find(p=>p.videos.length>0);
    if(firstFilm)film=card(firstFilm);
    const films=shuffleProjects(published.filter(p=>p.videos.length>0)).slice(0,2);
    const chosen=new Set(films.map(p=>p.id));
    const rest=shuffleProjects(published.filter(p=>!chosen.has(p.id)))
      .sort((a,b)=>Number(a.videos.length>0)-Number(b.videos.length>0))
      .slice(0,4-films.length);
    projects=shuffleProjects([...films,...rest].map(card));
  }else{
    const firstFilm=await db().prepare(`SELECT ${cardColumns} FROM projects WHERE published=1 AND json_array_length(videos)>0 ORDER BY position,id LIMIT 1`).first<CardRow>();
    if(firstFilm)film=fromCard(firstFilm);
    // Reserve two film projects where available, then prefer photo collections.
    // Every query returns only bounded card summaries, never entire albums.
    const films=await db().prepare(`SELECT ${cardColumns} FROM projects WHERE published=1 AND json_array_length(videos)>0 ORDER BY RANDOM() LIMIT 2`).all<CardRow>();
    const ids=films.results.map(p=>p.id);
    const exclude=ids.length?`AND id NOT IN (${ids.map(()=>"?").join(",")})`:"";
    const rest=await db().prepare(`SELECT ${cardColumns} FROM projects WHERE published=1 ${exclude} ORDER BY (json_array_length(videos)>0) ASC,RANDOM() LIMIT ?`).bind(...ids,4-ids.length).all<CardRow>();
    projects=shuffleProjects([...films.results,...rest.results].map(fromCard));
  }
  const custom=catalog.settings.showreelUrl;
  const url=custom||(film?.filmUrl||"");
  let previewClip=catalog.settings.showreelPreview||(!custom||custom===film?.filmUrl?film?.previewClip:undefined);
  if(custom&&!previewClip){
    if(!catalog.initialized)previewClip=demoProjects.filter(p=>p.published).map(p=>p.filmPreviews?.[custom]).find(Boolean);
    else{
      const match=await db().prepare("SELECT preview.value AS clip FROM projects,json_each(projects.film_previews) AS preview WHERE projects.published=1 AND preview.key=? LIMIT 1").bind(custom).first<{clip:string}>();
      previewClip=match?.clip;
    }
  }
  // Use the attribution-free event stock preview for the unfinished homepage,
  // keeping the licensed Blender excerpt only with its matching sample film.
  if(previewClip==="/videos/sample-preview.mp4")previewClip="/videos/showreel-preview.mp4";
  if(!previewClip&&!custom&&film?.demo&&videoDetails(url)?.src==="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0")previewClip="/videos/showreel-preview.mp4";
  // The unfinished portfolio may demonstrate motion with stock footage. This
  // fallback ends as soon as original work is published; it never replaces a saved clip.
  const provider=videoDetails(url)?.provider;
  if(!previewClip&&catalog.settings.showreelEnabled&&(provider==="linkedin"||provider==="instagram")){
    const hasOriginalWork=catalog.initialized
      ?!!(await db().prepare("SELECT id FROM projects WHERE published=1 AND demo=0 LIMIT 1").first<{id:string}>())
      :demoProjects.some(project=>project.published&&!project.demo);
    if(!hasOriginalWork)previewClip="/videos/showreel-preview.mp4";
  }
  const showreel:ShowreelData|null=catalog.settings.showreelEnabled&&videoDetails(url)?{url,cover:catalog.settings.showreelCover||"",demo:custom?false:!!film?.demo,previewClip,accessibility:catalog.settings.showreelAccessibility}:null;
  return {projects,settings:catalog.settings,total:catalog.total,showreel,hero,reviews:await readPublicReviews()};
}

export async function readPublicProject(id:string){
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))return null;
  const ctx=await context();
  let project:Project|null=null,related:ProjectCardData[]=[];
  if(!ctx.initialized){
    project=demoProjects.find(p=>p.id===id&&p.published)||null;
    if(project)related=demoProjects.filter(p=>p.published&&p.id!==id).sort((a,b)=>Number(b.category===project!.category)-Number(a.category===project!.category)||a.position-b.position).slice(0,4).map(card);
  }else{
    const row=await db().prepare("SELECT * FROM projects WHERE id=? AND published=1 LIMIT 1").bind(id).first<ProjectRow>();
    if(row){
      project=fromProject(row);
      const more=await db().prepare(`SELECT ${cardColumns} FROM projects WHERE published=1 AND id<>? ORDER BY CASE WHEN category=? THEN 0 ELSE 1 END,position,id LIMIT 4`).bind(id,project.category).all<CardRow>();
      related=more.results.map(fromCard);
    }
  }
  return project?{project,related,settings:ctx.settings}:null;
}
