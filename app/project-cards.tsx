"use client";
import {Play} from "lucide-react";
import {optimizedImage,type ProjectCardData} from "../lib/portfolio-data";
import HoverPreview from "./hover-preview";
import ProjectPoster from "./project-poster";

export default function ProjectCards({projects,headingLevel=3,animate=true}:{projects:ProjectCardData[];headingLevel?:2|3;animate?:boolean}){
  const Heading=headingLevel===2?"h2":"h3";
  return <div className="project-grid compact-projects">{projects.map((project,i)=><article className={`project-card ${animate?"reveal":""} ${i%2?"offset":""}`} key={project.id} style={animate?{"--delay":`${(i%2)*100}ms`} as React.CSSProperties:undefined}>
    <a className="project-open" href={`/work/${encodeURIComponent(project.id)}`}>
      <div className="project-image">
        <ProjectPoster cover={project.cover} videoUrl={project.filmUrl} alt=""/>
        {project.filmCount>0&&<HoverPreview src={project.previewClip}/>}
        <div className="compact-card-shade"/>
        <div className="compact-card-caption">
          <div className="compact-card-details"><span>{project.category}</span>{project.year&&<span>{project.year}</span>}</div>
          <Heading>{project.title}</Heading>
        </div>
        {project.filmCount>0&&<span className="compact-film-icon" aria-hidden="true"><Play size={16} fill="currentColor"/></span>}
        {project.filmCount>0&&<span className="sr-only">Includes film</span>}
      </div>
    </a>
  </article>)}</div>;
}
