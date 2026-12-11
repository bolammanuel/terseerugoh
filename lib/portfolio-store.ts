import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../app/chatgpt-auth";
import { demoProjects, defaultSettings, videoDetails, isPreviewClip, type Project, type StudioSettings } from "./portfolio-data";
type Row = {id:string;title:string;category:string;description:string;location:string;year:string;cover:string;images:string;videos:string;film_previews:string;published:number;position:number;demo:number};
export class HttpError extends Error { constructor(public status: number, message: string){super(message);} }
export function db() { if (!env.DB) throw new HttpError(503,"The portfolio database is not connected."); return env.DB; }
function fromRow(row:Row):Project {const {film_previews,...fields}=row;return {...fields,images:JSON.parse(row.images),videos:JSON.parse(row.videos),filmPreviews:JSON.parse(film_previews||"{}"),published:!!row.published,demo:!!row.demo};}
export async function readPortfolio(includeDrafts=false) {
  if(!env.DB) return {projects:demoProjects,settings:defaultSettings,initialized:false};
  const s=await db().prepare("SELECT key,value FROM studio_settings").all<{key:string;value:string}>();
  const values=Object.fromEntries(s.results.map(r=>[r.key,r.value]));
  const settings={...defaultSettings,...JSON.parse(values.profile||"{}")} as StudioSettings;
  if(!values.initialized) return {projects:demoProjects,settings,initialized:false};
  const rows=await db().prepare(`SELECT * FROM projects ${includeDrafts?"":"WHERE published=1"} ORDER BY position ASC`).all<Row>();
  return {projects:rows.results.map(fromRow),settings,initialized:true};
}
export async function requireStudioUser(request?:Request) {
  if(request && !["GET","HEAD"].includes(request.method)) {
    const origin=request.headers.get("origin"); const ownOrigin=new URL(request.url).origin;
    if(origin && origin!==ownOrigin) throw new HttpError(403,"Please use the studio on this site.");
    if(request.headers.get("sec-fetch-site")==="cross-site") throw new HttpError(403,"Cross-site changes are not allowed.");
  }
  const user=await getChatGPTUser(); if(!user) throw new HttpError(401,"Sign in to manage this portfolio.");
  let owner=await db().prepare("SELECT user_id FROM studio_owner WHERE key='owner'").first<{user_id:string}>();
  if(!owner) {
    // Enabled only for the initial owner-private review. Bind the owner before sharing.
    if((env as unknown as Record<string,string>).STUDIO_PRIVATE_BOOTSTRAP!=="true") throw new HttpError(403,"Studio ownership has not been configured. Keep this review private and complete the owner setup.");
    await db().prepare("INSERT OR IGNORE INTO studio_owner (key,user_id) VALUES ('owner',?)").bind(user.userId).run();
    owner=await db().prepare("SELECT user_id FROM studio_owner WHERE key='owner'").first<{user_id:string}>();
  }
  if(owner?.user_id!==user.userId) throw new HttpError(403,"Only the portfolio owner can manage projects.");
  return user;
}
export async function ensureInitialized() {
  const initialized=await db().prepare("SELECT value FROM studio_settings WHERE key='initialized'").first(); if(initialized)return;
  const statements=demoProjects.map(p=>projectStatement(p));
  statements.push(db().prepare("INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('initialized','true')"));
  await db().batch(statements);
}
export function projectStatement(p:Project) {
  return db().prepare("INSERT INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,category=excluded.category,description=excluded.description,location=excluded.location,year=excluded.year,cover=excluded.cover,images=excluded.images,videos=excluded.videos,film_previews=excluded.film_previews,published=excluded.published,position=excluded.position,demo=excluded.demo")
    .bind(p.id,p.title,p.category,p.description,p.location,p.year,p.cover,JSON.stringify(p.images),JSON.stringify(p.videos),JSON.stringify(p.filmPreviews||{}),p.published?1:0,p.position,p.demo?1:0);
}
export function cleanProject(value:unknown):Project {
  if(!value||typeof value!=="object")throw new HttpError(400,"Please provide project details."); const v=value as Record<string,unknown>;
  function string(k:string,max:number,required=false){const s=String(v[k]??"").trim();if(s.length>max||required&&!s)throw new HttpError(400,`Please check the ${k} field.`);return s;}
  function imageUrl(s:unknown){if(typeof s!=="string"||s.length>3000)throw new HttpError(400,"Invalid image address.");if(/^\/images\/[a-zA-Z0-9_.-]+$/.test(s))return s;try{const u=new URL(s);if(u.protocol==="https:")return s;}catch{}throw new HttpError(400,"Use a secure HTTPS image address.");}
  const images=Array.isArray(v.images)?v.images.map(imageUrl):[];
  const videos=Array.isArray(v.videos)?v.videos.map(String).map(s=>s.trim()).filter(Boolean):[];
  if(images.length>300||videos.length>20)throw new HttpError(400,"Use up to 300 photos and 20 films per project.");
  if(videos.some(s=>!videoDetails(s)))throw new HttpError(400,"Use a YouTube, Vimeo or Instagram link, or LinkedIn’s official video embed code.");
  const normalizedVideos=videos.map(s=>videoDetails(s)!.url);
  const filmPreviews:Record<string,string>={};
  if(v.filmPreviews!==undefined){
    if(!v.filmPreviews||typeof v.filmPreviews!=="object"||Array.isArray(v.filmPreviews)||Object.keys(v.filmPreviews).length>20)throw new HttpError(400,"Check the film previews.");
    for(const [film,clip] of Object.entries(v.filmPreviews)){
      if(!clip)continue;
      const key=videoDetails(film)?.url;
      if(!key||!normalizedVideos.includes(key)||!isPreviewClip(clip))throw new HttpError(400,"Hover clips are optional direct HTTPS MP4/WebM files. Social-post links belong in the full film field.");
      filmPreviews[key]=clip;
    }
  }
  if(v.published===true&&!images.length&&!normalizedVideos.length)throw new HttpError(400,"Add at least one photo or film before publishing.");
  const id=string("id",100,true);if(!/^[a-zA-Z0-9_-]+$/.test(id))throw new HttpError(400,"Invalid project identifier.");
  return {id,title:string("title",150,true),category:string("category",60,true),description:string("description",5000),location:string("location",120),year:string("year",20,true),cover:v.cover===undefined||v.cover===""?images[0]||"":imageUrl(v.cover),images,videos:normalizedVideos,filmPreviews,published:v.published===true,position:Math.max(0,Math.min(10000,Number(v.position)||0)),demo:v.demo===true};
}
export function cloudinaryConfig(){const e=env as unknown as Record<string,string>;return {connected:!!(e.CLOUDINARY_CLOUD_NAME&&e.CLOUDINARY_API_KEY&&e.CLOUDINARY_API_SECRET),cloudName:e.CLOUDINARY_CLOUD_NAME,apiKey:e.CLOUDINARY_API_KEY,apiSecret:e.CLOUDINARY_API_SECRET};}
export function errorResponse(e:unknown){return Response.json({error:e instanceof HttpError?e.message:"Unable to save the change. Please try again."},{status:e instanceof HttpError?e.status:500});}
