import type {StudioSettings} from "./portfolio-data";

export function profileDisplayName(name:string){return /^terseer\s*ugoh$/i.test(name.trim())?"Terseer Ugoh":name;}
export function contactHeading(settings:StudioSettings){
  const business=settings.businessName==="DIRECTOR TEE MEDIA"?"Director Tee Media":settings.businessName;
  return [profileDisplayName(settings.name),business].filter(Boolean).join(" | ");
}
export function contactEmails(settings:StudioSettings){return Array.from(new Set([settings.email,settings.emailSecondary].filter(Boolean)));}
export function socialProfiles(settings:StudioSettings){return [
  {url:settings.instagramSecondary,label:"Personal Instagram",kind:"instagram"},
  {url:settings.instagram,label:"Director Tee Media Instagram",kind:"instagram"},
  {url:settings.linkedin,label:"LinkedIn",kind:"linkedin"},
].filter(s=>s.url);}
