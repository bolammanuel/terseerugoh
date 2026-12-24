import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {build} from 'esbuild';

const update=JSON.parse(readFileSync('data/client-film-updates.json','utf8'));
const [payf,documentary]=update.updates;
const migrations=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8')).entries;
const bundle=await build({stdin:{contents:"export * from './lib/client-film-updates.ts'; export * from './lib/presentation.ts';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
const {refreshClientFilmUpdates,offlineFilm}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
function database(domain=update.domain,initialized=true){
 const sql=new DatabaseSync(':memory:');
 for(const migration of migrations)sql.exec(readFileSync(`drizzle/${migration.tag}.sql`,'utf8'));
 sql.exec('DELETE FROM projects; DELETE FROM studio_settings;');
 sql.prepare("INSERT INTO studio_settings VALUES ('profile',?)").run(JSON.stringify({domain,bio:'Keep the submitted biography.'}));
 if(initialized)sql.exec("INSERT INTO studio_settings VALUES ('initialized','true')");
 const settings=()=>Object.fromEntries(sql.prepare('SELECT key,value FROM studio_settings').all().map(row=>[row.key,row.value]));
 const d1={prepare(statement){return {statement}},async batch(statements){
  sql.exec('SAVEPOINT content_update');
  try{for(const {statement} of statements)sql.prepare(statement).run();sql.exec('RELEASE content_update');}
  catch(error){sql.exec('ROLLBACK TO content_update; RELEASE content_update');throw error;}
 }};
 return {sql,settings,apply:()=>refreshClientFilmUpdates(d1,settings())};
}
function insert(sql,id=payf.projectId,url=payf.replacesUrl){
 sql.prepare('INSERT INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,accessibility,published,position,demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'Owner title','Conferences','Keep description','Keep location','2026','/images/custom.jpg','["/images/wedding.jpg"]',JSON.stringify([url,'https://vimeo.com/123456789']),JSON.stringify({[payf.replacesUrl]:'/videos/payf-preview.mp4','https://vimeo.com/123456789':'https://media.example.test/other.mp4'}),JSON.stringify({imageDescriptions:{'/images/wedding.jpg':'Approved description'},filmAccessibility:{[payf.replacesUrl]:{transcript:'Old cut only'},'https://vimeo.com/123456789':{transcript:'Other film'}}}),1,1,0);
 sql.exec("INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,published,position,demo) VALUES ('wedding','Wedding','Weddings','','','','','[]','[]',1,3,0),('draft','Sample','Portraits','','','','','[]','[]',0,4,1)");
}
const db=database();insert(db.sql);
const before=db.sql.prepare('SELECT * FROM projects WHERE id=?').get(payf.projectId);
await db.apply();
const revised=db.sql.prepare('SELECT * FROM projects WHERE id=?').get(payf.projectId);
assert.equal(revised.title,payf.title);assert.deepEqual(JSON.parse(revised.videos),[payf.filmUrl,'https://vimeo.com/123456789']);
for(const field of ['id','category','description','location','year','cover','images','published','position','demo'])assert.equal(revised[field],before[field]);
assert.deepEqual(JSON.parse(revised.film_previews),{'https://vimeo.com/123456789':'https://media.example.test/other.mp4'});
assert.deepEqual(JSON.parse(revised.accessibility),{imageDescriptions:{'/images/wedding.jpg':'Approved description'},filmAccessibility:{'https://vimeo.com/123456789':{transcript:'Other film'}}});
const doc=db.sql.prepare('SELECT * FROM projects WHERE id=?').get(documentary.projectId);
assert.equal(doc.title,'VOICES FROM THE HALLS 6');assert.equal(doc.category,'Documentaries');assert.equal(doc.year,'');assert.equal(doc.published,1);assert.equal(doc.position,3);assert.equal(doc.film_previews,'{}');
assert.deepEqual(JSON.parse(doc.videos),[documentary.filmUrl]);
assert.equal(db.sql.prepare("SELECT position FROM projects WHERE id='wedding'").get().position,4);
assert.equal(db.sql.prepare("SELECT published FROM projects WHERE id='draft'").get().published,0);
const snapshot=db.sql.prepare('SELECT * FROM projects ORDER BY id').all();await db.apply();assert.deepEqual(db.sql.prepare('SELECT * FROM projects ORDER BY id').all(),snapshot);
db.sql.prepare("UPDATE projects SET title='Later owner title',videos='[]',film_previews='{}' WHERE id=?").run(payf.projectId);
db.sql.prepare('DELETE FROM projects WHERE id=?').run(documentary.projectId);await db.apply();
assert.equal(db.sql.prepare('SELECT title FROM projects WHERE id=?').get(payf.projectId).title,'Later owner title');assert.equal(db.sql.prepare('SELECT * FROM projects WHERE id=?').get(documentary.projectId),undefined);
for(const [domain,initialized] of [['another.example',true],[update.domain,false]]){
 const guarded=database(domain,initialized);insert(guarded.sql);await guarded.apply();assert.equal(guarded.sql.prepare('SELECT title FROM projects WHERE id=?').get(payf.projectId).title,'Owner title');assert.equal(guarded.sql.prepare('SELECT count(*) AS n FROM projects WHERE id=?').get(documentary.projectId).n,0);guarded.sql.close();
}
const late=database();await late.apply();assert.equal(late.settings()[payf.key],undefined);insert(late.sql);await late.apply();assert.equal(late.sql.prepare('SELECT title FROM projects WHERE id=?').get(payf.projectId).title,payf.title);late.sql.close();
const duplicate=database();insert(duplicate.sql,'already-imported-documentary',documentary.filmUrl);await duplicate.apply();assert.equal(duplicate.sql.prepare('SELECT count(*) AS n FROM projects WHERE id=?').get(documentary.projectId).n,0);assert.equal(duplicate.sql.prepare("SELECT position FROM projects WHERE id='wedding'").get().position,3);duplicate.sql.close();
const unrelated=database();insert(unrelated.sql,payf.projectId,'https://vimeo.com/987654321');await unrelated.apply();assert.equal(unrelated.sql.prepare('SELECT title FROM projects WHERE id=?').get(payf.projectId).title,'Owner title');assert.equal(unrelated.settings()[payf.key],undefined);unrelated.sql.close();
for(const film of [payf,documentary])assert.equal(offlineFilm(film.filmUrl).clip,null,'A client original must never fall back to a foreign stock clip.');

// Exercise the actual generated setup SQL against fresh and existing databases.
const prepared=spawnSync(process.execPath,['scripts/setup-local.mjs','--dry-run'],{encoding:'utf8'});assert.equal(prepared.status,0,prepared.stderr);
const setup=readFileSync('.local/local-seed.sql','utf8');
for(const existing of [false,true]){
 const local=database();if(existing)insert(local.sql);
 local.sql.exec(setup);
 assert.equal(local.sql.prepare('SELECT title FROM projects WHERE id=?').get(payf.projectId).title,payf.title);
 assert.equal(local.sql.prepare('SELECT position FROM projects WHERE id=?').get(documentary.projectId).position,3);
 const wedding=existing?'wedding':'aminu-wedding-film';assert.equal(local.sql.prepare('SELECT position FROM projects WHERE id=?').get(wedding).position,4);
 local.sql.prepare('DELETE FROM projects WHERE id=?').run(documentary.projectId);
 local.sql.prepare("UPDATE projects SET title='Keep owner revision' WHERE id=?").run(payf.projectId);
 local.sql.exec(setup);assert.equal(local.sql.prepare('SELECT * FROM projects WHERE id=?').get(documentary.projectId),undefined);assert.equal(local.sql.prepare('SELECT title FROM projects WHERE id=?').get(payf.projectId).title,'Keep owner revision');local.sql.close();
}
db.sql.close();
console.log('PASS: corrected PAYF film and documentary install once in hosted/local data, remove stale previews, preserve unrelated content and later owner edits, avoid duplicate films, and never substitute stock playback offline.');
