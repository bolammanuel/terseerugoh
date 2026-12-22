"use client";
import {useEffect,useRef,useState} from "react";
import type {PhotoGalleryData} from "../lib/portfolio-data";
import {useMotionPreference} from "./motion-preferences";
import SlidingPhoto from "./sliding-photo";

export default function PhotoStoryPreview({loadGallery}:{loadGallery:()=>Promise<PhotoGalleryData>}){
  const host=useRef<HTMLSpanElement>(null),loader=useRef(loadGallery);loader.current=loadGallery;
  const preference=useMotionPreference();
  const [photos,setPhotos]=useState<string[]>([]),[active,setActive]=useState(false),[index,setIndex]=useState(0),[previous,setPrevious]=useState<string|null>(null),[ready,setReady]=useState(false);
  useEffect(()=>{
    const target=host.current?.closest("a");if(!target||preference.paused)return;
    let intent:ReturnType<typeof setTimeout>|undefined,session=0;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)"),pointer=window.matchMedia("(hover: hover) and (pointer: fine)");
    const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    function stop(){clearTimeout(intent);session++;setActive(false);setIndex(0);setPrevious(null);setReady(false);}
    function start(){
      if(motion.matches||!pointer.matches||connection?.saveData||document.hidden||document.querySelector('dialog[open]'))return;
      clearTimeout(intent);const current=++session;
      intent=setTimeout(()=>{void loader.current().then(gallery=>{
        if(current!==session||gallery.images.length<2)return;
        setPhotos(gallery.images);setPrevious(gallery.images[0]);setIndex(1);setReady(false);setActive(true);
      }).catch(()=>{/* A failed preview leaves the still cover intact. */});},200);
    }
    const observer=new IntersectionObserver(entries=>{if(!entries[0]?.isIntersecting)stop();});observer.observe(target);
    target.addEventListener("pointerenter",start);target.addEventListener("pointerleave",stop);target.addEventListener("focus",start);target.addEventListener("blur",stop);target.addEventListener("click",stop);
    motion.addEventListener("change",stop);pointer.addEventListener("change",stop);connection?.addEventListener("change",stop);document.addEventListener("visibilitychange",stop);
    return()=>{stop();observer.disconnect();target.removeEventListener("pointerenter",start);target.removeEventListener("pointerleave",stop);target.removeEventListener("focus",start);target.removeEventListener("blur",stop);target.removeEventListener("click",stop);motion.removeEventListener("change",stop);pointer.removeEventListener("change",stop);connection?.removeEventListener("change",stop);document.removeEventListener("visibilitychange",stop);};
  },[preference.paused]);
  useEffect(()=>{
    if(!active||!ready||photos.length<2)return;
    const timer=setTimeout(()=>{setPrevious(photos[index]);setReady(false);setIndex((index+1)%photos.length);},3000);
    return()=>clearTimeout(timer);
  },[active,ready,index,photos]);
  return <span ref={host} className="photo-story-preview" aria-hidden="true" data-active={active}>
    {active&&<SlidingPhoto key={`${index}-${photos[index]}`} src={photos[index]} previous={previous} onReady={()=>setReady(true)}/>}
  </span>;
}
