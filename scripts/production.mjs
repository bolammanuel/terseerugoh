import {readFileSync,writeFileSync,mkdirSync,rmSync,mkdtempSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomBytes,scryptSync} from 'node:crypto';

const root=fileURLToPath(new URL('../',import.meta.url));
const readJSON=path=>JSON.parse(readFileSync(resolve(root,path),'utf8'));
const sourceConfig='wrangler.production.jsonc';
const config=readJSON(sourceConfig);
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const pending="NOT EXISTS (SELECT 1 FROM studio_settings WHERE key='initialized')";

// Read the existing approved seed without copying its personal profile into a
// new tracked file. The initialized marker is last; later deploys never reseed.
export function productionSeedSQL(){
  const seed=readJSON('data/local-portfolio.json');
  const sql=[`INSERT OR IGNORE INTO studio_settings (key,value) SELECT 'profile',${quote(JSON.stringify(seed.settings))} WHERE ${pending}`];
  for(const p of seed.projects){
    const values=[p.id,p.title,p.category,p.description,p.location,p.year,p.cover,JSON.stringify(p.images),JSON.stringify(p.videos),JSON.stringify(p.filmPreviews||{}),Number(p.published),p.position,Number(p.demo),JSON.stringify({imageDescriptions:p.imageDescriptions||{},filmAccessibility:p.filmAccessibility||{}})];
    sql.push(`INSERT OR IGNORE INTO projects (id,title,category,description,location,year,cover,images,videos,film_previews,published,position,demo,accessibility) SELECT ${values.map(quote).join(',')} WHERE ${pending}`);
  }
  sql.push(`INSERT OR IGNORE INTO studio_settings (key,value) VALUES ('initialized','true')`);
  sql.push(...readJSON('data/client-film-updates.json').updates.flatMap(item=>item.statements));
  for(const file of ['client-preview-update','client-collection-update'])sql.push(...readJSON(`data/${file}.json`).statements);
  sql.push(...readJSON('data/client-film-previews.json').previews.flatMap(item=>item.statements));
  sql.push(...readJSON('data/client-contact-update.json').statements);
  return sql.join(';\n')+';\n';
}

export function initialAccountSQL(username,password){
  if(typeof username!=='string'||!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username))throw new Error('STUDIO_INITIAL_USERNAME must use 3–64 lowercase letters, numbers, dots, underscores or hyphens.');
  if(typeof password!=='string'||password.length<15||password.length>128)throw new Error('Set the build secret STUDIO_INITIAL_PASSWORD to a passphrase of 15–128 characters before the first deployment.');
  const salt=randomBytes(16);
  const hash=`scrypt-v1:${salt.toString('hex')}:${scryptSync(password,salt,32,{N:16384,r:8,p:5,maxmem:32*1024*1024}).toString('hex')}`;
  // Only the initial account can be installed here; never change an existing
  // password, import laptop sessions, or enable the hosted identity proxy.
  return `INSERT OR IGNORE INTO studio_credentials (key,username,password_hash,updated_at) SELECT 'client',${quote(username)},${quote(hash)},${Date.now()} WHERE NOT EXISTS (SELECT 1 FROM studio_credentials WHERE key='client');\n`;
}

export function validateProductionBuild(output){
  const database=output.d1_databases?.find(item=>item.binding==='DB');
  if(output.name!==config.name||output.account_id!==config.account_id||database?.database_id!==config.d1_databases[0].database_id||database?.database_name!==config.d1_databases[0].database_name)throw new Error('The build does not target this production Worker/database. Run npm run build:production first.');
  if(output.vars?.STUDIO_HOSTED_OWNER_ACCESS==='true'||output.vars?.STUDIO_PRIVATE_BOOTSTRAP==='true')throw new Error('Hosted identity-proxy access must stay disabled in standalone production.');
}

