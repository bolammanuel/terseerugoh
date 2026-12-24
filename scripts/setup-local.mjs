import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomBytes,scryptSync} from 'node:crypto';
import {configureLocalEnvironment,root,state,local} from './local-env.mjs';

configureLocalEnvironment();
const seed=JSON.parse(readFileSync(resolve(root,'data/local-portfolio.json'),'utf8'));
const reel=JSON.parse(readFileSync(resolve(root,'data/client-showreel.json'),'utf8'));
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const filmUpdates=JSON.parse(readFileSync(resolve(root,'data/client-film-updates.json'),'utf8'));
const filmUpdateSQL=filmUpdates.updates.flatMap(update=>update.statements.map(sql=>sql+';'));
const statements=[
  "INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('initialized','true');",
  `INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('profile',${quote(JSON.stringify(seed.settings))});`,
  ...seed.projects.map(p=>{
    const values=[p.id,p.title,p.category,p.description,p.location,p.year,p.cover,
      JSON.stringify(p.images),JSON.stringify(p.videos),JSON.stringify(p.filmPreviews||{}),
      p.published?1:0,p.position,p.demo?1:0,
      JSON.stringify({imageDescriptions:p.imageDescriptions||{},filmAccessibility:p.filmAccessibility||{}})];
    return `INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) VALUES (${values.map(quote).join(',')});`;
  }),
];
// Install approved film records after the unchanged seed, preserving personal data.
statements.push(...filmUpdateSQL);
// Content updates stay outside schema migrations and preserve later studio edits.
statements.push(`UPDATE studio_settings SET value=json_set(value,'$.showreelUrl',${quote(reel.url)},'$.showreelCover',CASE WHEN COALESCE(json_extract(value,'$.showreelCover'),'') IN ('',${quote(reel.replacesCover)}) THEN ${quote(reel.cover)} ELSE json_extract(value,'$.showreelCover') END,'$.showreelPreview',${quote(reel.preview)},'$.showreelEnabled',json('true'),'$.showreelAccessibility',json('{}')) WHERE key='profile' AND json_extract(value,'$.domain')=${quote(reel.domain)} AND json_extract(value,'$.showreelUrl')=${quote(reel.replacesUrl)} AND COALESCE(json_extract(value,'$.showreelPreview'),'') IN ('',${quote(reel.replacesPreview)});`);
statements.push(`UPDATE studio_settings SET value=json_set(value,'$.showreelCover',${quote(reel.cover)}) WHERE key='profile' AND json_extract(value,'$.domain')=${quote(reel.domain)} AND json_extract(value,'$.showreelUrl')=${quote(reel.url)} AND COALESCE(json_extract(value,'$.showreelCover'),'') IN ('',${quote(reel.replacesCover)});`);
const previewUpdate=JSON.parse(readFileSync(resolve(root,'data/client-preview-update.json'),'utf8'));
statements.push(...previewUpdate.statements.map(sql=>sql+';'));
const collectionUpdate=JSON.parse(readFileSync(resolve(root,'data/client-collection-update.json'),'utf8'));
statements.push(...collectionUpdate.statements.map(sql=>sql+';'));
const filmPreviews=JSON.parse(readFileSync(resolve(root,'data/client-film-previews.json'),'utf8'));
statements.push(...filmPreviews.previews.flatMap(preview=>preview.statements.map(sql=>sql+';')));
const contactUpdate=JSON.parse(readFileSync(resolve(root,'data/client-contact-update.json'),'utf8'));
statements.push(...contactUpdate.statements.map(sql=>sql+';'));
const seedPath=resolve(local,'local-seed.sql');
writeFileSync(seedPath,statements.join('\n')+'\n',{mode:0o600});
if(process.argv.includes('--dry-run')){
  console.log('Prepared local seed SQL. No database or admin account was changed.');
  process.exit(0);
}
function wrangler(args,capture=false){
  const result=spawnSync(process.execPath,[resolve(root,'node_modules/wrangler/bin/wrangler.js'),...args,
    '--local','--config',resolve(root,'wrangler.jsonc'),'--persist-to',state],{
      cwd:root,encoding:'utf8',stdio:capture?'pipe':'inherit',maxBuffer:10*1024*1024,
      env:{...process.env,CI:'1'},
  });
  if(result.error)throw result.error;
  if(result.status!==0){if(capture)console.error(result.stderr||result.stdout);process.exit(result.status??1);}
  return result.stdout;
}
wrangler(['d1','migrations','apply','DB'],true);
wrangler(['d1','execute','DB','--file',seedPath],true);
console.log('Local migrations and portfolio content are ready.');
const result=JSON.parse(wrangler(['d1','execute','DB','--command',"SELECT username FROM studio_credentials WHERE key='client'",'--json'],true));
const account=result.flatMap(item=>item.results||[])[0];
const accessPath=resolve(local,'admin-access.txt');
if(!account||process.argv.includes('--reset-admin')){
  const password=randomBytes(18).toString('base64url'),salt=randomBytes(16);
  const hash=`scrypt-v1:${salt.toString('hex')}:${scryptSync(password,salt,32,{N:16384,r:8,p:5,maxmem:32*1024*1024}).toString('hex')}`;
  const username=account?.username||'terseerugoh';
  wrangler(['d1','execute','DB','--command',
    `INSERT INTO studio_credentials (key,username,password_hash,updated_at) VALUES ('client',${quote(username)},${quote(hash)},${Date.now()}) ON CONFLICT(key) DO UPDATE SET username=excluded.username,password_hash=excluded.password_hash,updated_at=excluded.updated_at; DELETE FROM studio_sessions; DELETE FROM studio_login_limits;`],true);
  writeFileSync(accessPath,`LOCAL REVIEW ONLY\nAdmin: http://localhost:5173/admin\nUsername: ${username}\nPassword: ${password}\n\nThis account exists only in your local database. It does not change the hosted portfolio.\n`,{mode:0o600});
  console.log(`Created a local admin login. Open ${accessPath} for the credentials.`);
}else{
  console.log(`Existing local admin account preserved (${account.username}).`);
  console.log(existsSync(accessPath)?`Local credentials: ${accessPath}`:'Use your existing password. Reset only the local login with npm run setup:local -- --reset-admin.');
}
console.log('Local portfolio ready. Your local edits were preserved. Run npm run present for the offline review, or npm run dev to develop.');
