"use client";
import {useCallback,useEffect,useRef,useState,type MouseEvent} from "react";
import {Play,Images} from "lucide-react";
import {type ProjectCardData,type PhotoGalleryData} from "../lib/portfolio-data";
import {projectCardHref} from "../lib/photo-story";
import HoverPreview from "./hover-preview";
import PhotoStoryPreview from "./photo-story-preview";
import ProjectPoster from "./project-poster";
import ProjectViewer from "./project-viewer";

export default function ProjectCards({projects,headingLevel=3,animate=true,preferPhotos=false,photoReview=false}:{projects:ProjectCardData[];headingLevel?:2|3;animate?:boolean;preferPhotos?:boolean;photoReview?:boolean}){
  const [selected,setSelected]=useState<ProjectCardData|null>(null),[gallery,setGallery]=useState<PhotoGalleryData|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState("");
  const cache=useRef(new Map<string,Promise<PhotoGalleryData>>()),controllers=useRef(new Set<AbortController>()),selection=useRef(0);
  useEffect(()=>()=>{selection.current++;for(const controller of controllers.current)controller.abort();},[]);
  const loadGallery=useCallback((id:string)=>{
    const url=`/api/photo-gallery?id=${encodeURIComponent(id)}${photoReview?"&preview=photos":""}`;
    const cached=cache.current.get(url);if(cached)return cached;
    const controller=new AbortController();controllers.current.add(controller);
    const pending=fetch(url,{credentials:"same-origin",cache:"no-store",signal:controller.signal}).then(async response=>{
      const value=await response.json() as Partial<PhotoGalleryData> & {error?:string};
      if(!response.ok)throw new Error(value.error||"Unable to load this collection.");
      if(value.id!==id||!Array.isArray(value.images)||!value.images.length)throw new Error("This photo collection is unavailable.");
      return value as PhotoGalleryData;
    }).catch(reason=>{cache.current.delete(url);throw reason;}).finally(()=>controllers.current.delete(controller));
    if(cache.current.size>=12)cache.current.delete(cache.current.keys().next().value!);
    cache.current.set(url,pending);return pending;
  },[photoReview]);
  function openPhotos(project:ProjectCardData){
    const request=++selection.current;setSelected(project);setGallery(null);setLoading(true);setError("");
    void loadGallery(project.id).then(album=>{if(selection.current===request){setGallery(album);setLoading(false);}}).catch(reason=>{if(selection.current===request){setError(reason instanceof Error?reason.message:"Unable to load this collection.");setLoading(false);}});
  }
  function photoClick(event:MouseEvent<HTMLAnchorElement>,project:ProjectCardData){
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();openPhotos(project);
  }
  function closePhotos(){selection.current++;setSelected(null);setGallery(null);setError("");}
  const Heading=headingLevel===2?"h2":"h3";
  return <><div className="project-grid compact-projects">{projects.map((project,i)=>{
    const photos=project.photoCount>0&&(preferPhotos||!project.previewClip);
    return <article className={`project-card ${animate?"reveal":""} ${i%2?"offset":""}`} key={project.id} style={animate?{"--delay":`${(i%2)*100}ms`} as React.CSSProperties:undefined}>
      <a className="project-open" href={projectCardHref(project.id,photos,photoReview)} aria-haspopup={photos?"dialog":undefined} onClick={photos?event=>photoClick(event,project):undefined}>
        <div className="project-image">
          <ProjectPoster cover={photos?(project.previewImages?.[0]||project.cover):project.cover} videoUrl={photos?undefined:project.filmUrl} alt=""/>
          {photos?<PhotoStoryPreview loadGallery={()=>loadGallery(project.id)}/>:project.filmCount>0&&<HoverPreview src={project.previewClip}/>}
          <div className="compact-card-shade"/>
          <div className="compact-card-caption"><div className="compact-card-details"><span>{project.category}</span>{project.year&&<span>{project.year}</span>}</div><Heading>{project.title}</Heading></div>
          {(photos||project.filmCount>0)&&<span className="compact-film-icon" aria-hidden="true">{photos?<Images size={17}/>:<Play size={16} fill="currentColor"/>}</span>}
          {(photos||project.filmCount>0)&&<span className="sr-only">{photos?"Includes photographs":"Includes film"}</span>}
        </div>
      </a>
    </article>;
  })}</div>
    {selected&&<ProjectViewer key={selected.id} project={gallery||{id:selected.id,title:selected.title,category:selected.category,cover:selected.cover,images:[selected.previewImages?.[0]||selected.cover].filter(Boolean)}} loading={loading} loadError={error} onRetry={()=>openPhotos(selected)} autoPlay onClose={closePhotos}/>}
  </>;
}
