"use client";
import {useEffect,useRef,useState,type CSSProperties} from "react";
import {Maximize2,Minimize2,FileVideo2} from "lucide-react";
import {videoDetails} from "../lib/portfolio-data";
import type {FilmAccessibility} from "../lib/media-accessibility";
import VideoEmbed from "./video-embed";
import {DEFAULT_VIDEO_ASPECT} from "../lib/video-frame";

export default function FilmPlayer({url,title,watchHref,immediate=false,accessibility={}}:{url:string;title:string;watchHref?:string;immediate?:boolean;accessibility?:FilmAccessibility}){
  const host=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null);
  const [fullscreen,setFullscreen]=useState(false),[expanded,setExpanded]=useState(false),[described,setDescribed]=useState(false);
  const playUrl=described&&accessibility.audioDescriptionUrl?accessibility.audioDescriptionUrl:url;
  // Keep the player landscape. The provider fits the original film inside it.
  const filmTitle=accessibility.title||title,aspect=DEFAULT_VIDEO_ASPECT;
  const provider=videoDetails(playUrl)?.provider;
  useEffect(()=>{
    let wasFullscreen=false;
    function changed(){
      const active=document.fullscreenElement===stage.current;
      setFullscreen(active);
      if(wasFullscreen&&!active)toggle.current?.focus({preventScroll:true});
      wasFullscreen=active;
    }
    document.addEventListener("fullscreenchange",changed);
    return()=>document.removeEventListener("fullscreenchange",changed);
  },[]);
  useEffect(()=>{
    if(!expanded||!host.current)return;
    const element=host.current,body=document.body,x=window.scrollX,y=window.scrollY;
    const saved={position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,overflow:body.style.overflow};
    const siblings:Array<[HTMLElement,boolean]>=[];
    for(let node:HTMLElement|null=element;node&&node!==body;node=node.parentElement){
      for(const sibling of Array.from(node.parentElement?.children||[]))if(sibling!==node&&sibling instanceof HTMLElement){siblings.push([sibling,sibling.inert]);sibling.inert=true;}
    }
    Object.assign(body.style,{position:"fixed",top:`-${y}px`,left:`-${x}px`,width:"100%",overflow:"hidden"});
    function key(event:KeyboardEvent){if(event.key==="Escape"){event.preventDefault();setExpanded(false);}}
    function focus(event:FocusEvent){if(event.target instanceof Node&&!element.contains(event.target))toggle.current?.focus({preventScroll:true});}
    document.addEventListener("keydown",key);document.addEventListener("focusin",focus);
    toggle.current?.focus({preventScroll:true});
    return()=>{
      document.removeEventListener("keydown",key);document.removeEventListener("focusin",focus);
      for(const [sibling,inert] of siblings)sibling.inert=inert;
      Object.assign(body.style,saved);window.scrollTo({left:x,top:y,behavior:"instant"});
      toggle.current?.focus({preventScroll:true});
    };
  },[expanded]);
  async function toggleFullscreen(){
    if(expanded){setExpanded(false);return;}
    if(document.fullscreenElement===stage.current){await document.exitFullscreen().catch(()=>{});return;}
    if(stage.current?.requestFullscreen&&document.fullscreenEnabled){
      try{await stage.current.requestFullscreen();return;}catch{/* Embedded previews and some mobile browsers use the expanded view below. */}
    }
    setExpanded(true);
  }
  const active=fullscreen||expanded;
  return <div ref={host} className={`film-player${expanded?" is-expanded":""}`} data-provider={provider} role={expanded?"dialog":"group"} aria-modal={expanded?true:undefined} aria-label={filmTitle} style={{"--film-aspect":aspect} as CSSProperties}>
    <div ref={stage} className="film-player-stage">
      <div className="film-player-screen"><VideoEmbed key={playUrl} url={playUrl} title={filmTitle} immediate={immediate} aspectRatio={aspect}/></div>
      <div className="film-player-tools">
        {watchHref&&<a className="film-tool film-watch-link" href={watchHref} aria-label={`Open film page: ${filmTitle}`} title="Film page"><FileVideo2 size={20} aria-hidden="true"/></a>}
        <button ref={toggle} className="film-tool film-fullscreen" type="button" onClick={toggleFullscreen} aria-label={active?"Exit fullscreen":"Enter fullscreen"} aria-pressed={active} title={active?"Exit fullscreen":"Fullscreen"}>{active?<Minimize2 size={21} aria-hidden="true"/>:<Maximize2 size={21} aria-hidden="true"/>}</button>
      </div>
    </div>
    {accessibility.audioDescriptionUrl&&<button type="button" className="audio-description-control" aria-pressed={described} onClick={()=>setDescribed(value=>!value)}>{described?"Original version":"Audio-described version"}</button>}
    {accessibility.transcript&&<details className="film-transcript"><summary>Transcript</summary><div>{accessibility.transcript}</div></details>}
  </div>;
}
