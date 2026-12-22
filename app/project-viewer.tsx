"use client";

import {useState,useEffect,useRef,type TouchEvent} from "react";
import AccessibleDialog from "./accessible-dialog";
import SlidingPhoto from "./sliding-photo";
import {photoDescription} from "../lib/media-accessibility";
import {X,ChevronLeft,ChevronRight} from "lucide-react";
import {optimizedImage,type PhotoGalleryData} from "../lib/portfolio-data";

export default function ProjectViewer({project,onClose,initialIndex=0,autoPlay=false,loading=false,loadError="",onRetry}:{project:PhotoGalleryData;onClose:()=>void;initialIndex?:number;autoPlay?:boolean;loading?:boolean;loadError?:string;onRetry?:()=>void}){
  const [mounted,setMounted]=useState(false),[closing,setClosing]=useState(false),[index,setIndex]=useState(initialIndex);
  const [previousPhoto,setPreviousPhoto]=useState<string|null>(null),[direction,setDirection]=useState(1),[ready,setReady]=useState(false),[playing,setPlaying]=useState(autoPlay);
  const [environment,setEnvironment]=useState({checked:false,visible:true});
  const closeRef=useRef(onClose),closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null),closingRef=useRef(false),touchX=useRef<number|null>(null);
  closeRef.current=onClose;
  const photos=project.images.length?project.images:[project.cover].filter(Boolean),safeIndex=Math.min(index,Math.max(0,photos.length-1)),activePhoto=photos[safeIndex];
  useEffect(()=>{setMounted(true);},[]);
  useEffect(()=>{setIndex(initialIndex);setPreviousPhoto(null);setReady(false);},[project.id,initialIndex]);
  useEffect(()=>{
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    function update(){setEnvironment({checked:true,visible:!document.hidden});if(motion.matches||connection?.saveData||document.hidden)setPlaying(false);}
    update();motion.addEventListener("change",update);connection?.addEventListener("change",update);document.addEventListener("visibilitychange",update);
    return()=>{motion.removeEventListener("change",update);connection?.removeEventListener("change",update);document.removeEventListener("visibilitychange",update);};
  },[]);
  function requestClose(){
    if(closingRef.current)return;
    closingRef.current=true;setClosing(true);setPlaying(false);
    closeTimer.current=setTimeout(()=>closeRef.current(),window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:240);
  }
  function selectItem(next:number,manual=true){
    if(closingRef.current||loading||!photos.length)return;
    if(manual)setPlaying(false);
    const wrapped=(next+photos.length)%photos.length;if(wrapped===safeIndex)return;
    setDirection(next>=safeIndex?1:-1);setPreviousPhoto(activePhoto);setReady(false);setIndex(wrapped);
  }
  useEffect(()=>{
    if(!playing||!ready||!environment.checked||!environment.visible||loading||loadError||closing||photos.length<2)return;
    const timer=setTimeout(()=>selectItem(safeIndex+1,false),5000);
    return()=>clearTimeout(timer);
  },[playing,ready,environment,loading,loadError,closing,photos.length,safeIndex,project.id]);
  useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current);},[]);
  function galleryKey(e:React.KeyboardEvent){
    const target=e.target as HTMLElement;
    if(["INPUT","TEXTAREA","SELECT"].includes(target.tagName)||target.isContentEditable)return;
    if(e.key==="ArrowRight"){e.preventDefault();selectItem(safeIndex+1);}
    if(e.key==="ArrowLeft"){e.preventDefault();selectItem(safeIndex-1);}
  }
  function swipeEnd(e:TouchEvent){
    if(touchX.current===null||!e.changedTouches[0])return;
    const delta=e.changedTouches[0].clientX-touchX.current;touchX.current=null;
    if(Math.abs(delta)>50)selectItem(safeIndex+(delta<0?1:-1));
  }
  if(!mounted)return null;
  return <AccessibleDialog className="viewer-backdrop" labelledBy="viewer-title" state={closing?"closing":"open"} onRequestClose={requestClose} closeOnBackdrop>
    <div className="viewer-surface" onKeyDown={galleryKey}>
    <div className="viewer-dialog">
      <h2 id="viewer-title" className="viewer-accessible-title">{project.title}</h2>
      <div className="viewer-gallery">
        <div className="viewer-stage" onTouchStart={e=>{touchX.current=e.touches[0]?.clientX??null;setPlaying(false);}} onTouchEnd={swipeEnd}>
          {activePhoto&&<SlidingPhoto key={`${project.id}-${activePhoto}-${safeIndex}`} src={activePhoto} previous={previousPhoto} direction={direction} width={2000} description={photoDescription(project,activePhoto,safeIndex)} onReady={()=>setReady(true)} onError={()=>{setReady(false);setPlaying(false);}} showError/>}
          {loading&&<span className="viewer-load-status" role="status">Loading photographs…</span>}
          {loadError&&<span className="viewer-load-status" role="alert">{loadError}{onRetry&&<button onClick={onRetry}>Try again</button>}</span>}
          {playing&&ready&&!loading&&photos.length>1&&<img className="viewer-prefetch" src={optimizedImage(photos[(safeIndex+1)%photos.length],2000)} alt="" aria-hidden="true"/>}
        </div>
      </div>
      <span className="sr-only" aria-live={playing?"off":"polite"} aria-atomic="true">{activePhoto?photoDescription(project,activePhoto,safeIndex):""}</span>
    </div>
    <button className="viewer-close icon-button" onClick={requestClose} aria-label="Close photographs" data-dialog-initial-focus><X size={22}/></button>
    <div className="viewer-controls">
      <button onClick={()=>selectItem(safeIndex-1)} disabled={photos.length<2||loading||closing} aria-label="Previous photograph"><ChevronLeft size={24}/></button>
      <button onClick={()=>selectItem(safeIndex+1)} disabled={photos.length<2||loading||closing} aria-label="Next photograph"><ChevronRight size={24}/></button>
    </div>
    <button className="viewer-motion-control" onClick={()=>setPlaying(value=>!value)} disabled={photos.length<2||loading||closing||!!loadError} aria-label={playing?"Pause slideshow":"Play slideshow"}>{playing?"Pause slideshow":"Play slideshow"}</button>
    </div>
  </AccessibleDialog>;
}
