"use client";
import {useEffect,useRef} from "react";
import {useMotionPreference} from "./motion-preferences";

/** A camera-focus accent on the existing cover; never replaces or fetches photographs. */
export default function PhotoFocusPreview(){
  const host=useRef<HTMLSpanElement>(null),preference=useMotionPreference();
  useEffect(()=>{
    const frame=host.current,target=frame?.closest("a"),image=frame?.parentElement;
    if(!frame||!target||!image||preference.paused)return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer=window.matchMedia("(hover: hover) and (pointer: fine)");
    const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    let animation=0,x=0,y=0;
    const allowed=()=>!motion.matches&&pointer.matches&&!connection?.saveData&&!document.hidden;
    function stop(){cancelAnimationFrame(animation);animation=0;frame!.dataset.active="false";}
    function center(){frame!.style.setProperty("--focus-x","50%");frame!.style.setProperty("--focus-y","40%");}
    function focus(){if(allowed()&&target!.matches(":focus-visible")){center();frame!.dataset.active="true";}}
    function paint(){
      animation=0;const bounds=image!.getBoundingClientRect();
      // Keep the reticle inside the photograph, above its caption.
      const left=Math.max(36,Math.min(bounds.width-36,x-bounds.left));
      const top=Math.max(36,Math.min(Math.max(36,bounds.height-110),y-bounds.top));
      frame!.style.setProperty("--focus-x",`${left}px`);frame!.style.setProperty("--focus-y",`${top}px`);
    }
    function move(event:PointerEvent){
      if(!allowed()||event.pointerType!=="mouse"){stop();return;}
      frame!.dataset.active="true";x=event.clientX;y=event.clientY;
      if(!animation)animation=requestAnimationFrame(paint);
    }
    function leave(){stop();focus();}
    function reset(){stop();center();}
    const observer=new IntersectionObserver(entries=>{if(!entries[0]?.isIntersecting)reset();});observer.observe(target);
    target.addEventListener("pointerenter",move);target.addEventListener("pointermove",move);target.addEventListener("pointerleave",leave);
    target.addEventListener("focus",focus);target.addEventListener("blur",reset);target.addEventListener("click",reset);
    motion.addEventListener("change",reset);pointer.addEventListener("change",reset);connection?.addEventListener("change",reset);document.addEventListener("visibilitychange",reset);
    return()=>{
      reset();observer.disconnect();
      target.removeEventListener("pointerenter",move);target.removeEventListener("pointermove",move);target.removeEventListener("pointerleave",leave);
      target.removeEventListener("focus",focus);target.removeEventListener("blur",reset);target.removeEventListener("click",reset);
      motion.removeEventListener("change",reset);pointer.removeEventListener("change",reset);connection?.removeEventListener("change",reset);document.removeEventListener("visibilitychange",reset);
    };
  },[preference.paused]);
  return <span ref={host} className="photo-focus-preview" aria-hidden="true" data-active="false">
    <svg className="photo-focus-reticle" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.25">
      <path d="M19 9H9v10M45 9h10v10M55 45v10H45M19 55H9V45"/>
      <path d="M28 32h8M32 28v8" opacity=".6"/>
    </svg>
  </span>;
}
