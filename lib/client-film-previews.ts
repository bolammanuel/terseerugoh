import update from "../data/client-film-previews.json";

// Install each supplied excerpt once, independently of schema migrations.
// A missing/replaced project remains eligible when its matching film is added.
// Existing clips and later studio edits always take precedence.
export async function refreshClientFilmPreviews(database:D1Database,settings:Record<string,string>):Promise<void>{
  if(JSON.parse(settings.profile||"{}")?.domain!==update.domain)return;
  const pending=update.previews.filter(preview=>!settings[preview.key]);
  if(pending.length)await database.batch(pending.flatMap(preview=>preview.statements.map(sql=>database.prepare(sql))));
}
