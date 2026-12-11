import {notFound} from "next/navigation";
import {readPublicProject} from "../../../lib/public-portfolio";
import ProjectDetail from "./project-detail";
export const dynamic="force-dynamic";
export default async function ProjectPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const data=await readPublicProject(id);
  if(!data)notFound();
  return <ProjectDetail key={data.project.id} {...data}/>;
}
