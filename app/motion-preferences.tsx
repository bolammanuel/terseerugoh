"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
const MotionContext=createContext({paused:false});
export function MotionPreferences({children}:{children:ReactNode}){
  const [paused,setPaused]=useState(false);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setPaused(media.matches);update();
    media.addEventListener("change",update);
    return()=>media.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    document.documentElement.dataset.motionPaused=String(paused);
  },[paused]);
  return <MotionContext.Provider value={{paused}}>{children}</MotionContext.Provider>;
}
export const useMotionPreference=()=>useContext(MotionContext);
