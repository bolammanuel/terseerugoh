import type {Metadata,MetadataRoute} from "next";
import {videoDetails,type Project,type StudioSettings} from "./portfolio-data";

export type SearchConfig={origin:string|null;indexing:boolean};
export const REVIEW_ORIGIN="https://stillframe-portfolio-emmanuel.emiderex.chatgpt.site";
export function searchConfig(values:{PUBLIC_SITE_URL?:unknown;SEO_INDEXING_ENABLED?:unknown}):SearchConfig{
  let origin:string|null=null;
  try{
    const url=new URL(String(values.PUBLIC_SITE_URL||""));
    if(url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&url.pathname==="/"&&!url.search&&!url.hash&&url.hostname.includes(".")&&!/^[\d.]+$/.test(url.hostname)&&!/(?:localhost|\.local|\.test|\.example|\.invalid)$/.test(url.hostname))origin=url.origin;
  }catch{}
  return {origin,indexing:!!origin&&values.SEO_INDEXING_ENABLED==="true"};
}
export function absoluteUrl(path:string,config:SearchConfig){return new URL(path,config.origin||REVIEW_ORIGIN).href;}
export function workPath(category="",page=1){
  const query=new URLSearchParams();if(category)query.set("category",category);if(page>1)query.set("page",String(page));
  return `/work${query.size?`?${query}`:""}`;
}
export function filmPath(id:string,number:number){return `/work/${encodeURIComponent(id)}/films/${number}`;}
export function filmTitle(project:Project,index:number){return project.filmAccessibility?.[project.videos[index]]?.title||`${project.title}${project.videos.length>1?` — film ${index+1}`:""}`;}
export function categorySearchTitle(category:string){
  return ({Pictures:"Photography",Seminars:"Seminar Photography & Video",Conferences:"Conference Photography & Video",Summits:"Summit Photography & Video",Documentaries:"Documentary Films & Photography",Weddings:"Wedding Photography & Films",Concerts:"Concert Photography & Video",Portraits:"Portrait Photography"} as Record<string,string>)[category]||category;
}
export function robotsPolicy(config:SearchConfig,indexable=true):Metadata["robots"]{
  return {index:config.indexing&&indexable,follow:true,...(config.indexing&&indexable?{googleBot:{index:true,follow:true,"max-image-preview":"large" as const,"max-video-preview":-1,"max-snippet":-1}}:{})};
}
export function pageMetadata(settings:StudioSettings,config:SearchConfig,{title,description,path,indexable=true,image,personImage=false}:{title:string;description:string;path:string;indexable?:boolean;image?:string;personImage?:boolean}):Metadata{
  const socialImage=image?{url:absoluteUrl(image,config),alt:personImage?"Terseer Ugoh":title,...(personImage?{width:1638,height:2048}:{})}:null;
  return {
    title,description,metadataBase:new URL(config.origin||REVIEW_ORIGIN),
    ...(config.origin?{alternates:{canonical:absoluteUrl(path,config)}}:{}),
    robots:robotsPolicy(config,indexable),
    openGraph:{type:"website",title,description,siteName:settings.name,locale:"en_NG",...(config.origin?{url:absoluteUrl(path,config)}:{}),images:socialImage?[socialImage]:[]},
    twitter:{card:socialImage?"summary_large_image":"summary",title,description,images:socialImage?[socialImage]:[]},
  };
}
export function homeMetadata(settings:StudioSettings,config:SearchConfig,preview=false){
  return pageMetadata(settings,config,{title:`${settings.name} | Photographer & Filmmaker in Abuja, Nigeria`,description:"Abuja photographer, videographer and filmmaker covering corporate events, conferences and documentaries across Nigeria and beyond. View Terseer Ugoh’s work.",path:"/",indexable:!preview,image:"/images/terseer-ugoh-headshot.jpg",personImage:true});
}
export function projectMetadata(project:Project,settings:StudioSettings,config:SearchConfig){
  const media=project.images.length?(project.videos.length?"photography and film":"photography"):"film";
  return pageMetadata(settings,config,{title:`${project.title} | ${project.category} | ${settings.name}`,description:`${project.title}: ${media} by ${settings.name}. Explore the project in the ${project.category.toLowerCase()} portfolio.`,path:`/work/${project.id}`,indexable:!project.demo,image:project.cover||undefined});
}
// Serialize editable text safely inside an HTML script element.
export function structuredJson(value:unknown){return JSON.stringify(value).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");}
export function identityGraph(settings:StudioSettings,config:SearchConfig){
  if(!config.origin)return null;
  const root=absoluteUrl("/",config),person=`${root}#person`,business=`${root}#business`;
  return {"@context":"https://schema.org","@graph":[
    {"@type":"WebSite","@id":`${root}#website`,url:root,name:settings.name,inLanguage:"en",publisher:{"@id":business}},
    {"@type":"Person","@id":person,name:"Terseer Ugoh",alternateName:settings.name,url:absoluteUrl("/behind-the-lens",config),image:absoluteUrl("/images/terseer-ugoh-headshot.jpg",config),sameAs:[settings.instagram,settings.instagramSecondary,settings.linkedin].filter(Boolean)},
    {"@type":"Organization","@id":business,name:settings.businessName||settings.name,url:root,founder:{"@id":person},...(settings.email?{email:settings.email}:{}),...(settings.phone?{telephone:settings.phone}:{})},
  ]};
}
export function projectGraph(project:Project,settings:StudioSettings,config:SearchConfig){
  if(!config.origin||project.demo)return null;
  return {"@context":"https://schema.org","@type":"CreativeWork","@id":absoluteUrl(`/work/${project.id}`,config),name:project.title,url:absoluteUrl(`/work/${project.id}`,config),genre:project.category,creator:{"@id":`${absoluteUrl("/",config)}#person`},...(project.cover?{image:absoluteUrl(project.cover,config)}:{})};
}
export function videoGraph(project:Project,index:number,config:SearchConfig){
  const url=project.videos[index],info=project.filmAccessibility?.[url],media=videoDetails(url);
  // No invented upload dates or sample-film ownership. Only stable, explicitly supplied thumbnails qualify.
  if(!config.origin||project.demo||!media?.src||!info?.uploadDate||!info.thumbnailUrl)return null;
  return {"@context":"https://schema.org","@type":"VideoObject",name:filmTitle(project,index),thumbnailUrl:[absoluteUrl(info.thumbnailUrl,config)],uploadDate:info.uploadDate,embedUrl:media.src,url:absoluteUrl(filmPath(project.id,index+1),config),isPartOf:{"@id":absoluteUrl(`/work/${project.id}`,config)},...(info.transcript?{transcript:info.transcript}:{})};
}
export type SearchProject={id:string;category:string;filmCount:number;position:number;page:number;categoryPage:number;images:string[]};
export function searchSitemap(config:SearchConfig,projects:SearchProject[]):MetadataRoute.Sitemap{
  if(!config.indexing||!config.origin)return [];
  const paths=["/","/behind-the-lens","/contact"];
  if(projects.length){
    for(const project of projects){
      paths.push(workPath("",project.page));
      paths.push(`/work/${project.id}`);
      for(let film=1;film<=project.filmCount;film++)paths.push(filmPath(project.id,film));
      if(project.category!=="Films")paths.push(workPath(project.category,project.categoryPage));
    }
  }
  const imagesByPath=new Map(projects.map(project=>[`/work/${project.id}`,project.images]));
  return Array.from(new Set(paths)).map(path=>({url:absoluteUrl(path,config),...(imagesByPath.get(path)?.length?{images:imagesByPath.get(path)!.map(src=>absoluteUrl(src,config))}:{})}));
}
export function searchRobots(config:SearchConfig):MetadataRoute.Robots{
  if(!config.indexing||!config.origin)return {rules:{userAgent:"*",disallow:"/"}};
  // The wildcard permits search agents, including OAI-SearchBot. Training permissions are independent.
  return {rules:{userAgent:"*",allow:"/",disallow:["/admin","/api/","/*?*preview="]},sitemap:absoluteUrl("/sitemap.xml",config)};
}
