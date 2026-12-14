import {notFound} from "next/navigation";
import {readPublicProject} from "../../../lib/public-portfolio";
import ProjectDetail from "./project-detail";
import {projectMetadata,projectGraph} from "../../../lib/seo";
import {readSearchConfig} from "../../../lib/search-config";
import StructuredData from "../../structured-data";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
  const data=await readPublicProject((await params).id);
  return data?projectMetadata(data.project,data.settings,readSearchConfig()):{title:"Project unavailable",robots:{index:false,follow:true},alternates:{canonical:null},openGraph:{images:[]},twitter:{images:[]}};
}
export default async function ProjectPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const data=await readPublicProject(id);
  if(!data)notFound();
  return <><StructuredData data={projectGraph(data.project,data.settings,readSearchConfig())}/><ProjectDetail key={data.project.id} {...data}/></>;
}
