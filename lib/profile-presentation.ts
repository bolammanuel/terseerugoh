import type {StudioSettings} from "./portfolio-data";

export function profileDisplayName(name:string){return /^terseer\s*ugoh$/i.test(name.trim())?"Terseer Ugoh":name;}
export function profileBusinessName(name:string){return /^director\s+tee\s+media$/i.test(name.trim())?"Director Tee Media":name;}
export function contactHeading(settings:StudioSettings){
  const business=profileBusinessName(settings.businessName);
  return [business,profileDisplayName(settings.name)].filter(Boolean).join(" | ");
}
export function contactEmails(settings:StudioSettings){return Array.from(new Set([settings.emailSecondary,settings.email].filter(Boolean)));}
export function socialProfiles(settings:StudioSettings){return [
  {url:settings.instagramSecondary,label:"Terseer Ugoh",kind:"instagram"},
  {url:settings.instagram,label:"Director Tee",kind:"instagram"},
  {url:settings.linkedin,label:"LinkedIn",kind:"linkedin"},
].filter(s=>s.url);}
