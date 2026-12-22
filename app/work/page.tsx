import {readPublicCatalog,readPublicWorkIndex} from "../../lib/public-portfolio";
import WorkIndex from "./work-index";
import {photoReviewCards,requirePhotoReviewOwner} from "../../lib/photo-review";
import {readPublicSettings} from "../../lib/public-portfolio";
import {publicWorkFilters,matchesWorkFilter} from "../../lib/work-filters";
import {readSearchConfig} from "../../lib/search-config";
import {pageMetadata,workPath,categorySearchTitle} from "../../lib/seo";
export const dynamic="force-dynamic";
export async function generateMetadata({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  if((await searchParams).preview==="photos")return {title:"Photo-story preview",robots:{index:false,follow:false},alternates:{canonical:null}};
  const params=await searchParams,category=typeof params.category==="string"&&params.category!=="Films"?params.category:"";
  const data=await readPublicCatalog({category,page:typeof params.page==="string"?Number(params.page):1});
  const label=data.categories.includes(category)?categorySearchTitle(category):"The work",suffix=data.page>1?` — Page ${data.page}`:"";
  return pageMetadata(data.settings,readSearchConfig(),{title:`${label} | ${data.settings.name}${suffix}`,description:category&&data.categories.includes(category)?`${category} photography and film by ${data.settings.name}. Explore project galleries, films and event coverage.${data.page>1?` Page ${data.page}.`:""}`:`Explore photography and film by ${data.settings.name}: conferences, summits, documentaries, weddings and concerts.${data.page>1?` Page ${data.page}.`:""}`,path:workPath(data.category,data.page),indexable:data.projects.some(p=>!p.demo),image:"/images/terseer-ugoh-headshot.jpg",personImage:true});
}
export default async function WorkPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const params=await searchParams;
  if(params.preview==="photos"){
    await requirePhotoReviewOwner();
    const category=typeof params.category==="string"?params.category:"",projects=photoReviewCards.filter(p=>matchesWorkFilter(p,category));
    return <WorkIndex settings={await readPublicSettings()} projects={projects} allProjects={photoReviewCards} categories={publicWorkFilters(photoReviewCards.map(p=>p.category))} category={category} page={1} pageSize={8} photoReview/>;
  }
  const category=typeof params.category==="string"?params.category:"";
  const page=typeof params.page==="string"?Number(params.page):1;
  // The public page groups all media by event category. Old format links no
  // longer apply an invisible filter after the format controls were removed.
  const data=await readPublicWorkIndex({category:category==="Films"?"":category,page});
  return <WorkIndex {...data}/>;
}
