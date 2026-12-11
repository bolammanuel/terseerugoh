"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {X} from "lucide-react";
import {videoDetails} from "../lib/portfolio-data";
import VideoEmbed from "./video-embed";

export default function VideoModal({url,title,demo,onClose,instagramFallback=false}:{url:string;title:string;demo:boolean;onClose:()=>void;instagramFallback?:boolean}){
  const [mounted,setMounted]=useState(false),[closing,setClosing]=useState(false);
  const dialog=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
  const onCloseRef=useRef(onClose),timer=useRef<ReturnType<typeof setTimeout>|null>(null),closingRef=useRef(false);
  onCloseRef.current=onClose;
  const media=videoDetails(url);
  function close(){if(closingRef.current)return;closingRef.current=true;setClosing(true);timer.current=setTimeout(()=>onCloseRef.current(),window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:240);}
  useEffect(()=>setMounted(true),[]);
  useEffect(()=>{
    if(!mounted)return;
    const before=document.activeElement as HTMLElement|null,scrollX=window.scrollX,scrollY=window.scrollY,body=document.body;
    const saved={position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,overflow:body.style.overflow};
    const main=document.querySelector("main"),wasInert=main?.inert||false;
    Object.assign(body.style,{position:"fixed",top:`-${scrollY}px`,left:`-${scrollX}px`,width:"100%",overflow:"hidden"});
    if(main)main.inert=true;button.current?.focus({preventScroll:true});
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){e.preventDefault();close();}
      if(e.key==="Tab"){
        const nodes=dialog.current?.querySelectorAll<HTMLElement>('button,iframe,a[href]');
        if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    }
    document.addEventListener("keydown",key);
    return()=>{
      if(timer.current)clearTimeout(timer.current);document.removeEventListener("keydown",key);
      Object.assign(body.style,saved);if(main)main.inert=wasInert;
      const behavior=document.documentElement.style.scrollBehavior;document.documentElement.style.scrollBehavior="auto";
      window.scrollTo({left:scrollX,top:scrollY,behavior:"instant"});document.documentElement.style.scrollBehavior=behavior;before?.focus({preventScroll:true});
    };
  },[mounted]);
  if(!mounted||!media)return null;
  return createPortal(<div className="cinema-backdrop" data-state={closing?"closing":"open"} onClick={e=>{if(e.target===e.currentTarget)close();}}><div className={`cinema-dialog ${media.provider==="instagram"?"cinema-social":""}`} role="dialog" aria-modal="true" aria-labelledby="cinema-title" ref={dialog}><div className="cinema-top"><span id="cinema-title">{title}</span><button ref={button} onClick={close} className="cinema-close" aria-label="Close film"><X size={22}/></button></div><div className="cinema-screen"><VideoEmbed url={url} title={title} autoplay instagramFallback={instagramFallback}/></div>{demo&&<p className="cinema-demo">Sample film{url.includes("aqz-KE-bpKQ")&&<> · <a href="https://peach.blender.org/" target="_blank" rel="noreferrer">© Blender Foundation</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a></>}</p>}</div></div>,document.body);
}
