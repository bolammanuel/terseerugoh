import {notFound} from "next/navigation";
import {readPublicProject} from "../../../lib/public-portfolio";
import ProjectDetail from "./project-detail";
import {projectMetadata,projectGraph} from "../../../lib/seo";
import {readSearchConfig} from "../../../lib/search-config";
import StructuredData from "../../structured-data";
import {photoReviewCards,photoReviewProjects,requirePhotoReviewOwner} from "../../../lib/photo-review";
import {readPublicSettings} from "../../../lib/public-portfolio";
export const dynamic="force-dynamic";
export async function generateMetadata({params,searchParams}:{params:Promise<{id:string}>;searchParams?:Promise<Record<string,string|string[]|undefined>>}){
  if((await searchParams)?.preview==="photos")return {title:"Photo-story preview",robots:{index:false,follow:false},alternates:{canonical:null}};
  const data=await readPublicProject((await params).id);
  return data?projectMetadata(data.project,data.settings,readSearchConfig()):{title:"Project unavailable",robots:{index:false,follow:true},alternates:{canonical:null},openGraph:{images:[]},twitter:{images:[]}};
}
export default async function ProjectPage({params,searchParams}:{params:Promise<{id:string}>;searchParams?:Promise<Record<string,string|string[]|undefined>>}){
  const {id}=await params;
  const query=await searchParams;
  if(query?.preview==="photos"){
    await requirePhotoReviewOwner();
    const project=photoReviewProjects.find(p=>p.id===id);if(!project)notFound();
    return <ProjectDetail key={project.id} project={project} related={photoReviewCards.filter(p=>p.id!==id)} settings={await readPublicSettings()} initialMedia="photos" photoReview/>;
  }
  const data=await readPublicProject(id);
  if(!data)notFound();
  return <><StructuredData data={projectGraph(data.project,data.settings,readSearchConfig())}/><ProjectDetail key={data.project.id} {...data} initialMedia={query?.media==="photos"?"photos":undefined}/></>;
}
