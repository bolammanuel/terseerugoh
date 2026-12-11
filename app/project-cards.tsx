"use client";
import {Play} from "lucide-react";
import {optimizedImage,type ProjectCardData} from "../lib/portfolio-data";
import HoverPreview from "./hover-preview";
import ProjectPoster from "./project-poster";

export default function ProjectCards({projects}:{projects:ProjectCardData[]}){
  return <div className="project-grid compact-projects">{projects.map((project,i)=><article className={`project-card reveal ${i%2?"offset":""}`} key={project.id} style={{"--delay":`${(i%2)*100}ms`} as React.CSSProperties}>
    <a className="project-open" href={`/work/${encodeURIComponent(project.id)}`} aria-label={`Explore ${project.title}`}>
      <div className="project-image">
        <ProjectPoster cover={project.cover} videoUrl={project.filmUrl} alt={project.title}/>
        {project.filmCount>0&&<HoverPreview src={project.previewClip}/>}
        <div className="compact-card-shade"/>
        <div className="compact-card-caption">
          <div className="compact-card-details"><span>{project.category}</span>{project.year&&<span>{project.year}</span>}</div>
          <h3>{project.title}</h3>
        </div>
        {project.filmCount>0&&<span className="compact-film-icon" aria-label="Includes film"><Play size={16} fill="currentColor"/></span>}
      </div>
    </a>
  </article>)}</div>;
}
