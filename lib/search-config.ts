import {env} from "cloudflare:workers";
import {searchConfig} from "./seo";
// Public indexing is an explicit release setting, independent of the admin's intended domain field.
export function readSearchConfig(){return searchConfig(env);}
