import {env} from "cloudflare:workers";

export class HttpError extends Error {
  constructor(public status:number,message:string){super(message);}
}
export function db(){
  if(!env.DB)throw new HttpError(503,"The portfolio database is not connected.");
  return env.DB;
}
export function checkStudioOrigin(request:Request,required=false){
  if(["GET","HEAD"].includes(request.method))return;
  const origin=request.headers.get("origin");
  if((required||origin)&&origin!==new URL(request.url).origin)throw new HttpError(403,"Please use the studio on this site.");
  if(request.headers.get("sec-fetch-site")==="cross-site")throw new HttpError(403,"Cross-site changes are not allowed.");
}
export async function smallJson(request:Request):Promise<Record<string,unknown>>{
  if(!request.headers.get("content-type")?.startsWith("application/json"))throw new HttpError(415,"Use the sign-in form to continue.");
  const reader=request.body?.getReader();if(!reader)throw new HttpError(400,"Complete the form to continue.");
  const chunks:Uint8Array[]=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();throw new HttpError(413,"The form is too large.");}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  try{const data=JSON.parse(new TextDecoder().decode(bytes));if(!data||typeof data!=="object"||Array.isArray(data))throw new Error();return data;}
  catch{throw new HttpError(400,"Check the form and try again.");}
}
export function authResponse(data:unknown,status=200,cookie?:string){
  const headers=new Headers({"Cache-Control":"private, no-store","Pragma":"no-cache","X-Content-Type-Options":"nosniff"});
  if(cookie)headers.set("Set-Cookie",cookie);
  if(status===429)headers.set("Retry-After","900");
  return Response.json(data,{status,headers});
}
export function authError(error:unknown){return authResponse({error:error instanceof HttpError?error.message:"Unable to complete sign-in. Please try again."},error instanceof HttpError?error.status:500);}
