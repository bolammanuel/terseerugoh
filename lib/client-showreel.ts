import reel from "../data/client-showreel.json";

// Upgrade only this client's unchanged starter reel. Later studio edits win.
export function clientShowreelProfile(raw:string):string {
  let profile:Record<string,unknown>;try{profile=JSON.parse(raw);}catch{return raw;}
  if(!profile||profile.domain!==reel.domain)return raw;
  const staleCover=!profile.showreelCover||profile.showreelCover===reel.replacesCover;
  if(profile.showreelUrl===reel.replacesUrl){
    if(profile.showreelPreview&&profile.showreelPreview!==reel.replacesPreview)return raw;
    return JSON.stringify({...profile,showreelUrl:reel.url,showreelCover:staleCover?reel.cover:profile.showreelCover,showreelPreview:"",showreelEnabled:true,showreelAccessibility:{}});
  }
  if(profile.showreelUrl===reel.url&&staleCover&&!profile.showreelPreview&&profile.showreelEnabled!==false)return JSON.stringify({...profile,showreelCover:reel.cover});
  return raw;
}

export async function refreshClientShowreel(database:D1Database,raw:string):Promise<string>{
  const next=clientShowreelProfile(raw);if(next===raw)return raw;
  // Compare the original value so a simultaneous edit cannot be overwritten.
  const updated=await database.prepare("UPDATE studio_settings SET value=? WHERE key='profile' AND value=?").bind(next,raw).run();
  if(updated.meta?.changes)return next;
  return (await database.prepare("SELECT value FROM studio_settings WHERE key='profile'").first<{value:string}>())?.value||raw;
}
