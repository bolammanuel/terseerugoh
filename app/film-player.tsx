"use client";
import {useEffect,useRef,useState,type CSSProperties} from "react";
import {FileVideo2} from "lucide-react";
import {videoDetails} from "../lib/portfolio-data";
import type {FilmAccessibility} from "../lib/media-accessibility";
import VideoEmbed from "./video-embed";
import {DEFAULT_VIDEO_ASPECT} from "../lib/video-frame";
import ProjectPoster from "./project-poster";

export default function FilmPlayer({url,title,watchHref,immediate=false,defer=false,cover,accessibility={}}:{url:string;title:string;watchHref?:string;immediate?:boolean;defer?:boolean;cover?:string;accessibility?:FilmAccessibility}){
  const [described,setDescribed]=useState(false);
  const host=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(!defer);
  useEffect(()=>{
    if(!defer){setVisible(true);return;}
    const target=host.current;if(!target)return;
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"120px"});
    observer.observe(target);return()=>observer.disconnect();
  },[defer]);
  const playUrl=described&&accessibility.audioDescriptionUrl?accessibility.audioDescriptionUrl:url;
  // Keep the player landscape. The provider fits the original film inside it.
  const filmTitle=accessibility.title||title,aspect=DEFAULT_VIDEO_ASPECT;
  const provider=videoDetails(playUrl)?.provider;
  return <div ref={host} className="film-player" data-provider={provider} data-player-ready={visible?"true":"false"} role="group" aria-label={filmTitle} style={{"--film-aspect":aspect} as CSSProperties}>
    <div className="film-player-stage">
      <div className="film-player-screen">{visible?<VideoEmbed key={playUrl} url={playUrl} title={filmTitle} immediate={immediate||defer} aspectRatio={aspect}/>:<div className="deferred-film-cover" aria-hidden="true"><ProjectPoster cover={cover} videoUrl={url} width={1200}/></div>}</div>
      {watchHref&&<div className="film-player-tools"><a className="film-tool film-watch-link" href={watchHref} aria-label={`Open film page: ${filmTitle}`} title="Film page"><FileVideo2 size={20} aria-hidden="true"/></a></div>}
    </div>
    {accessibility.audioDescriptionUrl&&<button type="button" className="audio-description-control" aria-pressed={described} onClick={()=>setDescribed(value=>!value)}>{described?"Original version":"Audio-described version"}</button>}
    {accessibility.transcript&&<details className="film-transcript"><summary>Transcript</summary><div>{accessibility.transcript}</div></details>}
  </div>;
}
