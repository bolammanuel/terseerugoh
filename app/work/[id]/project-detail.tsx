"use client";
import {useRef,useState,type CSSProperties,type KeyboardEvent} from "react";
import {Plus,Play,Film,Images} from "lucide-react";
import {optimizedImage,type Project,type ProjectCardData,type StudioSettings} from "../../../lib/portfolio-data";
import PortfolioShell,{useReveal} from "../../portfolio-shell";
import ProjectCards from "../../project-cards";
import VideoModal from "../../video-modal";
import HoverPreview from "../../hover-preview";
import ProjectViewer from "../../project-viewer";
import ProjectPoster from "../../project-poster";

import {photoDescription} from "../../../lib/media-accessibility";
import {filmPath} from "../../../lib/seo";
import {useVideoAspect} from "../../use-video-aspect";

type ProjectMedia="films"|"photos";

function ProjectFilm({project,url,index,onOpen}:{project:Project;url:string;index:number;onOpen:()=>void}){
  const aspect=useVideoAspect(url);
  return <a className="event-film project-image" style={{aspectRatio:aspect,"--film-aspect":aspect} as CSSProperties} href={filmPath(project.id,index+1)} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();onOpen();}}} aria-label={`Play ${project.title}${project.videos.length>1?` — film ${index+1}`:""}`}>
    <ProjectPoster cover={index===0?project.cover:undefined} videoUrl={url} fallbackCover={project.cover} width={1200}/>
    <HoverPreview src={project.filmPreviews?.[url]}/>
    <span className="event-film-play"><Play size={25} fill="currentColor"/></span>
    {project.videos.length>1&&<span className="event-film-number">Film {index+1}</span>}
  </a>;
}

export default function ProjectDetail({project,related,settings}:{project:Project;related:ProjectCardData[];settings:StudioSettings}){
  const [photo,setPhoto]=useState<number|null>(null),[film,setFilm]=useState<number|null>(null);
  const [photoLimit,setPhotoLimit]=useState(12),[filmLimit,setFilmLimit]=useState(3);
  const photos=project.images,hasPhotos=photos.length>0,hasFilms=project.videos.length>0;
  const [activeMedia,setActiveMedia]=useState<ProjectMedia>(hasFilms?"films":"photos");
  const tabs=useRef<Record<ProjectMedia,HTMLButtonElement|null>>({films:null,photos:null});
  const hasBoth=hasFilms&&hasPhotos;
  const mediaTypes:ProjectMedia[]=[...(hasFilms?["films" as const]:[]),...(hasPhotos?["photos" as const]:[])];
  const mediaId=`project-${project.id}`;
  useReveal(`${project.id}-${activeMedia}-${photoLimit}-${filmLimit}`);

  function navigateMedia(event:KeyboardEvent<HTMLButtonElement>){
    const current=mediaTypes.indexOf(activeMedia);
    let next:number;
    if(event.key==="ArrowRight")next=(current+1)%mediaTypes.length;
    else if(event.key==="ArrowLeft")next=(current+mediaTypes.length-1)%mediaTypes.length;
    else if(event.key==="Home")next=0;
    else if(event.key==="End")next=mediaTypes.length-1;
    else return;
    event.preventDefault();
    const type=mediaTypes[next];setActiveMedia(type);tabs.current[type]?.focus();
  }

  return <PortfolioShell settings={settings} page="work">
    <article className="project-detail">
      <header className="project-heading"><h1>{project.title}<span className="gold">.</span></h1>{(project.location||project.year)&&<div className="project-byline">{project.location&&<span>{project.location}</span>}{project.year&&<span>{project.year}</span>}</div>}</header>
      {hasBoth&&<div className="project-media-switch" role="tablist" aria-label="Project media">
        {mediaTypes.map(type=><button key={type} ref={node=>{tabs.current[type]=node;}} type="button" role="tab" id={`${mediaId}-${type}-tab`} aria-controls={`${mediaId}-${type}-panel`} aria-selected={activeMedia===type} tabIndex={activeMedia===type?0:-1} onClick={()=>setActiveMedia(type)} onKeyDown={navigateMedia}>
          {type==="films"?<Film size={17} aria-hidden="true"/>:<Images size={17} aria-hidden="true"/>}
          {type==="films"?"Films":"Photos"}<span className="project-media-count">({type==="films"?project.videos.length:photos.length})</span>
        </button>)}
      </div>}
      {hasFilms&&<section className="project-media-panel event-films" id={`${mediaId}-films-panel`} role={hasBoth?"tabpanel":"region"} aria-labelledby={hasBoth?`${mediaId}-films-tab`:undefined} aria-label={hasBoth?undefined:`Films from ${project.title}`} hidden={activeMedia!=="films"} tabIndex={hasBoth?0:undefined}>
        {activeMedia==="films"&&<>
          <div className="event-film-grid">{project.videos.slice(0,filmLimit).map((url,i)=><ProjectFilm key={url+i} project={project} url={url} index={i} onOpen={()=>setFilm(i)}/>)}</div>
          {project.videos.length>filmLimit&&<div className="detail-load-more"><button className="contact-button" onClick={()=>setFilmLimit(n=>n+3)}>More films</button></div>}
        </>}
      </section>}
      {hasPhotos&&<section className="project-media-panel detail-photographs" id={`${mediaId}-photos-panel`} role={hasBoth?"tabpanel":"region"} aria-labelledby={hasBoth?`${mediaId}-photos-tab`:undefined} aria-label={hasBoth?undefined:`Photos from ${project.title}`} hidden={activeMedia!=="photos"} tabIndex={hasBoth?0:undefined}>
        <>
          <div className="detail-photo-grid">{photos.slice(0,photoLimit).map((src,i)=><button className="detail-photo" key={src+i} onClick={()=>setPhoto(i)} aria-label={`Open photograph ${i+1}: ${photoDescription(project,src,i)}`}><img src={optimizedImage(src,1200)} alt={photoDescription(project,src,i)} loading={!hasFilms&&i<2?"eager":"lazy"}/><span><Plus size={23}/></span></button>)}</div>
          {photos.length>photoLimit&&<div className="detail-load-more"><span>{Math.min(photoLimit,photos.length)} / {photos.length}</span><button className="contact-button" onClick={()=>setPhotoLimit(n=>n+12)}>More photos</button></div>}
        </>
      </section>}
    </article>
    {related.length>0&&<section className="work-section more-work" aria-labelledby="more-work-heading"><div className="work-intro"><div><h2 id="more-work-heading">More <em>work.</em></h2></div><a className="text-link" href="/work">View all projects</a></div><ProjectCards projects={related}/></section>}
    {photo!==null&&<ProjectViewer project={project} initialIndex={photo} onClose={()=>setPhoto(null)}/>}
    {film!==null&&<VideoModal url={project.videos[film]} title={project.videos.length>1?`${project.title} — film ${film+1}`:project.title} demo={project.demo} accessibility={project.filmAccessibility?.[project.videos[film]]} onClose={()=>setFilm(null)}/>}
  </PortfolioShell>;
}
