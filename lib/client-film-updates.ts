import update from "../data/client-film-updates.json";

// Client-approved film revisions are content updates, not schema migrations.
// Each update and its completion marker share one transaction. Later studio
// edits/removals are preserved, and missing replacement targets remain eligible.
export async function refreshClientFilmUpdates(database:D1Database,settings:Record<string,string>):Promise<void>{
  if(!settings.initialized||JSON.parse(settings.profile||"{}")?.domain!==update.domain)return;
  const pending=update.updates.filter(item=>!settings[item.key]);
  if(pending.length)await database.batch(pending.flatMap(item=>item.statements.map(sql=>database.prepare(sql))));
}
