"use client";
import {useEffect,useRef,useState,type CSSProperties} from "react";
import {X} from "lucide-react";
import {videoDetails} from "../lib/portfolio-data";
import type {FilmAccessibility} from "../lib/media-accessibility";
import AccessibleDialog from "./accessible-dialog";
import VideoEmbed from "./video-embed";
import {DEFAULT_VIDEO_ASPECT} from "../lib/video-frame";
export default function VideoModal({url,title,demo,onClose,instagramFallback=false,accessibility={}}:{url:string;title:string;demo:boolean;onClose:()=>void;instagramFallback?:boolean;accessibility?:FilmAccessibility}){
  const [closing,setClosing]=useState(false),[described,setDescribed]=useState(false);
  const onCloseRef=useRef(onClose),timer=useRef<ReturnType<typeof setTimeout>|null>(null),closingRef=useRef(false);
  onCloseRef.current=onClose;
  const playUrl=described&&accessibility.audioDescriptionUrl?accessibility.audioDescriptionUrl:url;
  const aspect=DEFAULT_VIDEO_ASPECT;
  const media=videoDetails(playUrl),filmTitle=accessibility.title||title;
  function close(){if(closingRef.current)return;closingRef.current=true;setClosing(true);timer.current=setTimeout(()=>onCloseRef.current(),window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:240);}
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  if(!media)return null;
  return <AccessibleDialog className={`cinema-backdrop${media.provider==="drive"?" cinema-backdrop-drive":""}`} labelledBy="cinema-title" state={closing?"closing":"open"} onRequestClose={close} closeOnBackdrop>
    <div className={`cinema-dialog ${media.provider==="instagram"?"cinema-social":media.provider==="drive"?"cinema-drive":""}`} style={{"--film-aspect":aspect} as CSSProperties}>
      <div className="cinema-top"><h2 id="cinema-title">{filmTitle}</h2><button onClick={close} className="cinema-close" aria-label="Close film"><X size={22} aria-hidden="true"/></button></div>
      <div className="cinema-screen"><VideoEmbed key={playUrl} url={playUrl} title={filmTitle} autoplay instagramFallback={instagramFallback} aspectRatio={aspect}/></div>
      {accessibility.audioDescriptionUrl&&<button type="button" className="audio-description-control" aria-pressed={described} onClick={()=>setDescribed(!described)}>{described?"Original version":"Audio-described version"}</button>}
      {accessibility.transcript&&<details className="film-transcript"><summary>Transcript</summary><div>{accessibility.transcript}</div></details>}
      {demo&&<p className="cinema-demo">Sample film{url.includes("aqz-KE-bpKQ")&&<> · <a href="https://peach.blender.org/" target="_blank" rel="noreferrer">© Blender Foundation</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a></>}</p>}
    </div>
  </AccessibleDialog>;
}
