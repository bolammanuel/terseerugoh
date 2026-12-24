import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {scryptSync,timingSafeEqual} from 'node:crypto';
import {productionSeedSQL,initialAccountSQL,validateProductionBuild} from '../scripts/production.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const local=read('wrangler.jsonc'),production=read('wrangler.production.jsonc');
assert.equal(local.d1_databases[0].database_id,'00000000-0000-4000-8000-000000000000');
assert.equal(production.account_id,'163ecfa17b672ad44911e9d9e8b6c631');
assert.equal(production.d1_databases[0].database_id,'46db6a22-60cf-4c5a-abb4-343e59770b08');
validateProductionBuild(production);
assert.throws(()=>validateProductionBuild(local),/Run npm run build:production/);
assert.throws(()=>validateProductionBuild({...production,account_id:'another-account'}));
assert.throws(()=>validateProductionBuild({...production,vars:{STUDIO_HOSTED_OWNER_ACCESS:'true'}}));
assert.throws(()=>initialAccountSQL('terseerugoh','too short'),/15–128/);
assert.throws(()=>initialAccountSQL('invalid username','Disposable production test passphrase'),/3–64/);

const db=new DatabaseSync(':memory:');
for(const migration of read('drizzle/meta/_journal.json').entries)db.exec(readFileSync(`drizzle/${migration.tag}.sql`,'utf8'));
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM projects').get().n,0);
db.exec(productionSeedSQL());
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM projects').get().n,14);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM projects WHERE published=1').get().n,5);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM projects WHERE demo=1 AND published=0').get().n,9);
assert.equal(db.prepare("SELECT title FROM projects WHERE id='payf-2026-highlights'").get().title,'PAN AFRICAN YOUTH FORUM 2026');
assert.equal(db.prepare("SELECT category FROM projects WHERE id='voices-from-the-halls-6'").get().category,'Documentaries');
for(const id of ['payf-2026-highlights','voices-from-the-halls-6']){
 const project=db.prepare('SELECT videos,film_previews FROM projects WHERE id=?').get(id);
 const film=read('data/client-film-previews.json').previews.find(p=>p.projectId===id&&JSON.parse(project.videos).includes(p.filmUrl));
 assert.equal(JSON.parse(project.film_previews)[film.filmUrl],film.preview);
}
const settings=JSON.parse(db.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value);
assert.equal(settings.bio,read('data/local-portfolio.json').settings.bio,'The supplied biography is preserved exactly.');
assert.equal(settings.showreelPreview,'/videos/nsitf-preview.mp4');
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM studio_owner').get().n,0);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM studio_credentials').get().n,0);

const password='Disposable production test passphrase 482';
const statement=initialAccountSQL('test-owner',password);assert.ok(!statement.includes(password));db.exec(statement);
const original=db.prepare("SELECT * FROM studio_credentials WHERE key='client'").get();
const [,salt,encoded]=original.password_hash.split(':');
assert.ok(timingSafeEqual(Buffer.from(encoded,'hex'),scryptSync(password,Buffer.from(salt,'hex'),32,{N:16384,r:8,p:5,maxmem:32*1024*1024})));
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM studio_sessions').get().n,0);
db.exec(initialAccountSQL('another-owner','Another disposable production password 912'));
assert.deepEqual(db.prepare("SELECT * FROM studio_credentials WHERE key='client'").get(),original,'Subsequent deploys cannot replace the existing login.');

// Later admin changes and deletions survive repeated deployments/imports.
db.prepare("UPDATE studio_settings SET value=json_set(value,'$.bio','Later approved biography') WHERE key='profile'").run();
db.prepare("UPDATE projects SET title='Later approved title' WHERE id='payf-2026-highlights'").run();
db.exec("DELETE FROM projects WHERE id IN ('asw-recap','voices-from-the-halls-6')");
const before=db.prepare('SELECT * FROM projects ORDER BY id').all();
db.exec(productionSeedSQL());
assert.deepEqual(db.prepare('SELECT * FROM projects ORDER BY id').all(),before);
assert.equal(JSON.parse(db.prepare("SELECT value FROM studio_settings WHERE key='profile'").get().value).bio,'Later approved biography');
assert.deepEqual(db.prepare("SELECT * FROM studio_credentials WHERE key='client'").get(),original);
db.close();
console.log('PASS: separate production/local databases, correct account/build guards, five approved films with drafts private, exact initial biography, idempotent content, salted initial login and preserved later credentials/edits/removals.');
