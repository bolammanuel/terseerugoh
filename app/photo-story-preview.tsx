"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {optimizedImage} from "../lib/portfolio-data";
import {photoStoryImages} from "../lib/photo-story";
import {useMotionPreference} from "./motion-preferences";

export default function PhotoStoryPreview({images}:{images?:string[]}){
  const key=JSON.stringify(images||[]),photos=useMemo(()=>photoStoryImages(JSON.parse(key)),[key]);
  const host=useRef<HTMLSpanElement>(null),preference=useMotionPreference();
  const [active,setActive]=useState(false),[current,setCurrent]=useState(0),[loaded,setLoaded]=useState<string[]>([]);
  useEffect(()=>{
    setActive(false);setCurrent(0);setLoaded([]);
    if(photos.length<2||preference.paused){setActive(false);return;}
    const target=host.current?.closest("a");if(!target)return;
    let intent:ReturnType<typeof setTimeout>|undefined;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)"),pointer=window.matchMedia("(hover: hover) and (pointer: fine)");
    const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    function stop(){clearTimeout(intent);setActive(false);setCurrent(0);setLoaded([]);}
    function start(){if(motion.matches||!pointer.matches||connection?.saveData||document.hidden)return;clearTimeout(intent);intent=setTimeout(()=>{setCurrent(1);setActive(true);},180);}
    function visibility(){if(document.hidden)stop();}
    const observer=new IntersectionObserver(entries=>{if(!entries[0]?.isIntersecting)stop();});observer.observe(target);
    target.addEventListener("pointerenter",start);target.addEventListener("pointerleave",stop);target.addEventListener("focus",start);target.addEventListener("blur",stop);target.addEventListener("click",stop);
    motion.addEventListener("change",stop);pointer.addEventListener("change",stop);connection?.addEventListener("change",stop);document.addEventListener("visibilitychange",visibility);
    return()=>{clearTimeout(intent);observer.disconnect();target.removeEventListener("pointerenter",start);target.removeEventListener("pointerleave",stop);target.removeEventListener("focus",start);target.removeEventListener("blur",stop);target.removeEventListener("click",stop);motion.removeEventListener("change",stop);pointer.removeEventListener("change",stop);connection?.removeEventListener("change",stop);document.removeEventListener("visibilitychange",visibility);};
  },[key,preference.paused]);
  useEffect(()=>{
    if(!active)return;
    const available=photos.flatMap((src,index)=>loaded.includes(src)?[index]:[]);
    if(available.length<2)return;
    const timer=setInterval(()=>setCurrent(index=>available[(available.indexOf(index)+1)%available.length]),2400);
    return()=>clearInterval(timer);
  },[active,key,loaded]);
  return <span ref={host} className="photo-story-preview" aria-hidden="true" data-active={active}>
    {active&&photos.map((src,index)=><img key={src} className={index===current&&loaded.includes(src)?"is-current":""} src={optimizedImage(src,800)} alt="" decoding="async" onLoad={()=>setLoaded(previous=>previous.includes(src)?previous:[...previous,src])}/>) }
  </span>;
}
