"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {Pause,Play} from "lucide-react";
const MotionContext=createContext({paused:false,setPaused:(_paused:boolean)=>{}});
export function MotionPreferences({children}:{children:ReactNode}){
  const [paused,setPaused]=useState(false),[ready,setReady]=useState(false);
  useEffect(()=>{try{setPaused(localStorage.getItem("portfolio-motion-paused")==="true");}catch{}setReady(true);},[]);
  useEffect(()=>{
    if(!ready)return;document.documentElement.dataset.motionPaused=String(paused);
    try{localStorage.setItem("portfolio-motion-paused",String(paused));}catch{}
  },[paused,ready]);
  return <MotionContext.Provider value={{paused,setPaused}}>{children}</MotionContext.Provider>;
}
export const useMotionPreference=()=>useContext(MotionContext);
export function MotionToggle({className=""}:{className?:string}){
  const motion=useMotionPreference();
  const label=motion.paused?"Resume animations":"Pause animations";
  return <button type="button" className={`motion-preference-toggle ${className}`} aria-label={label} title={label} onClick={()=>motion.setPaused(!motion.paused)}>{motion.paused?<Play size={18} aria-hidden="true"/>:<Pause size={18} aria-hidden="true"/>}</button>;
}
