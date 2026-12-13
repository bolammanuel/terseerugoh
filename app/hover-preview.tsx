"use client";
import {useEffect,useRef,useState} from "react";
import {useMotionPreference} from "./motion-preferences";

// Load a small preview only after an intentional hover, never the full film.
export default function HoverPreview({src}:{src?:string}){
  const preference=useMotionPreference();
  const host=useRef<HTMLSpanElement>(null),video=useRef<HTMLVideoElement>(null);
  const [active,setActive]=useState(false),[ready,setReady]=useState(false);
  useEffect(()=>{
    if(!src||preference.paused){video.current?.pause();setActive(false);setReady(false);return;}
    const target=host.current?.closest("a,button");
    if(!target)return;
    let timer:ReturnType<typeof setTimeout>|undefined;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer=window.matchMedia("(hover: hover) and (pointer: fine)");
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
    function stop(){clearTimeout(timer);video.current?.pause();setActive(false);setReady(false);}
    function start(){if(motion.matches||!pointer.matches||connection?.saveData||document.hidden)return;clearTimeout(timer);timer=setTimeout(()=>setActive(true),180);}
    function visibility(){if(document.hidden)stop();}
    const observer=new IntersectionObserver(entries=>{if(!entries[0]?.isIntersecting)stop();});observer.observe(target);
    target.addEventListener("pointerenter",start);target.addEventListener("pointerleave",stop);
    target.addEventListener("click",stop);target.addEventListener("focus",start);target.addEventListener("blur",stop);
    motion.addEventListener("change",stop);document.addEventListener("visibilitychange",visibility);
    return()=>{clearTimeout(timer);observer.disconnect();target.removeEventListener("pointerenter",start);target.removeEventListener("pointerleave",stop);target.removeEventListener("click",stop);target.removeEventListener("focus",start);target.removeEventListener("blur",stop);motion.removeEventListener("change",stop);document.removeEventListener("visibilitychange",visibility);};
  },[src,preference.paused]);
  return <span className={`hover-preview ${ready?"is-playing":""}`} ref={host} aria-hidden="true">{active&&src&&<video ref={video} src={src} muted loop playsInline autoPlay preload="none" onPlaying={()=>setReady(true)} onError={()=>{setActive(false);setReady(false);}}/>}</span>;
}
