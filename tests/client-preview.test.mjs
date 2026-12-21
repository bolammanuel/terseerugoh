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
sqlite.close();

const clip=readFileSync('public'+reel.preview);
assert.ok(statSync('public'+reel.preview).size<5*1024*1024,'Keep the preview below the agreed 5 MB budget.');
assert.equal(clip.toString('ascii',4,8),'ftyp');
const boxes=[];
for(let offset=0;offset+8<=clip.length;){
  const size=clip.readUInt32BE(offset),type=clip.toString('ascii',offset+4,offset+8);
  assert.ok(size>=8&&offset+size<=clip.length,'Valid MP4 box boundaries');
  boxes.push(type);offset+=size;
}
assert.ok(boxes.indexOf('moov')>=0&&boxes.indexOf('moov')<boxes.indexOf('mdat'),'Streaming metadata precedes video data.');
console.log('PASS: NSITF preview upgrade preserves owner edits, custom covers, disabled showreels, film identity and unrelated projects; bundled MP4 stays within budget with fast-start metadata.');
