import vinext from 'vinext';
import {defineConfig} from 'vite';
import {configureLocalEnvironment} from './scripts/local-env.mjs';

export default defineConfig(async()=>{
  configureLocalEnvironment();
  const {cloudflare}=await import('@cloudflare/vite-plugin');
  const forwardedHost=process.env.CODESPACE_NAME&&process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    ?`${process.env.CODESPACE_NAME}-5173.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`:undefined;
  return {
    define:{'import.meta.env.VITE_OFFLINE_PRESENTATION':JSON.stringify(process.env.PORTFOLIO_OFFLINE_DEMO==='true'?'true':'false')},
    server:{
      host:'0.0.0.0',port:5173,strictPort:true,
      allowedHosts:forwardedHost?[forwardedHost]:[],
      ...(process.env.CODEX_SANDBOX==='seatbelt'?{watch:{useFsEvents:false,usePolling:true}}:{}),
    },
    plugins:[vinext(),cloudflare({configPath:process.env.PORTFOLIO_DEPLOY_TARGET==='production'?'wrangler.production.jsonc':'wrangler.jsonc',remoteBindings:false,
      viteEnvironment:{name:'rsc',childEnvironments:['ssr']},inspectorPort:false,
    })],
  };
});
