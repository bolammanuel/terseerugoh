"use client";

import {useEffect,useRef,useState,type RefObject} from "react";
import {Pause,Play} from "lucide-react";
import {optimizedImage} from "../lib/portfolio-data";
import type {HeroData,ShowreelData} from "../lib/public-portfolio";
import ProjectPoster from "./project-poster";
import {MotionToggle,useMotionPreference} from "./motion-preferences";
import {samplePhotoDescriptions} from "../lib/media-accessibility";

// Only the visible section moves. System preferences take priority over autoplay.
function useAmbientMotion(target:RefObject<HTMLElement|null>,suspended=false){
  const preference=useMotionPreference();
  const [allowed,setAllowed]=useState(false);
  const [inView,setInView]=useState(false);
  const [pageVisible,setPageVisible]=useState(true);
  const [paused,setPaused]=useState(false);
  useEffect(()=>{
    const element=target.current;if(!element)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection=(navigator as Navigator & {connection?:EventTarget & {saveData?:boolean}}).connection;
    const preferences=()=>setAllowed(!reduced.matches&&!connection?.saveData);
    const visibility=()=>setPageVisible(!document.hidden);
    preferences();visibility();
    const observer=new IntersectionObserver(entries=>{
      const entry=entries[0];setInView(!!entry?.isIntersecting&&entry.intersectionRatio>=.15);
    },{threshold:[0,.15]});
    observer.observe(element);
    reduced.addEventListener("change",preferences);
    connection?.addEventListener("change",preferences);
    document.addEventListener("visibilitychange",visibility);
    return()=>{observer.disconnect();reduced.removeEventListener("change",preferences);connection?.removeEventListener("change",preferences);document.removeEventListener("visibilitychange",visibility);};
  },[target]);
  return {active:allowed&&inView&&pageVisible&&!paused&&!suspended&&!preference.paused,allowed:allowed&&!preference.paused,paused,setPaused};
}

export function MotionHero({hero}:{hero:HeroData|null}){
  const host=useRef<HTMLElement>(null);
  const motion=useAmbientMotion(host);
  return <section ref={host} className="hero motion-hero" aria-label="Introduction" data-motion={motion.active?"playing":"paused"}>
    <img className="hero-photo" src={optimizedImage(hero?.cover||"/images/conference.jpg",1920)} alt={hero?.description||samplePhotoDescriptions[hero?.cover||"/images/conference.jpg"]||hero?.title||"Featured portfolio photograph"} fetchPriority="high"/>
    <div className="hero-shade"/>
    <div className="hero-content"><h1>For the moments<br/>that <em>stay.</em></h1><div className="hero-bottom"><a href="#selected-work" className="explore-link">View work <span className="scroll-mark"/></a></div></div>
    <MotionToggle className="hero-motion-toggle"/>
  </section>;
}

export function AmbientShowreel({showreel,suspended,onOpen}:{showreel:ShowreelData;suspended:boolean;onOpen:()=>void}){
  const host=useRef<HTMLElement>(null),video=useRef<HTMLVideoElement>(null);
  const motion=useAmbientMotion(host,suspended);
  const [started,setStarted]=useState(false),[ready,setReady]=useState(false);
  const [playing,setPlaying]=useState(false),[failed,setFailed]=useState(false);
  const clip=showreel.previewClip;
  useEffect(()=>{if(motion.active&&clip)setStarted(true);},[motion.active,clip]);
  useEffect(()=>{
    const player=video.current;
    if(!player||!started)return;
    if(motion.active&&!failed){player.muted=true;void player.play().catch(()=>setPlaying(false));}
    else player.pause();
  },[motion.active,started,failed,clip]);
  function togglePreview(){
    if(playing){motion.setPaused(true);video.current?.pause();}
    else{motion.setPaused(false);void video.current?.play().catch(()=>setPlaying(false));}
  }
  return <section ref={host} id="showreel" className="home-showreel reveal" aria-labelledby="showreel-heading">
    <div className={`showreel-stage ${ready&&!failed?"preview-ready":""}`}>
      <button type="button" className="showreel-cover" onClick={onOpen} aria-label="Watch the showreel">
        <ProjectPoster cover={showreel.cover} videoUrl={showreel.url} width={1400}/>
        {clip&&<span className={`ambient-preview ${ready&&!failed?"is-ready":""}`} aria-hidden="true">
          {started&&!failed&&<video ref={video} src={clip} muted loop playsInline preload="none" tabIndex={-1} onPlaying={()=>{setReady(true);setPlaying(true);}} onPause={()=>setPlaying(false)} onError={()=>{setFailed(true);setPlaying(false);}}/>}
        </span>}
        <span className="showreel-shade"/><span className="showreel-play"><Play size={29} fill="currentColor" strokeWidth={1}/></span><span className="showreel-label" id="showreel-heading">Showreel</span>
      </button>
      {clip&&motion.allowed&&!failed&&<button type="button" className="ambient-control showreel-motion-control" aria-label={playing?"Pause showreel preview":"Play showreel preview"} title={playing?"Pause preview":"Play preview"} onClick={togglePreview}>{playing?<Pause size={18} aria-hidden="true"/>:<Play size={18} aria-hidden="true"/>}</button>}
    </div>
  </section>;
}
