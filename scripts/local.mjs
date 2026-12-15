import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {configureLocalEnvironment,root,state} from './local-env.mjs';

configureLocalEnvironment();
const [command,...extra]=process.argv.slice(2);
async function run(script,args=[],offline=false){
  const child=spawn(process.execPath,[resolve(root,script),...args],{
    cwd:root,stdio:'inherit',env:{...process.env,...(offline?{PORTFOLIO_OFFLINE_DEMO:'true'}:{})},
  });
  const stop=signal=>child.kill(signal);
  const interrupt=()=>stop('SIGINT'),terminate=()=>stop('SIGTERM');
  process.on('SIGINT',interrupt);process.on('SIGTERM',terminate);
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>resolve(code??(signal?1:0)));});
  process.off('SIGINT',interrupt);process.off('SIGTERM',terminate);
  if(code!==0)process.exit(code);
}
const build=()=>run('node_modules/vinext/dist/cli.js',['build'],true);
async function start(){
  if(!existsSync(resolve(root,'dist/server/wrangler.json')))throw new Error('Build first: npm run build or npm run build:offline.');
  // Forward launcher settings once: duplicate numeric --port values are invalid
  // to Wrangler. Vite's --host corresponds to Wrangler's --ip.
  let ip='0.0.0.0',port='5173';const forwarded=[];
  for(let i=0;i<extra.length;i++){
    const arg=extra[i];
    if(arg==='--host'||arg==='--ip')ip=extra[++i]||ip;
    else if(arg==='--port')port=extra[++i]||port;
    else if(arg.startsWith('--port='))port=arg.slice(7);
    else if(arg.startsWith('--host='))ip=arg.slice(7);
    else if(arg!=='--strictPort')forwarded.push(arg);
  }
  await run('node_modules/wrangler/bin/wrangler.js',['dev','--config','dist/server/wrangler.json','--local','--persist-to',state,'--ip',ip,'--port',port,'--inspector-port','0',...forwarded]);
}
if(command==='dev:offline')await run('node_modules/vite/bin/vite.js',['--host','0.0.0.0','--port','5173','--strictPort',...extra],true);
else if(command==='build:offline')await build();
else if(command==='start')await start();
else if(command==='present'){
  await run('scripts/setup-local.mjs');
  await build();
  await start();
}else throw new Error('Choose dev:offline, build:offline, start or present.');
