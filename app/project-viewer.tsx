"use client";

import {useState,useEffect,useRef,type TouchEvent} from "react";
import AccessibleDialog from "./accessible-dialog";
import {photoDescription} from "../lib/media-accessibility";
import {X,ChevronLeft,ChevronRight} from "lucide-react";
import {optimizedImage,type Project} from "../lib/portfolio-data";

function PhotoFrame({src,previous,title,index,description}:{src:string;previous:string|null;title:string;index:number;description:string}) {
  const [ready,setReady]=useState(false);
  const image=useRef<HTMLImageElement>(null);
  useEffect(()=>{if(image.current?.complete&&image.current.naturalWidth)setReady(true);},[]);
  return <div className={`viewer-photo-frame ${ready?"is-ready":""}`} aria-busy={!ready}>
    {previous&&<img className="viewer-previous-photo" src={optimizedImage(previous,2000)} alt="" aria-hidden="true"/>}
    <img ref={image} className="viewer-current-photo" src={optimizedImage(src,2000)} alt={description} onLoad={()=>setReady(true)} onError={()=>setReady(true)} draggable={false}/>
  </div>;
}

export default function ProjectViewer({project,onClose,initialIndex}:{project:Project;onClose:()=>void;initialIndex?:number;}) {
  const [mounted,setMounted]=useState(false);
  const [closing,setClosing]=useState(false);
  const [index,setIndex]=useState(initialIndex??0);
  const [previousPhoto,setPreviousPhoto]=useState<string|null>(null);
  const dialog=useRef<HTMLDivElement>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  const closeRef=useRef(onClose);
  const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const closingRef=useRef(false);
  const touchX=useRef<number|null>(null);
  const thumbnails=useRef<HTMLDivElement>(null);
  closeRef.current=onClose;
  const photos=project.images.length?project.images:[project.cover];
  const items=photos;
  const safeIndex=Math.min(index,Math.max(0,items.length-1));
  const activePhoto=photos[safeIndex]||photos[0];

  useEffect(()=>{setMounted(true);},[]);
  useEffect(()=>{setIndex(initialIndex??0);setPreviousPhoto(null);},[project.id,project.category,project.videos.length,project.cover,initialIndex]);
  useEffect(()=>{
    const rail=thumbnails.current;
    const active=rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(!rail||!active)return;
    const left=active.offsetLeft,right=left+active.offsetWidth;
    if(left<rail.scrollLeft||right>rail.scrollLeft+rail.clientWidth){
      rail.scrollTo({left:Math.max(0,left-(rail.clientWidth-active.offsetWidth)/2),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }
  },[mounted,safeIndex,project.id]);

  function requestClose(){
    if(closingRef.current)return;
    closingRef.current=true;setClosing(true);
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeTimer.current=setTimeout(()=>closeRef.current(),reduced?0:240);
  }
  function selectItem(next:number){
    if(closingRef.current||!items.length)return;
    const wrapped=(next+items.length)%items.length;
    if(wrapped===safeIndex)return;
    setPreviousPhoto(activePhoto);
    setIndex(wrapped);
  }

  useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current);},[]);
  function galleryKey(e:React.KeyboardEvent){
    const target=e.target as HTMLElement;
    if(["INPUT","TEXTAREA","SELECT"].includes(target.tagName)||target.isContentEditable)return;
    if(e.key==="ArrowRight"){e.preventDefault();selectItem(safeIndex+1);}
    if(e.key==="ArrowLeft"){e.preventDefault();selectItem(safeIndex-1);}
  }
  function swipeEnd(e:TouchEvent){
    if(touchX.current===null)return;
    const delta=e.changedTouches[0].clientX-touchX.current;touchX.current=null;
    if(Math.abs(delta)>50)selectItem(safeIndex+(delta<0?1:-1));
  }

  if(!mounted)return null;
  return (
    <AccessibleDialog className="viewer-backdrop" labelledBy="viewer-title" state={closing?"closing":"open"} onRequestClose={requestClose} closeOnBackdrop>
      <div className="viewer-dialog" ref={dialog} onKeyDown={galleryKey}>
        <button ref={closeButton} className="viewer-close icon-button" onClick={requestClose} aria-label="Close photographs"><X size={22}/></button>
        <div className="viewer-gallery">
          <div className="viewer-stage" onTouchStart={e=>{touchX.current=e.touches[0].clientX;}} onTouchEnd={swipeEnd}>
            <PhotoFrame key={`${project.id}-${activePhoto}-${safeIndex}`} src={activePhoto} previous={previousPhoto} title={project.title} index={safeIndex} description={photoDescription(project,activePhoto,safeIndex)}/>
          </div>
          <div className="viewer-controls">
            <button onClick={()=>selectItem(safeIndex-1)} disabled={items.length<2||closing} aria-label="Previous photograph"><ChevronLeft size={24}/></button>
            <span aria-live="polite" aria-atomic="true">{safeIndex+1}<span className="viewer-count-divider">/</span>{items.length}</span>
            <button onClick={()=>selectItem(safeIndex+1)} disabled={items.length<2||closing} aria-label="Next photograph"><ChevronRight size={24}/></button>
          </div>
          <div ref={thumbnails} className="viewer-thumbnails" role="group" aria-label="Collection photographs">
            {items.map((src,i)=><button className={i===safeIndex?"selected":""} key={src+i} onClick={()=>selectItem(i)} aria-label={`View photograph ${i+1}`} aria-pressed={i===safeIndex}><img src={optimizedImage(src,180)} alt="" loading="lazy"/></button>)}
          </div>
        </div>
        <h2 id="viewer-title" className="viewer-accessible-title">{project.title}</h2>
      </div>
    </AccessibleDialog>
  );
}
