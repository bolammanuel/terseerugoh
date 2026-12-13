import {readPublicCatalog,readPublicSettings} from "../../lib/public-portfolio";
import WorkIndex from "./work-index";
export const dynamic="force-dynamic";
export async function generateMetadata(){return {title:`The work — ${(await readPublicSettings()).name}`};}
export default async function WorkPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  const category=typeof params.category==="string"?params.category:"";
  const page=typeof params.page==="string"?Number(params.page):1;
  // The public page groups all media by event category. Old format links no
  // longer apply an invisible filter after the format controls were removed.
  const data=await readPublicCatalog({category:category==="Films"?"":category,page});
  return <WorkIndex {...data}/>;
}
