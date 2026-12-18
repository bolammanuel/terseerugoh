import {readPublicCatalog,readPublicWorkIndex} from "../../lib/public-portfolio";
import WorkIndex from "./work-index";
import {readSearchConfig} from "../../lib/search-config";
import {pageMetadata,workPath,categorySearchTitle} from "../../lib/seo";
export const dynamic="force-dynamic";
export async function generateMetadata({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams,category=typeof params.category==="string"&&params.category!=="Films"?params.category:"";
  const data=await readPublicCatalog({category,page:typeof params.page==="string"?Number(params.page):1});
  const label=data.categories.includes(category)?categorySearchTitle(category):"The work",suffix=data.page>1?` — Page ${data.page}`:"";
  return pageMetadata(data.settings,readSearchConfig(),{title:`${label} | ${data.settings.name}${suffix}`,description:category&&data.categories.includes(category)?`${category} photography and film by ${data.settings.name}. Explore project galleries, films and event coverage.${data.page>1?` Page ${data.page}.`:""}`:`Explore photography and film by ${data.settings.name}: conferences, summits, documentaries, weddings and concerts.${data.page>1?` Page ${data.page}.`:""}`,path:workPath(data.category,data.page),indexable:data.projects.some(p=>!p.demo),image:"/images/terseer-ugoh-headshot.jpg",personImage:true});
}
export default async function WorkPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const category=typeof params.category==="string"?params.category:"";
  const page=typeof params.page==="string"?Number(params.page):1;
  // The public page groups all media by event category. Old format links no
  // longer apply an invisible filter after the format controls were removed.
  const data=await readPublicWorkIndex({category:category==="Films"?"":category,page});
  return <WorkIndex {...data}/>;
}
