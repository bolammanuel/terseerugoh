import reel from "../data/client-showreel.json";

// Upgrade only this client's unchanged starter reel. Later studio edits win.
export function clientShowreelProfile(raw:string):string {
  let profile:Record<string,unknown>;try{profile=JSON.parse(raw);}catch{return raw;}
  if(!profile||profile.domain!==reel.domain||profile.showreelUrl!==reel.replacesUrl)return raw;
  if(profile.showreelPreview&&profile.showreelPreview!==reel.replacesPreview)return raw;
  return JSON.stringify({...profile,showreelUrl:reel.url,showreelCover:profile.showreelCover||reel.cover,showreelPreview:"",showreelEnabled:true,showreelAccessibility:{}});
}

export async function refreshClientShowreel(database:D1Database,raw:string):Promise<string>{
  const next=clientShowreelProfile(raw);if(next===raw)return raw;
  // Compare the original value so a simultaneous edit cannot be overwritten.
  const updated=await database.prepare("UPDATE studio_settings SET value=? WHERE key='profile' AND value=?").bind(next,raw).run();
  if(updated.meta?.changes)return next;
  return (await database.prepare("SELECT value FROM studio_settings WHERE key='profile'").first<{value:string}>())?.value||raw;
}
