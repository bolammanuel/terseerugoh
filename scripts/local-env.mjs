import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const root=fileURLToPath(new URL('../',import.meta.url));
export const state=resolve(root,'.wrangler/state');
export const local=resolve(root,'.local');
export function configureLocalEnvironment(){
  const logs=resolve(local,'runtime/logs');
  const registry=resolve(local,'runtime/registry');
  mkdirSync(logs,{recursive:true});mkdirSync(registry,{recursive:true});
  process.env.WRANGLER_SEND_METRICS='false';
  process.env.CLOUDFLARE_CF_FETCH_ENABLED='false';
  process.env.WRANGLER_LOG_PATH??=logs;
  process.env.WRANGLER_REGISTRY_PATH??=registry;
  process.env.MINIFLARE_REGISTRY_PATH??=registry;
}
