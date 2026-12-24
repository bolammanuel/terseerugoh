import {driveVideoUrl} from "./portfolio-data";
import {HttpError} from "./studio-security";
import {PREVIEW_SOURCE_MAX_BYTES,preparedPreview,previewStorageError,type PreviewVideoSignature} from "./preview-video";

type MediaConfig={cloudName:string;apiKey:string;apiSecret:string};
const FOLDER="stillframe-portfolio/previews";
// Incoming transformations store only the silent, fitted first 15 seconds.
export const PREVIEW_TRANSFORMATION="c_limit,w_1280,h_720/so_0,du_15/ac_none,vc_h264,br_1500k";

export async function previewUploadSignature(config:MediaConfig,timestamp=Math.floor(Date.now()/1000),id=crypto.randomUUID()):Promise<PreviewVideoSignature>{
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(config.cloudName)||!config.apiKey||!config.apiSecret)throw new HttpError(503,"Connect Cloudinary to add preview videos.");
  const parameters:Record<string,string>={folder:FOLDER,public_id:id,overwrite:"false",format:"mp4",allowed_formats:"mp4,webm,mov",transformation:PREVIEW_TRANSFORMATION,timestamp:String(timestamp)};
  const serialized=Object.keys(parameters).sort().map(key=>`${key}=${parameters[key]}`).join('&');
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(serialized+config.apiSecret));
  const signature=Array.from(new Uint8Array(digest)).map(byte=>byte.toString(16).padStart(2,'0')).join('');
  return {cloudName:config.cloudName,apiKey:config.apiKey,parameters,signature};
}

function googleDownloadUrl(value:string){
  try{
    const url=new URL(value);
    const host=url.hostname;
    return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&(host==='drive.google.com'||host==='drive.usercontent.google.com'||host.endsWith('.googleusercontent.com'))?url:null;
  }catch{return null;}
}
const driveUnavailable=()=>new HttpError(422,"Drive could not provide that clip. Choose ‘Anyone with the link’, or upload the file from your device.");

async function smallResponseText(response:Response,limit=120_000){
  if(!response.body)return '';
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,text='';
  try{
    for(;;){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>limit)throw driveUnavailable();text+=decoder.decode(next.value,{stream:true});}
    return text+decoder.decode();
  }finally{await reader.cancel().catch(()=>{});}
}

function confirmationLink(html:string,id:string,resourceKey:string|null){
  const form=html.match(/<form\b[^>]*\bid=["']download-form["'][^>]*>([\s\S]*?)<\/form>/i)?.[1];
  if(!form)return null;
  const fields:Record<string,string>={};
  for(const input of form.match(/<input\b[^>]*>/gi)||[]){
    const name=input.match(/\bname=["']([^"']+)["']/i)?.[1],value=input.match(/\bvalue=["']([^"']*)["']/i)?.[1];
    if(name&&value!==undefined&&['id','export','confirm','uuid'].includes(name))fields[name]=value.replaceAll('&amp;','&');
  }
  if(fields.id!==id||fields.export!=='download'||!fields.confirm||!/^[a-zA-Z0-9_-]{1,200}$/.test(fields.confirm)||fields.uuid&&!/^[a-zA-Z0-9_-]{1,200}$/.test(fields.uuid))return null;
  const target=new URL('https://drive.usercontent.google.com/download');
  for(const [key,value] of Object.entries(fields))target.searchParams.set(key,value);
  if(resourceKey)target.searchParams.set('resourcekey',resourceKey);
  return target.href;
}

// Resolve public Drive downloads only. Never follow a supplied arbitrary URL,
// a sign-in page, or a redirect outside Google's download hosts.
export async function resolveDrivePreview(value:string,fetcher:typeof fetch=fetch,signal?:AbortSignal){
  const normalized=driveVideoUrl(value);if(!normalized)throw new HttpError(400,"Paste the preview clip’s Google Drive sharing link.");
  const source=new URL(normalized),id=source.pathname.split('/')[3],resourceKey=source.searchParams.get('resourcekey');
  const first=new URL('https://drive.google.com/uc');first.searchParams.set('export','download');first.searchParams.set('id',id);if(resourceKey)first.searchParams.set('resourcekey',resourceKey);
  let current=first.href,publicDownload=first.href;
  for(let attempt=0;attempt<6;attempt++){
    const safe=googleDownloadUrl(current);if(!safe)throw driveUnavailable();
    const response=await fetcher(safe.href,{redirect:'manual',headers:{Range:'bytes=0-0'},signal});
    if([301,302,303,307,308].includes(response.status)){
      const location=response.headers.get('location');await response.body?.cancel();
      if(!location)throw driveUnavailable();current=new URL(location,current).href;
      if(new URL(current).hostname==='drive.usercontent.google.com')publicDownload=current;
      continue;
    }
    if(!response.ok){await response.body?.cancel();throw driveUnavailable();}
    const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()||'';
    if(type.startsWith('video/')||['application/octet-stream','application/binary','application/x-octet-stream'].includes(type)){
      const total=response.status===206?response.headers.get('content-range')?.match(/\/(\d+)$/)?.[1]:response.headers.get('content-length');
      await response.body?.cancel();
      if(!total||!/^\d+$/.test(total)||Number(total)<=0)throw driveUnavailable();
      if(Number(total)>PREVIEW_SOURCE_MAX_BYTES)throw new HttpError(413,"Use a preview clip smaller than 50 MB. Export a short excerpt, then try again.");
      // Cloudinary follows the public URL itself, rather than receiving a
      // temporary Google CDN token resolved for this Worker's connection.
      return publicDownload;
    }
    if(type==='text/html'){
      const next=confirmationLink(await smallResponseText(response),id,resourceKey);if(next){current=next;publicDownload=next;continue;}
    }else await response.body?.cancel();
    throw driveUnavailable();
  }
  throw driveUnavailable();
}

export async function importDrivePreview(value:string,config:MediaConfig,fetcher:typeof fetch=fetch,signal?:AbortSignal){
  const file=await resolveDrivePreview(value,fetcher,signal);
  const signed=await previewUploadSignature(config);
  const body=new URLSearchParams({...signed.parameters,file,api_key:signed.apiKey,signature:signed.signature});
  const response=await fetcher(`https://api.cloudinary.com/v1_1/${signed.cloudName}/video/upload`,{method:'POST',body,signal,redirect:'manual'});
  if(!response.ok){await response.body?.cancel();throw new HttpError(502,previewStorageError(response.status,true));}
  let data:unknown;
  try{data=JSON.parse(await smallResponseText(response));}catch{throw new HttpError(502,"The preview could not be prepared. Upload the clip from your device instead.");}
  try{return preparedPreview(data,config.cloudName,`${signed.parameters.folder}/${signed.parameters.public_id}`);}
  catch(error){throw new HttpError(502,error instanceof Error?error.message:"The preview could not be prepared.");}
}
