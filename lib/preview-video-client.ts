import {driveVideoUrl} from "./portfolio-data";
import {previewFileError,preparedPreview,previewStorageError,type PreviewVideoSignature,type PreviewVideoResult} from "./preview-video";

async function previewRequest<T>(body:unknown,signal:AbortSignal,fetcher:typeof fetch){
  const response=await fetcher('/api/studio/preview-video',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body),signal});
  let data:T&{error?:string};
  try{data=await response.json() as T&{error?:string};}catch{throw new Error('The preview service is unavailable. Please refresh and try again.');}
  if(!response.ok)throw new Error(data.error||'The preview could not be added.');
  return data;
}
export function importPreviewLink(driveUrl:string,signal:AbortSignal,fetcher:typeof fetch=fetch){
  if(!driveVideoUrl(driveUrl))return Promise.reject(new Error('Paste the preview clip’s Google Drive sharing link.'));
  return previewRequest<PreviewVideoResult>({action:'import-drive',driveUrl},signal,fetcher);
}

export async function uploadPreviewFile(file:File,signal:AbortSignal,onProgress:(percent:number)=>void,fetcher:typeof fetch=fetch,xhrFactory=()=>new XMLHttpRequest()):Promise<PreviewVideoResult>{
  const invalid=previewFileError(file);if(invalid)throw new Error(invalid);
  const signed=await previewRequest<PreviewVideoSignature>({action:'signature'},signal,fetcher);
  if(signal.aborted)throw new DOMException('Cancelled','AbortError');
  const body=new FormData();body.append('file',file);body.append('api_key',signed.apiKey);body.append('signature',signed.signature);
  for(const [key,value] of Object.entries(signed.parameters))body.append(key,value);
  return new Promise((resolve,reject)=>{
    const xhr=xhrFactory();
    const cleanup=()=>signal.removeEventListener('abort',cancel);
    const cancel=()=>xhr.abort();
    xhr.open('POST',`https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/video/upload`);
    xhr.timeout=300_000;
    xhr.upload.onprogress=event=>{if(event.lengthComputable)onProgress(Math.min(100,Math.round(event.loaded/event.total*100)));};
    xhr.onload=()=>{
      cleanup();
      if(xhr.status<200||xhr.status>=300){reject(new Error(previewStorageError(xhr.status)));return;}
      try{resolve(preparedPreview(JSON.parse(xhr.responseText),signed.cloudName,`${signed.parameters.folder}/${signed.parameters.public_id}`));}
      catch(error){reject(error instanceof Error?error:new Error('The preview could not be prepared.'));}
    };
    xhr.onerror=()=>{cleanup();reject(new Error('The upload was interrupted. Check your connection and try again.'));};
    xhr.ontimeout=()=>{cleanup();reject(new Error('The upload took too long. Try a smaller clip or a faster connection.'));};
    xhr.onabort=()=>{cleanup();reject(new DOMException('Cancelled','AbortError'));};
    signal.addEventListener('abort',cancel,{once:true});xhr.send(body);
  });
}
