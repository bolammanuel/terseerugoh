import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import {searchConfig} from "../lib/seo";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const response=await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    const path=new URL(request.url).pathname;
    if(path==="/admin"||path.startsWith("/admin/")||path==="/api/studio"||path.startsWith("/api/studio/")){
      const result=new Response(response.body,response);
      result.headers.set("Cache-Control","private, no-store");
      result.headers.set("X-Robots-Tag","noindex, nofollow");
      result.headers.set("Vary",[result.headers.get("Vary"),"Cookie"].filter(Boolean).join(", "));
      return result;
    }
    const config=searchConfig(env),url=new URL(request.url);
    if(!config.indexing||url.origin!==config.origin||url.searchParams.has("preview")||path.startsWith("/api/")||response.status>=400){
      const result=new Response(response.body,response);result.headers.set("X-Robots-Tag","noindex, follow");return result;
    }
    return response;
  },
};

export default worker;
