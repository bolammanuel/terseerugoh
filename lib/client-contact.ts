import update from "../data/client-contact-update.json";

// One-time content update; later studio edits take precedence.
export async function refreshClientContact(database:D1Database,settings:Record<string,string>):Promise<void>{
  if(settings[update.key]||JSON.parse(settings.profile||"{}")?.domain!==update.domain)return;
  await database.batch(update.statements.map(sql=>database.prepare(sql)));
  settings.profile=(await database.prepare("SELECT value FROM studio_settings WHERE key='profile'").first<{value:string}>())?.value||settings.profile;
}
