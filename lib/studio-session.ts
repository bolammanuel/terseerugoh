import {headers} from "next/headers";
import {db,HttpError} from "./studio-security";
import {tokenHash,studioToken} from "./studio-password";

const ttl=8*60*60;
export type StudioAccount={key:string;username:string;password_hash:string;updated_at:number};
export function readStudioAccount(){return db().prepare("SELECT key,username,password_hash,updated_at FROM studio_credentials WHERE key='client'").first<StudioAccount>();}
function isLocalHost(host:string){return /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);}
function cookieName(host:string){return isLocalHost(host)?"portfolio-studio-local":"__Host-portfolio-studio";}
export function sessionCookie(request:Request,token:string,maxAge=ttl){
  const url=new URL(request.url),local=isLocalHost(url.host);
  if(url.protocol!=="https:"&&!local)throw new HttpError(400,"Use HTTPS to sign in.");
  return `${cookieName(url.host)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${local&&url.protocol==="http:"?"":"; Secure"}`;
}
async function requestToken(request?:Request){
  const h=request?.headers||await headers();
  const host=request?new URL(request.url).host:(h.get("host")||"");
  const name=cookieName(host);
  const value=(h.get("cookie")||"").split(";").map(part=>part.trim()).find(part=>part.startsWith(name+"="))?.slice(name.length+1)||"";
  return /^[a-f0-9]{64}$/.test(value)?value:null;
}
export async function readStudioSession(request?:Request){
  const token=await requestToken(request);if(!token)return null;
  const row=await db().prepare("SELECT studio_credentials.username FROM studio_sessions JOIN studio_credentials ON studio_credentials.key=studio_sessions.account_key WHERE token_hash=? AND expires_at>?").bind(tokenHash(token),Date.now()).first<{username:string}>();
  return row?{userId:"studio-client",displayName:row.username,authMethod:"password" as const}:null;
}
export async function createStudioSession(request:Request){
  const token=studioToken(),cookie=sessionCookie(request,token);
  await db().batch([
    db().prepare("DELETE FROM studio_sessions WHERE expires_at<=?").bind(Date.now()),
    db().prepare("INSERT INTO studio_sessions (token_hash,account_key,expires_at) VALUES (?,'client',?)").bind(tokenHash(token),Date.now()+ttl*1000),
  ]);
  return cookie;
}
export async function endStudioSession(request:Request){const token=await requestToken(request);if(token)await db().prepare("DELETE FROM studio_sessions WHERE token_hash=?").bind(tokenHash(token)).run();return sessionCookie(request,"",0);}
export async function reserveStudioAttempt(request:Request){
  const now=Date.now(),until=now+900000;
  // The shared account limit also covers deployments without a trusted client-IP header.
  const ip=request.headers.get("cf-connecting-ip")||"unknown";
  const entries:[string,number][]=[["account",20],["ip:"+tokenHash(ip),8]];
  for(const [key,limit] of entries){
    await db().prepare("INSERT INTO studio_login_limits (key,attempts,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN reset_at<=? THEN 1 ELSE attempts+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END").bind(key,until,now,now).run();
    const row=await db().prepare("SELECT attempts FROM studio_login_limits WHERE key=?").bind(key).first<{attempts:number}>();
    if((row?.attempts||0)>limit)throw new HttpError(429,"Too many sign-in attempts. Please try again in 15 minutes.");
  }
  await db().prepare("DELETE FROM studio_login_limits WHERE reset_at<?").bind(now).run();
}
