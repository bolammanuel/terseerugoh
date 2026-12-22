import handler from "vinext/server/fetch-handler";
import {searchConfig} from "../lib/seo";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const response=await handler.fetch(request, env, ctx);
    const url=new URL(request.url),path=url.pathname;
    if(path==="/admin"||path.startsWith("/admin/")||path==="/api/photo-gallery"||path==="/api/studio"||path.startsWith("/api/studio/")||url.searchParams.get("preview")==="photos"){
      const result=new Response(response.body,response);
      result.headers.set("Cache-Control","private, no-store");
      result.headers.set("X-Robots-Tag","noindex, nofollow");
      result.headers.set("Vary",[result.headers.get("Vary"),"Cookie"].filter(Boolean).join(", "));
      return result;
    }
    const config=searchConfig(env);
    if(!config.indexing||url.origin!==config.origin||url.searchParams.has("preview")||path.startsWith("/api/")||response.status>=400){
      const result=new Response(response.body,response);result.headers.set("X-Robots-Tag","noindex, follow");return result;
    }
    return response;
  },
};

export default worker;
