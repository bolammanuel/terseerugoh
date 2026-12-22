"use client";
import {Play,Images} from "lucide-react";
import {type ProjectCardData} from "../lib/portfolio-data";
import {projectCardHref} from "../lib/photo-story";
import HoverPreview from "./hover-preview";
import PhotoStoryPreview from "./photo-story-preview";
import ProjectPoster from "./project-poster";

export default function ProjectCards({projects,headingLevel=3,animate=true,preferPhotos=false,photoReview=false}:{projects:ProjectCardData[];headingLevel?:2|3;animate?:boolean;preferPhotos?:boolean;photoReview?:boolean}){
  const Heading=headingLevel===2?"h2":"h3";
  return <div className="project-grid compact-projects">{projects.map((project,i)=>{
    const photos=project.photoCount>0&&(preferPhotos||!project.previewClip);
    return <article className={`project-card ${animate?"reveal":""} ${i%2?"offset":""}`} key={project.id} style={animate?{"--delay":`${(i%2)*100}ms`} as React.CSSProperties:undefined}>
      <a className="project-open" href={projectCardHref(project.id,photos,photoReview)}>
        <div className="project-image">
          <ProjectPoster cover={photos?(project.previewImages?.[0]||project.cover):project.cover} videoUrl={photos?undefined:project.filmUrl} alt=""/>
          {photos?<PhotoStoryPreview images={project.previewImages}/>:project.filmCount>0&&<HoverPreview src={project.previewClip}/>}
          <div className="compact-card-shade"/>
          <div className="compact-card-caption"><div className="compact-card-details"><span>{project.category}</span>{project.year&&<span>{project.year}</span>}</div><Heading>{project.title}</Heading></div>
          {(photos||project.filmCount>0)&&<span className="compact-film-icon" aria-hidden="true">{photos?<Images size={17}/>:<Play size={16} fill="currentColor"/>}</span>}
          {(photos||project.filmCount>0)&&<span className="sr-only">{photos?"Includes photographs":"Includes film"}</span>}
        </div>
      </a>
    </article>;
  })}</div>;
}
