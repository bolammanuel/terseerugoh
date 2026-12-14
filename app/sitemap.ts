import {readSearchConfig} from "../lib/search-config";
import {readSearchProjects} from "../lib/public-portfolio";
import {searchSitemap} from "../lib/seo";
export const dynamic="force-dynamic";
export default async function sitemap(){const config=readSearchConfig();return searchSitemap(config,config.indexing?await readSearchProjects():[]);}
