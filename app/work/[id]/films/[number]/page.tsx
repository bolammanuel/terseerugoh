import {notFound} from "next/navigation";
import {readPublicProject} from "../../../../../lib/public-portfolio";
import {readSearchConfig} from "../../../../../lib/search-config";
import {filmPath,filmTitle,pageMetadata,videoGraph} from "../../../../../lib/seo";
import PortfolioShell from "../../../../portfolio-shell";
import VideoEmbed from "../../../../video-embed";
import StructuredData from "../../../../structured-data";
export const dynamic="force-dynamic";
type Props={params:Promise<{id:string;number:string}>};
async function readFilm(params:Props["params"]){
  const {id,number}=await params;
  if(!/^[1-9]\d?$/.test(number))return null;
  const data=await readPublicProject(id),index=Number(number)-1;
  return data&&data.project.videos[index]?{...data,index}:null;
}
export async function generateMetadata({params}:Props){
  const data=await readFilm(params);
  if(!data)return {title:"Film unavailable",robots:{index:false,follow:true},alternates:{canonical:null},openGraph:{images:[]},twitter:{images:[]}};
  const {project,settings,index}=data,info=project.filmAccessibility?.[project.videos[index]];
  return pageMetadata(settings,readSearchConfig(),{title:`${filmTitle(project,index)} | ${settings.name}`,description:`Watch ${filmTitle(project,index)} by ${settings.name}. Part of the ${project.category.toLowerCase()} portfolio.`,path:filmPath(project.id,index+1),indexable:!project.demo,image:info?.thumbnailUrl||project.cover||undefined});
}
// A real single-film watch page is also the no-JavaScript/new-tab destination of the modal's link.
export default async function FilmPage({params}:Props){
  const data=await readFilm(params);if(!data)notFound();
  const {project,settings,index}=data,url=project.videos[index],title=filmTitle(project,index),info=project.filmAccessibility?.[url];
  return <PortfolioShell settings={settings} page="work"><StructuredData data={videoGraph(project,index,readSearchConfig())}/>
    <article className="project-detail film-watch"><a className="back-to-work" href={`/work/${project.id}`}>{project.title}</a>
      <header className="project-heading"><h1>{title}<span className="gold">.</span></h1>{info?.uploadDate&&<time className="film-upload-date" dateTime={info.uploadDate}>{info.uploadDate}</time>}</header>
      <div className="project-film"><VideoEmbed url={url} title={title} immediate/></div>
      {info?.transcript&&<details className="film-transcript"><summary>Transcript</summary><div>{info.transcript}</div></details>}
      {info?.audioDescriptionUrl&&<a className="contact-button" href={info.audioDescriptionUrl}>Audio-described version</a>}
      {project.demo&&<p className="cinema-demo">Sample film{url.includes("aqz-KE-bpKQ")&&<> · <a href="https://peach.blender.org/" target="_blank" rel="noreferrer">© Blender Foundation</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a></>}</p>}
    </article>
  </PortfolioShell>;
}
