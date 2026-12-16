import {env} from "cloudflare:workers";
import {videoDetails,type VideoDetails} from "./portfolio-data";

const MAX_METADATA_BYTES=1_000_000;
const inFlight=new Map<string,Promise<string|null>>();
const SUCCESS_TTL=6*60*60*1000,FAILURE_TTL=5*60*1000;
export function videoCoverKey(value:string):string|null {
  const media=videoDetails(value);if(!media)return null;
  return `metadata-v2:${media.src||media.url}`;
}
function decodeEntities(value:string){
  return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi,entity=>{
    const named:Record<string,string>={amp:"&",quot:'"',apos:"'",lt:"<",gt:">"};
    const key=entity.slice(1,-1).toLowerCase();if(named[key])return named[key];
    const number=key.startsWith("#x")?parseInt(key.slice(2),16):parseInt(key.slice(1),10);
    return number>0&&number<=0x10ffff?String.fromCodePoint(number):"";
  });
}
export function safeVideoThumbnail(value:unknown,provider:VideoDetails["provider"]):string|null {
  if(typeof value!=="string"||value.length>5000)return null;
  try{
    const u=new URL(decodeEntities(value));if(u.protocol!=="https:"||u.username||u.password||u.port)return null;
    if(provider==="drive"&&u.hostname==="drive.google.com"){
      const id=u.searchParams.get("id");
      return u.pathname==="/thumbnail"&&id&&/^[a-zA-Z0-9_-]{10,120}$/.test(id)?u.href:null;
    }
    const domain={youtube:["ytimg.com"],vimeo:["vimeocdn.com"],instagram:["cdninstagram.com","fbcdn.net"],linkedin:["licdn.com"],drive:["googleusercontent.com"]}[provider];
    return domain.some(host=>u.hostname===host||u.hostname.endsWith(`.${host}`))?u.href:null;
  }catch{return null;}
}
export function openGraphThumbnail(html:string,provider:VideoDetails["provider"]):string|null {
  for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){
    const attrs:Record<string,string>={};
    for(const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[match[1].toLowerCase()]=match[2]??match[3]??match[4];
    if(["og:image","og:image:secure_url","twitter:image"].includes(attrs.property||attrs.name)){
      const image=safeVideoThumbnail(attrs.content,provider);if(image)return image;
    }
  }
  return null;
}
async function boundedText(response:Response){
  if(!response.ok||Number(response.headers.get("content-length")||0)>MAX_METADATA_BYTES||!response.body)throw new Error("No public thumbnail");
  const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,text="";
  try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_METADATA_BYTES)throw new Error("Metadata too large");text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}
  finally{await reader.cancel().catch(()=>{});}
}
// Only official, fixed provider endpoints are fetched. No video files are downloaded.
export async function fetchVideoThumbnail(value:string,fetcher:typeof fetch=fetch):Promise<string|null>{
  const media=videoDetails(value);if(!media)return null;
  if(media.provider==="drive"){
    const source=new URL(media.src!),id=source.pathname.split("/")[3],key=source.searchParams.get("resourcekey");
    return safeVideoThumbnail(`https://drive.google.com/thumbnail?id=${id}&sz=w1200${key?`&resourcekey=${encodeURIComponent(key)}`:""}`,"drive");
  }
  if(media.provider==="youtube"){
    const id=new URL(media.src!).pathname.split("/").at(-1);
    return safeVideoThumbnail(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`,"youtube");
  }
  let endpoint:string;
  if(media.provider==="vimeo"){
    const source=new URL(media.src!),id=source.pathname.split("/").at(-1),hash=source.searchParams.get("h");
    endpoint=`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}${hash?`/${hash}`:""}`)}`;
  }else if(media.provider==="linkedin"){
    endpoint=`https://www.linkedin.com${new URL(media.src!).pathname}?compact=1`;
  }else endpoint=media.url;
  try{
    const response=await fetcher(endpoint,{redirect:"manual",signal:AbortSignal.timeout(8000),headers:{Accept:media.provider==="vimeo"?"application/json":"text/html"}});
    if(!response.ok)console.warn("Video cover metadata unavailable",media.provider,response.status);
    const body=await boundedText(response);
    return media.provider==="vimeo"?safeVideoThumbnail(JSON.parse(body).thumbnail_url,"vimeo"):openGraphThumbnail(body,media.provider);
  }catch(error){console.warn("Video cover retrieval failed",media.provider,error instanceof Error?error.name:"UnknownError");return null;}
}
export async function resolveVideoThumbnail(value:string):Promise<string|null>{
  const key=videoCoverKey(value);if(!key)return null;
  if(videoDetails(value)?.provider==="youtube")return fetchVideoThumbnail(value);
  const running=inFlight.get(key);if(running)return running;
  const task=(async()=>{
    const cached=env.DB?await env.DB.prepare("SELECT thumbnail_url,expires_at FROM video_covers WHERE video_url=?").bind(key).first<{thumbnail_url:string;expires_at:number}>():null;
    if(cached&&cached.expires_at>Date.now())return safeVideoThumbnail(cached.thumbnail_url,videoDetails(value)!.provider);
    const thumbnail=await fetchVideoThumbnail(value);
    if(env.DB)await env.DB.prepare("INSERT INTO video_covers (video_url,thumbnail_url,expires_at) VALUES (?,?,?) ON CONFLICT(video_url) DO UPDATE SET thumbnail_url=excluded.thumbnail_url,expires_at=excluded.expires_at").bind(key,thumbnail||"",Date.now()+(thumbnail?SUCCESS_TTL:FAILURE_TTL)).run();
    return thumbnail;
  })();
  inFlight.set(key,task);try{return await task;}finally{inFlight.delete(key);}
}
