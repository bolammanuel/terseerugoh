import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,statSync} from 'node:fs';

const reel=JSON.parse(readFileSync('data/client-showreel.json','utf8'));
const journal=JSON.parse(readFileSync('drizzle/meta/_journal.json','utf8'));
const update=JSON.parse(readFileSync('data/client-preview-update.json','utf8'));
const migration=update.statements.join(';')+';';
const sqlite=new DatabaseSync(':memory:');
for(const entry of journal.entries.filter(entry=>entry.idx<6))sqlite.exec(readFileSync(`drizzle/${entry.tag}.sql`,'utf8'));

const base={domain:reel.domain,showreelUrl:reel.url,showreelPreview:'',showreelEnabled:false,showreelCover:'/images/custom-cover.jpg',email:'keep@example.test',showreelAccessibility:{transcript:'Keep the approved transcript.'}};
const custom='https://media.example.test/owner-preview.mp4';
for(const profile of [base,{...base,showreelPreview:reel.replacesPreview},{...base,showreelPreview:custom},{...base,showreelUrl:'https://vimeo.com/123456789'},{...base,domain:'other.example'}]){
  sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(update.key);
  sqlite.prepare("INSERT OR REPLACE INTO studio_settings (key,value) VALUES ('profile',?)").run(JSON.stringify(profile));
  sqlite.exec(migration);
  const saved=JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value);
  const shouldUpdate=profile.domain===reel.domain&&profile.showreelUrl===reel.url&&['',reel.replacesPreview].includes(profile.showreelPreview);
  assert.deepEqual(saved,{...profile,showreelPreview:shouldUpdate?reel.preview:profile.showreelPreview});
}

sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(base));
const add=sqlite.prepare('INSERT OR REPLACE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
for(const [id,url,previews,expected] of [
  ['nsitf-film',reel.url,{},reel.preview],
  ['nsitf-film',reel.url,{[reel.url]:custom},custom],
  ['nsitf-film','https://vimeo.com/123456789',{},undefined],
  ['another-project',reel.url,{},undefined],
]){
  sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(update.key);
  sqlite.exec('DELETE FROM projects');
  add.run(id,'Keep this title','Conferences','','','','/images/keep.jpg','[]',JSON.stringify([url]),JSON.stringify(previews),1,0,0,'{}');
  sqlite.exec(migration);
  const project=sqlite.prepare('SELECT * FROM projects WHERE id=?').get(id);
  assert.equal(JSON.parse(project.film_previews)[reel.url],expected);
  assert.equal(project.title,'Keep this title');
  assert.equal(project.cover,'/images/keep.jpg');
  assert.deepEqual(JSON.parse(project.videos),[url]);
}
// A completed upgrade must not undo a later owner-selected clip or reset.
const later={...base,showreelPreview:custom};
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(later));
sqlite.exec(migration);
assert.deepEqual(JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value),later);
const cleared={...base,showreelPreview:''};
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(cleared));
sqlite.exec(migration);
assert.deepEqual(JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value),cleared);
const films=JSON.parse(readFileSync('data/client-film-previews.json','utf8'));
for(const film of films.previews){
 const install=()=>sqlite.exec(film.statements.join(';')+';');
 const read=()=>JSON.parse(sqlite.prepare('SELECT film_previews FROM projects WHERE id=?').get(film.projectId).film_previews);
 const reset=(profile=base,url=film.filmUrl,previews={})=>{
  sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(film.key);
  sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(profile));
  sqlite.exec('DELETE FROM projects');
  add.run(film.projectId,'Keep this title','Conferences','','','','/images/keep.jpg','[]',JSON.stringify([url]),JSON.stringify(previews),1,0,0,'{}');
 };
 reset(base,film.filmUrl,{'https://vimeo.com/123456789':custom});install();
 assert.deepEqual(read(),{'https://vimeo.com/123456789':custom,[film.filmUrl]:film.preview});
 const project=sqlite.prepare('SELECT * FROM projects WHERE id=?').get(film.projectId);
 assert.equal(project.title,'Keep this title');assert.equal(project.cover,'/images/keep.jpg');
 assert.deepEqual(JSON.parse(project.videos),[film.filmUrl]);
 if(film.poster){
  reset();sqlite.prepare('UPDATE projects SET cover=? WHERE id=?').run('',film.projectId);install();
  assert.equal(sqlite.prepare('SELECT cover FROM projects WHERE id=?').get(film.projectId).cover,film.poster);
  sqlite.prepare('UPDATE projects SET cover=? WHERE id=?').run('',film.projectId);install();
  assert.equal(sqlite.prepare('SELECT cover FROM projects WHERE id=?').get(film.projectId).cover,'','Keep a later owner-cleared cover.');
 }
 reset(base,film.filmUrl,{[film.filmUrl]:custom});install();
 assert.equal(read()[film.filmUrl],custom,'Keep an existing owner-selected clip.');
 sqlite.prepare('UPDATE projects SET film_previews=? WHERE id=?').run('{}',film.projectId);install();
 assert.deepEqual(read(),{},'Do not restore a clip that the owner cleared after installation.');
 reset(base,'https://vimeo.com/123456789');install();
 assert.deepEqual(read(),{});assert.equal(sqlite.prepare('SELECT 1 FROM studio_settings WHERE key=?').get(film.key),undefined);
 // A read before the matching full film is imported must not consume the update.
 sqlite.prepare('UPDATE projects SET videos=? WHERE id=?').run(JSON.stringify([film.filmUrl]),film.projectId);install();
 assert.equal(read()[film.filmUrl],film.preview);
 reset({...base,domain:'other.example'});install();assert.deepEqual(read(),{});
 reset();sqlite.prepare('UPDATE projects SET id=? WHERE id=?').run('another-project',film.projectId);install();
 assert.deepEqual(JSON.parse(sqlite.prepare("SELECT film_previews FROM projects WHERE id='another-project'").get().film_previews),{});
}
const contact=JSON.parse(readFileSync('data/client-contact-update.json','utf8'));
const installContact=()=>sqlite.exec(contact.statements.join(';')+';');
for(const profile of [{...base,emailSecondary:''},{...base},{...base,emailSecondary:custom},{...base,domain:'another.example',emailSecondary:''}]){
 sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(contact.key);
 sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(profile));
 installContact();
 const saved=JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value);
 const expected=profile.domain===contact.domain&&!profile.emailSecondary?{...profile,emailSecondary:contact.email}:profile;
 assert.deepEqual(saved,expected,'Only the missing personal email is updated; all other settings remain intact.');
}
sqlite.prepare('DELETE FROM studio_settings WHERE key=?').run(contact.key);
sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify({...base,emailSecondary:''}));installContact();
for(const emailSecondary of ['changed@example.test','']){
 const later={...base,emailSecondary};
 sqlite.prepare("UPDATE studio_settings SET value=? WHERE key='profile'").run(JSON.stringify(later));installContact();
 assert.deepEqual(JSON.parse(sqlite.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value),later,'Preserve a later owner replacement or removal.');
}
sqlite.close();

for(const preview of [reel.preview,...films.previews.map(film=>film.preview)]){
const clip=readFileSync('public'+preview);
assert.ok(statSync('public'+preview).size<5*1024*1024,'Keep each preview below 5 MiB.');
assert.equal(clip.toString('ascii',4,8),'ftyp');
const boxes=[];
for(let offset=0;offset+8<=clip.length;){
  const size=clip.readUInt32BE(offset),type=clip.toString('ascii',offset+4,offset+8);
  assert.ok(size>=8&&offset+size<=clip.length,'Valid MP4 box boundaries');
  boxes.push(type);offset+=size;
}
assert.ok(boxes.indexOf('moov')>=0&&boxes.indexOf('moov')<boxes.indexOf('mdat'),'Streaming metadata precedes video data.');
}
console.log('PASS: NSITF preview upgrade preserves owner edits, custom covers, disabled showreels, film identity and unrelated projects; bundled MP4 stays within budget with fast-start metadata.');
console.log('PASS: all supplied clips, including the reconfirmed PAYF excerpt and new documentary preview, install only for their matching client films, survive an early read before import, preserve owner changes, and stay within the streaming asset budget.');
console.log('PASS: the personal contact email installs once for this client, preserves all other settings and respects later owner changes.');
