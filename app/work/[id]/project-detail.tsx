"use client";
import {useRef,useState,type KeyboardEvent} from "react";
import {Plus,Film,Images} from "lucide-react";
import {optimizedImage,type Project,type ProjectCardData,type StudioSettings} from "../../../lib/portfolio-data";
import PortfolioShell,{useReveal} from "../../portfolio-shell";
import PhotoReviewNotice from "../../photo-review-notice";
import ProjectCards from "../../project-cards";
import FilmPlayer from "../../film-player";
import ProjectBack from "../../project-back";
import ProjectViewer from "../../project-viewer";

import {photoDescription} from "../../../lib/media-accessibility";
import {filmPath,filmTitle} from "../../../lib/seo";

type ProjectMedia="films"|"photos";

function ProjectFilm({project,url,index}:{project:Project;url:string;index:number}){
  return <div className="project-film-item"><FilmPlayer url={url} title={filmTitle(project,index)} watchHref={filmPath(project.id,index+1)} defer cover={project.cover} accessibility={project.filmAccessibility?.[url]}/></div>;
}

export default function ProjectDetail({project,related,settings,initialMedia,photoReview=false}:{project:Project;related:ProjectCardData[];settings:StudioSettings;initialMedia?:ProjectMedia;photoReview?:boolean}){
  const [photo,setPhoto]=useState<number|null>(null);
  const [photoLimit,setPhotoLimit]=useState(12),[filmLimit,setFilmLimit]=useState(3);
  const photos=project.images,hasPhotos=photos.length>0,hasFilms=project.videos.length>0;
  const [activeMedia,setActiveMedia]=useState<ProjectMedia>(initialMedia==="photos"&&hasPhotos?"photos":hasFilms?"films":"photos");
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
    {photoReview&&<PhotoReviewNotice/>}
    <article className="project-detail">
      <ProjectBack fallback={photoReview?"/work?preview=photos":project.category==="Films"?"/work":`/work?category=${encodeURIComponent(project.category)}`}/>
      <header className="project-heading"><h1>{project.title}<span className="gold">.</span></h1>{(project.location||project.year)&&<div className="project-byline">{project.location&&<span>{project.location}</span>}{project.year&&<span>{project.year}</span>}</div>}</header>
      {hasBoth&&<div className="project-media-switch" role="tablist" aria-label="Project media">
        {mediaTypes.map(type=><button key={type} ref={node=>{tabs.current[type]=node;}} type="button" role="tab" id={`${mediaId}-${type}-tab`} aria-controls={`${mediaId}-${type}-panel`} aria-selected={activeMedia===type} tabIndex={activeMedia===type?0:-1} onClick={()=>setActiveMedia(type)} onKeyDown={navigateMedia}>
          {type==="films"?<Film size={17} aria-hidden="true"/>:<Images size={17} aria-hidden="true"/>}
          {type==="films"?"Films":"Photos"}<span className="project-media-count">({type==="films"?project.videos.length:photos.length})</span>
        </button>)}
      </div>}
      {hasFilms&&<section className="project-media-panel event-films" id={`${mediaId}-films-panel`} role={hasBoth?"tabpanel":"region"} aria-labelledby={hasBoth?`${mediaId}-films-tab`:undefined} aria-label={hasBoth?undefined:`Films from ${project.title}`} hidden={activeMedia!=="films"} tabIndex={hasBoth?0:undefined}>
        {activeMedia==="films"&&<>
          <div className="event-film-grid">{project.videos.slice(0,filmLimit).map((url,i)=><ProjectFilm key={url+i} project={project} url={url} index={i}/>)}</div>
          {project.videos.length>filmLimit&&<div className="detail-load-more"><button className="contact-button" onClick={()=>setFilmLimit(n=>n+3)}>More films</button></div>}
        </>}
      </section>}
      {hasPhotos&&<section className="project-media-panel detail-photographs" id={`${mediaId}-photos-panel`} role={hasBoth?"tabpanel":"region"} aria-labelledby={hasBoth?`${mediaId}-photos-tab`:undefined} aria-label={hasBoth?undefined:`Photos from ${project.title}`} hidden={activeMedia!=="photos"} tabIndex={hasBoth?0:undefined}>
        <>
          <div className="detail-photo-grid">{photos.slice(0,photoLimit).map((src,i)=><button className="detail-photo" key={src+i} onClick={()=>setPhoto(i)} aria-label={`Open photograph ${i+1}: ${photoDescription(project,src,i)}`}><img src={optimizedImage(src,1200)} alt={photoDescription(project,src,i)} loading={activeMedia==="photos"&&i<2?"eager":"lazy"}/><span><Plus size={23}/></span></button>)}</div>
          {photos.length>photoLimit&&<div className="detail-load-more"><span>{Math.min(photoLimit,photos.length)} / {photos.length}</span><button className="contact-button" onClick={()=>setPhotoLimit(n=>n+12)}>More photos</button></div>}
        </>
      </section>}
    </article>
    {related.length>0&&<section className="work-section more-work" aria-labelledby="more-work-heading"><div className="work-intro"><div><h2 id="more-work-heading">More <em>work.</em></h2></div><a className="text-link" href={photoReview?"/work?preview=photos":"/work"}>View all projects</a></div><ProjectCards projects={related} preferPhotos={photoReview} photoReview={photoReview}/></section>}
    {photo!==null&&<ProjectViewer project={project} initialIndex={photo} onClose={()=>setPhoto(null)}/>}
  </PortfolioShell>;
}
