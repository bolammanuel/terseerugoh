import {projectDisplayTitle,isCategoryTitle} from "./project-titles";
import {clientCollectionSettingKey,clientPreviewSettingKey,refreshClientShowreel} from "./client-showreel";
import {refreshClientFilmUpdates} from "./client-film-updates";
import {refreshClientFilmPreviews} from "./client-film-previews";
import {refreshClientContact} from "./client-contact";
import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../app/chatgpt-auth";
import { demoProjects, defaultSettings, videoDetails, isPreviewClip, type Project, type StudioSettings } from "./portfolio-data";
import type {FilmAccessibility} from "./media-accessibility";
import {db,HttpError,checkStudioOrigin} from "./studio-security";
import {readStudioSession} from "./studio-session";
export {db,HttpError} from "./studio-security";
type Row = {id:string;title:string;category:string;description:string;location:string;year:string;cover:string;images:string;videos:string;film_previews:string;accessibility:string;published:number;position:number;demo:number};
function fromRow(row:Row):Project {const {film_previews,accessibility,...fields}=row;return {...fields,...JSON.parse(accessibility||"{}"),title:projectDisplayTitle(row),images:JSON.parse(row.images),videos:JSON.parse(row.videos),filmPreviews:JSON.parse(film_previews||"{}"),published:!!row.published,demo:!!row.demo};}
export async function readPortfolio(includeDrafts=false) {
  if(!env.DB) return {projects:demoProjects,settings:defaultSettings,initialized:false};
  const s=await db().prepare("SELECT key,value FROM studio_settings").all<{key:string;value:string}>();
  const values=Object.fromEntries(s.results.map(r=>[r.key,r.value]));
  values.profile=await refreshClientShowreel(db(),values.profile||"{}",!!values[clientPreviewSettingKey],!!values[clientCollectionSettingKey]);
  await refreshClientFilmUpdates(db(),values);
  await refreshClientFilmPreviews(db(),values);
  await refreshClientContact(db(),values);
  const settings={...defaultSettings,...JSON.parse(values.profile||"{}")} as StudioSettings;
  if(!values.initialized) return {projects:demoProjects,settings,initialized:false};
  const rows=await db().prepare(`SELECT * FROM projects ${includeDrafts?"":"WHERE published=1"} ORDER BY position ASC`).all<Row>();
  return {projects:rows.results.map(fromRow),settings,initialized:true};
}
export async function requireStudioUser(request?:Request) {
  if(request)checkStudioOrigin(request);
  const session=await readStudioSession(request);if(session)return session;
  const user=await getChatGPTUser(); if(!user) throw new HttpError(401,"Sign in to manage this portfolio.");
  let owner=await db().prepare("SELECT user_id FROM studio_owner WHERE key='owner'").first<{user_id:string}>();
  if(!owner) {
    // Enabled only for the initial owner-private review. Bind the owner before sharing.
    if((env as unknown as Record<string,string>).STUDIO_PRIVATE_BOOTSTRAP!=="true") throw new HttpError(403,"Studio ownership has not been configured. Keep this review private and complete the owner setup.");
    await db().prepare("INSERT OR IGNORE INTO studio_owner (key,user_id) VALUES ('owner',?)").bind(user.userId).run();
    owner=await db().prepare("SELECT user_id FROM studio_owner WHERE key='owner'").first<{user_id:string}>();
  }
  if(owner?.user_id!==user.userId) throw new HttpError(403,"Only the portfolio owner can manage projects.");
  return {...user,authMethod:"chatgpt" as const};
}
export async function ensureInitialized() {
  const initialized=await db().prepare("SELECT value FROM studio_settings WHERE key='initialized'").first(); if(initialized)return;
  const statements=demoProjects.map(p=>projectStatement(p));
  statements.push(db().prepare("INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('initialized','true')"));
  await db().batch(statements);
}
export function projectStatement(p:Project) {
  return db().prepare("INSERT INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,category=excluded.category,description=excluded.description,location=excluded.location,year=excluded.year,cover=excluded.cover,images=excluded.images,videos=excluded.videos,film_previews=excluded.film_previews,published=excluded.published,position=excluded.position,demo=excluded.demo,accessibility=excluded.accessibility")
    .bind(p.id,p.title,p.category,p.description,p.location,p.year,p.cover,JSON.stringify(p.images),JSON.stringify(p.videos),JSON.stringify(p.filmPreviews||{}),p.published?1:0,p.position,p.demo?1:0,JSON.stringify({imageDescriptions:p.imageDescriptions||{},filmAccessibility:p.filmAccessibility||{}}));
}
export function cleanFilmAccessibility(value:unknown):FilmAccessibility {
  if(value===undefined)return {};
  if(!value||typeof value!=="object"||Array.isArray(value))throw new HttpError(400,"Check the video accessibility information.");
  const input=value as Record<string,unknown>,result:FilmAccessibility={};
  for(const [key,max] of [["title",150],["transcript",20000],["audioDescriptionUrl",3000],["uploadDate",10],["thumbnailUrl",3000]] as const){
    if(input[key]===undefined||input[key]==="")continue;
    if(typeof input[key]!=="string"||input[key].length>max)throw new HttpError(400,`Check the film ${key}.`);
    result[key]=input[key].trim();
  }
  if(result.audioDescriptionUrl){const media=videoDetails(result.audioDescriptionUrl);if(!media)throw new HttpError(400,"Use a supported video link for the audio-described version.");result.audioDescriptionUrl=media.url;}
  if(result.uploadDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(result.uploadDate)||!Number.isFinite(Date.parse(result.uploadDate))||new Date(result.uploadDate).toISOString().slice(0,10)!==result.uploadDate))throw new HttpError(400,"Use the film’s actual upload date (YYYY-MM-DD).");
  if(result.thumbnailUrl){try{const url=new URL(result.thumbnailUrl);if(url.protocol!=="https:"||url.username||url.password||url.port)throw new Error();}catch{throw new HttpError(400,"Use a public HTTPS address for the film’s thumbnail.");}}
  if(input.captionsReviewed!==undefined){if(typeof input.captionsReviewed!=="boolean")throw new HttpError(400,"Check the captions setting.");result.captionsReviewed=input.captionsReviewed;}
  return result;
}
export function cleanProject(value:unknown):Project {
  if(!value||typeof value!=="object")throw new HttpError(400,"Please provide project details."); const v=value as Record<string,unknown>;
  function string(k:string,max:number,required=false){const s=String(v[k]??"").trim();if(s.length>max||required&&!s)throw new HttpError(400,`Please check the ${k} field.`);return s;}
  function imageUrl(s:unknown){if(typeof s!=="string"||s.length>3000)throw new HttpError(400,"Invalid image address.");if(/^\/images\/[a-zA-Z0-9_.-]+$/.test(s))return s;try{const u=new URL(s);if(u.protocol==="https:")return s;}catch{}throw new HttpError(400,"Use a secure HTTPS image address.");}
  const images=Array.isArray(v.images)?v.images.map(imageUrl):[];
  const videos=Array.isArray(v.videos)?v.videos.map(String).map(s=>s.trim()).filter(Boolean):[];
  if(images.length>300||videos.length>20)throw new HttpError(400,"Use up to 300 photos and 20 films per project.");
  if(videos.some(s=>!videoDetails(s)))throw new HttpError(400,"Use a YouTube, Vimeo, Google Drive or Instagram link, or an official video embed code.");
  const normalizedVideos=videos.map(s=>videoDetails(s)!.url);
  const imageDescriptions:Record<string,string>={},filmAccessibility:Record<string,FilmAccessibility>={};
  for(const key of ["imageDescriptions","filmAccessibility"] as const){
    const map=v[key];if(map===undefined)continue;
    if(!map||typeof map!=="object"||Array.isArray(map)||Object.keys(map).length>(key==="imageDescriptions"?300:20))throw new HttpError(400,"Check the media descriptions.");
    for(const [source,value] of Object.entries(map)){
      if(key==="imageDescriptions"){
        if(!images.includes(source))continue;
        if(typeof value!=="string"||value.length>1000)throw new HttpError(400,"Use a photo description of up to 1,000 characters.");
        if(value.trim())imageDescriptions[source]=value.trim();
      }else{
        const url=videoDetails(source)?.url;if(!url||!normalizedVideos.includes(url))continue;
        filmAccessibility[url]=cleanFilmAccessibility(value);
      }
    }
  }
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
  const title=string("title",150,true),category=string("category",60,true);
  if(v.published===true&&isCategoryTitle(title,category))throw new HttpError(400,"Use an event or client name for this project.");
  return {id,title,category,description:string("description",5000),location:string("location",120),year:string("year",20),cover:v.cover===undefined||v.cover===""?images[0]||"":imageUrl(v.cover),images,videos:normalizedVideos,filmPreviews,imageDescriptions,filmAccessibility,published:v.published===true,position:Math.max(0,Math.min(10000,Number(v.position)||0)),demo:v.demo===true};
}
export function cloudinaryConfig(){const e=env as unknown as Record<string,string>;return {connected:!!(e.CLOUDINARY_CLOUD_NAME&&e.CLOUDINARY_API_KEY&&e.CLOUDINARY_API_SECRET),cloudName:e.CLOUDINARY_CLOUD_NAME,apiKey:e.CLOUDINARY_API_KEY,apiSecret:e.CLOUDINARY_API_SECRET};}
export function errorResponse(e:unknown){return Response.json({error:e instanceof HttpError?e.message:"Unable to save the change. Please try again."},{status:e instanceof HttpError?e.status:500});}
