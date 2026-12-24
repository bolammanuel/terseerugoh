import type {FilmAccessibility} from "./media-accessibility";
export type Project = {
  id: string; title: string; category: string; description: string; location: string;
  year: string; cover: string; images: string[]; videos: string[]; filmPreviews?:Record<string,string>;
  imageDescriptions?:Record<string,string>; filmAccessibility?:Record<string,FilmAccessibility>;
  published: boolean; position: number; demo: boolean;
};
export type ProjectCardData = Pick<Project,"id"|"title"|"category"|"location"|"year"|"cover"|"demo"|"position"> & {photoCount:number;filmCount:number;filmUrl?:string;previewClip?:string;previewImages?:string[];coverDescription?:string};
export type PhotoGalleryData = Pick<Project,"id"|"title"|"category"|"cover"|"images"|"imageDescriptions">;
export type StudioSettings = { name:string; businessName:string; domain:string; tagline:string; bio:string; email:string; emailSecondary:string; phone:string; instagram:string; instagramSecondary:string; linkedin:string; location:string; showreelEnabled:boolean; showreelUrl:string; showreelCover:string; showreelPreview:string; showreelAccessibility?:FilmAccessibility; };
export const defaultSettings: StudioSettings = {
  name: "stillframe", businessName:"", domain:"", tagline: "Photography & film",
  bio: "Conferences, summits and documentaries. Photography and film for organisations, people and live events.",
  email: "", emailSecondary:"", phone:"", instagram: "", instagramSecondary:"", linkedin:"", location: "", showreelEnabled:true, showreelUrl:"", showreelCover:"", showreelPreview:"",
};
export function optimizedImage(src:string,width=1600):string {
  try { const u=new URL(src); if(u.hostname==="res.cloudinary.com"&&u.pathname.includes("/image/upload/")) {
    u.pathname=u.pathname.replace("/image/upload/",`/image/upload/f_auto,q_auto,c_limit,w_${width}/`);return u.href;
  }}catch{} return src;
}
export const portfolioCategories = ["Conferences", "Seminars", "Summits", "Documentaries", "Weddings", "Concerts"];
export function sortCategories(categories:string[]) { return Array.from(new Set([...portfolioCategories,...categories])); }
export const demoProjects: Project[] = [
  {id:"conference-notes",title:"In the room",category:"Conferences",year:"2026",location:"",description:"",cover:"/images/conference.jpg",images:["/images/conference.jpg"],videos:[],published:true,position:0,demo:true},
  {id:"summit-notes",title:"Shared perspectives",category:"Summits",year:"2026",location:"",description:"",cover:"/images/conference.jpg",images:["/images/conference.jpg"],videos:[],published:true,position:1,demo:true},
  {id:"documentary-notes",title:"People & places",category:"Documentaries",year:"2026",location:"",description:"",cover:"/images/portrait2.jpg",images:["/images/portrait2.jpg","/images/landscape.jpg"],videos:[],published:true,position:2,demo:true},
  { id: "the-way-we-love", title: "The way we love", category: "Weddings", year: "2026", location: "A wedding story", description: "The quiet anticipation. The first look. The joy that fills a room. A collection of little moments, held together by a very big feeling.", cover: "/images/wedding.jpg", images: ["/images/wedding.jpg", "/images/wedding2.jpg", "/images/wedding3.jpg"], videos: [], published: true, position: 3, demo: true },
  { id: "in-her-own-light", title: "In her own light", category: "Portraits", year: "2026", location: "A portrait study", description: "An exploration of light, expression and the simple beauty of being yourself. Nothing to perform. Everything to feel.", cover: "/images/portrait.jpg", images: ["/images/portrait.jpg", "/images/fashion.jpg"], videos: [], published: true, position: 4, demo: true },
  { id: "after-the-sun-goes-down", title: "After the sun goes down", category: "Concerts", year: "2026", location: "Music & gatherings", description: "A room full of energy. A shared rhythm. A few hours that become a lasting memory. An event story, from the first arrival to the last song.", cover: "/images/event.jpg", images: ["/images/event.jpg", "/images/event2.jpg"], videos: [], published: true, position: 5, demo: true },
  { id: "a-little-closer", title: "A little closer", category: "Weddings", year: "2025", location: "Together, always", description: "Some stories are best told quietly. The hands that find each other, the glances across a room, and the day that becomes the beginning.", cover: "/images/wedding2.jpg", images: ["/images/wedding2.jpg", "/images/wedding3.jpg", "/images/wedding.jpg"], videos: [], published: true, position: 6, demo: true },
  { id: "the-art-of-being", title: "The art of being", category: "Portraits", year: "2025", location: "People & personality", description: "A slower look at the people in front of the lens. A portrait collection about presence, personality and the stories we carry.", cover: "/images/portrait2.jpg", images: ["/images/portrait2.jpg", "/images/fashion.jpg"], videos: [], published: true, position: 7, demo: true },
  { id: "somewhere-in-between", title: "Somewhere in between", category: "Films", year: "2026", location: "A moving picture", description: "A space for stories in motion. This concept uses a clearly labelled playback sample; replace it with the photographer’s own YouTube or Vimeo film in the studio.", cover: "/images/landscape.jpg", images: ["/images/landscape.jpg"], videos: ["https://www.youtube.com/watch?v=aqz-KE-bpKQ"], filmPreviews:{"https://www.youtube.com/watch?v=aqz-KE-bpKQ":"/videos/sample-preview.mp4"}, published: true, position: 8, demo: true },
];
// Accept official embed code as input, but persist only its validated URL.
export function normalizeVideoInput(value:string):string {
  const input=value.trim();
  const source=input.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]
    ||input.match(/<blockquote\b[^>]*\bdata-instgrm-permalink\s*=\s*["']([^"']+)["']/i)?.[1];
  return (source||input).replace(/&amp;/g,"&");
}
export type VideoDetails={provider:"youtube"|"vimeo"|"linkedin"|"instagram"|"drive";url:string;src:string|null};
export function driveVideoUrl(value:string):string|null {
  try{
    const u=new URL(normalizeVideoInput(value));
    if(u.protocol!=="https:"||u.hostname!=="drive.google.com"||u.username||u.password||u.port)return null;
    const id=u.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]{10,120})(?:\/(?:view|preview|edit))?\/?$/)?.[1]
      ||(/^\/(?:open|uc)$/.test(u.pathname)?u.searchParams.get("id"):null);
    if(!id||!/^[a-zA-Z0-9_-]{10,120}$/.test(id))return null;
    const key=u.searchParams.get("resourcekey");
    if(key&&!/^[a-zA-Z0-9_-]{1,200}$/.test(key))return null;
    return `https://drive.google.com/file/d/${id}/preview${key?`?resourcekey=${encodeURIComponent(key)}`:""}`;
  }catch{return null;}
}
export function videoDetails(value:string):VideoDetails|null {
  try {
    const input=normalizeVideoInput(value),u=new URL(input);
    if(u.protocol!=="https:"||u.username||u.password||u.port)return null;
    const host=u.hostname.replace(/^www\./,"");
    if(host==="drive.google.com"){
      const src=driveVideoUrl(input);return src?{provider:"drive",url:src,src}:null;
    }
    if(host==="instagram.com") {
      const match=u.pathname.match(/^\/(p|reel|tv)\/([a-zA-Z0-9_-]{3,100})\/?$/);
      return match?{provider:"instagram",url:`https://www.instagram.com/${match[1]}/${match[2]}/`,src:null}:null;
    }
    const src=embedUrl(input);
    if(!src)return null;
    return {provider:host==="linkedin.com"?"linkedin":host.includes("vimeo")?"vimeo":"youtube",url:input,src};
  }catch{return null;}
}
export function embedUrl(value: string): string | null {
  try {
    const u = new URL(value); if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    const host = u.hostname.replace(/^www\./, "");
    if(host==="drive.google.com")return driveVideoUrl(value);
    if (["youtu.be","youtube.com","youtube-nocookie.com"].includes(host)) {
      const id = host === "youtu.be" ? u.pathname.slice(1).split("/")[0] : u.searchParams.get("v") || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
      return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    }
    if (host === "linkedin.com") {
      if(!/^\/embed\/feed\/update\/urn:li:(?:activity|share|ugcPost):\d{6,30}\/?$/.test(u.pathname))return null;
      u.hostname="www.linkedin.com";u.hash="";return u.href;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.match(/(?:^|\/)(\d+)(?:\/|$)/)?.[1]; if (!id) return null;
      const hash = u.searchParams.get("h") || u.pathname.match(/\/\d+\/([a-zA-Z0-9]+)$/)?.[1];
      return `https://player.vimeo.com/video/${id}${hash ? `?h=${encodeURIComponent(hash)}` : ""}`;
    }
  } catch {} return null;
}

export function isPreviewClip(value:unknown):value is string {
  if(typeof value!=="string"||value.length>3000)return false;
  if(value==="/videos/sample-preview.mp4"||value==="/videos/showreel-preview.mp4"||value==="/videos/nsitf-preview.mp4"||value==="/videos/asw-preview.mp4"||value==="/videos/payf-preview.mp4"||value==="/videos/wedding-preview.mp4"||value==="/videos/voices-from-the-halls-6-preview.mp4")return true;
  try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&/\.(mp4|webm)$/i.test(u.pathname);}catch{return false;}
}

export function instagramEmbedUrl(value:string):string|null {const media=videoDetails(value);return media?.provider==="instagram"?`${media.url}embed/?cr=1&v=14`:null;}
