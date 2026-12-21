import reel from "../data/client-showreel.json";
import previewUpdate from "../data/client-preview-update.json";
import collectionUpdate from "../data/client-collection-update.json";

export const clientPreviewSettingKey=previewUpdate.key;
export const clientCollectionSettingKey=collectionUpdate.key;

// Replace this client's starter reel and its reused hero cover. Other custom media stays intact.
export function clientShowreelProfile(raw:string):string {
  let profile:Record<string,unknown>;try{profile=JSON.parse(raw);}catch{return raw;}
  if(!profile||profile.domain!==reel.domain)return raw;
  const starterCover=!profile.showreelCover||profile.showreelCover===reel.replacesCover;
  // Existing local databases may already have the right film and the old hero cover.
  if(profile.showreelUrl===reel.url)return starterCover?JSON.stringify({...profile,showreelCover:reel.cover}):raw;
  if(profile.showreelUrl!==reel.replacesUrl)return raw;
  if(profile.showreelPreview&&profile.showreelPreview!==reel.replacesPreview)return raw;
  return JSON.stringify({...profile,showreelUrl:reel.url,showreelCover:starterCover?reel.cover:profile.showreelCover,showreelPreview:reel.preview,showreelEnabled:true,showreelAccessibility:{}});
}

export async function refreshClientShowreel(database:D1Database,raw:string,previewInstalled=false,collectionInstalled=false):Promise<string>{
  const next=clientShowreelProfile(raw);
  if(next!==raw){
    // Compare the original value so a simultaneous edit cannot be overwritten.
    await database.prepare("UPDATE studio_settings SET value=? WHERE key='profile' AND value=?").bind(next,raw).run();
    raw=(await database.prepare("SELECT value FROM studio_settings WHERE key='profile'").first<{value:string}>())?.value||raw;
  }
  if(!previewInstalled&&JSON.parse(raw)?.domain===reel.domain){
    // Content upgrade, separate from schema migrations. All changes and its
    // completion marker share one transaction, including simultaneous reads.
    await database.batch(previewUpdate.statements.map(sql=>database.prepare(sql)));
    raw=(await database.prepare("SELECT value FROM studio_settings WHERE key='profile'").first<{value:string}>())?.value||raw;
  }
  if(!collectionInstalled&&JSON.parse(raw)?.domain===reel.domain){
    // Keep starter albums in the studio as drafts while the real films lead.
    await database.batch(collectionUpdate.statements.map(sql=>database.prepare(sql)));
  }
  return raw;
}