function run(args,label,{json=false,inherit=false,env=process.env}={}){
  const result=spawnSync(process.execPath,args,{cwd:root,env:{...env,WRANGLER_SEND_METRICS:'false'},encoding:'utf8',stdio:inherit?'inherit':'pipe',maxBuffer:20*1024*1024});
  if(result.error)throw result.error;
  // SQL files can contain the profile or a salted hash. Never echo their
  // contents, raw Wrangler diagnostics, environment secrets or credentials.
  if(result.status!==0)throw new Error(`${label} failed (exit ${result.status??'unknown'}). Deployment stopped; no later steps were run.`);
  if(!json)return;
  try{return JSON.parse(result.stdout);}catch{throw new Error(`${label} did not return valid JSON. Deployment stopped.`);}
}
const wrangler=resolve(root,'node_modules/wrangler/bin/wrangler.js');
function query(sql){
  const result=run([wrangler,'d1','execute','DB','--remote','--config',sourceConfig,'--command',sql,'--json'],'Production database check',{json:true});
  return result.flatMap(item=>item.results||[])[0];
}
function executePrivateSQL(sql,label){
  const tempRoot=resolve(root,'.local/production');mkdirSync(tempRoot,{recursive:true,mode:0o700});
  const temporary=mkdtempSync(resolve(tempRoot,'setup-'));
  try{
    const file=resolve(temporary,'statements.sql');writeFileSync(file,sql,{mode:0o600});
    run([wrangler,'d1','execute','DB','--remote','--config',sourceConfig,'--file',file],label);
  }finally{rmSync(temporary,{recursive:true,force:true});}
}

export function main(mode){
  if(mode==='build'){
    const cli=readJSON('node_modules/vinext/package.json').bin.vinext;
    const env={...process.env,PORTFOLIO_DEPLOY_TARGET:'production',PORTFOLIO_OFFLINE_DEMO:'false'};
    delete env.STUDIO_INITIAL_PASSWORD;delete env.STUDIO_INITIAL_USERNAME;
    run([resolve(root,'node_modules/vinext',cli),'build'],'Production build',{inherit:true,env});
    validateProductionBuild(readJSON('dist/server/wrangler.json'));
    console.log('Production build verified for the selected Worker and D1 database.');
    return;
  }
  if(mode!=='deploy')throw new Error('Use npm run build:production or npm run deploy:production.');
  // Refuse local/offline/incorrect builds before touching the remote database.
  validateProductionBuild(readJSON('dist/server/wrangler.json'));
  console.log('Applying pending production database migrations…');
  run([wrangler,'d1','migrations','apply','DB','--remote','--config',sourceConfig],'Production migrations');
  const state=query("SELECT (SELECT COUNT(*) FROM studio_settings WHERE key='initialized') AS initialized,(SELECT COUNT(*) FROM projects) AS projects,(SELECT COUNT(*) FROM studio_settings WHERE key='profile') AS profiles,(SELECT COUNT(*) FROM studio_credentials) AS accounts");
  if(!state)throw new Error('Unable to inspect production setup state.');
  const accountSQL=state.accounts?null:initialAccountSQL(process.env.STUDIO_INITIAL_USERNAME||'terseerugoh',process.env.STUDIO_INITIAL_PASSWORD);
  if(!state.initialized){
    if(state.projects||state.profiles||state.accounts)throw new Error('This database already has content but is not initialized. Review it before importing; no portfolio data was overwritten.');
    console.log('Installing the existing portfolio content once…');
    executePrivateSQL(productionSeedSQL(),'Initial portfolio import');
  }
  if(accountSQL){
    executePrivateSQL(accountSQL,'Initial studio account setup');
    console.log('Initial studio account configured. Remove the initial-password build secret after verifying sign-in.');
  }else console.log('Existing portfolio content and studio login preserved.');
  console.log('Deploying the verified production Worker…');
  run([wrangler,'deploy','--config','dist/server/wrangler.json'],'Production Worker deployment',{inherit:true});
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{main(process.argv[2]);}catch(error){console.error(error.message);process.exitCode=1;}
}
