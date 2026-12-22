"use client";

import {useEffect,useRef,useState,type RefObject} from "react";
import {optimizedImage} from "../lib/portfolio-data";
import type {HeroData,ShowreelData} from "../lib/public-portfolio";
import ProjectPoster from "./project-poster";
import VideoEmbed from "./video-embed";
import {useMotionPreference} from "./motion-preferences";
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
  const motion=useAmbientMotion(host),isLens=hero?.kind==="lens";
  const image=<img className={isLens?"lens-rotor":"hero-photo"} src={optimizedImage(hero?.cover||"/images/conference.jpg",1920)} srcSet={hero?.smallCover?`${hero.smallCover} 800w, ${hero.cover} 1600w`:undefined} sizes={hero?.smallCover?"(max-width: 426px) 180vw, (max-width: 1024px) 768px, 100vw":undefined} width={isLens?1600:undefined} height={isLens?900:undefined} alt={hero?.description||samplePhotoDescriptions[hero?.cover||"/images/conference.jpg"]||hero?.title||"Featured portfolio photograph"} fetchPriority="high"/>;
  return <section ref={host} className={`hero motion-hero ${isLens?"lens-hero":""}`} aria-label="Introduction" data-motion={motion.active?"playing":"paused"}>
    {isLens?<div className="hero-photo lens-canvas">{image}</div>:image}
    <div className="hero-shade"/>
    <div className="hero-content"><h1>For the moments<br/>that <em>stay.</em></h1><div className="hero-bottom"><a href="#selected-work" className="explore-link">View work <span className="scroll-mark"/></a></div></div>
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
    motion.setPaused(paused=>!paused);
  }
  return <section ref={host} id="showreel" className="home-showreel reveal" aria-label="Showreel" data-preview-state={playing?"playing":"paused"}>
    <div className={`showreel-stage ${clip?"":"showreel-stage-player"} ${ready&&!failed?"preview-ready":""}`}>
      {clip?<button type="button" className="showreel-cover" onClick={onOpen} aria-label="Watch the showreel">
        <ProjectPoster cover={showreel.cover} videoUrl={showreel.url} width={1400}/>
        <span className={`ambient-preview ${ready&&!failed?"is-ready":""}`} aria-hidden="true">
          {started&&!failed&&<video ref={video} src={clip} autoPlay muted loop playsInline preload="metadata" tabIndex={-1} onPlaying={()=>{setReady(true);setPlaying(true);}} onPause={()=>setPlaying(false)} onError={()=>{setFailed(true);setPlaying(false);}}/>}
        </span>
      </button>:<VideoEmbed url={showreel.url} title="Showreel" immediate instagramFallback={showreel.instagramFallback} aspectRatio={16/9}/>}
      {clip&&motion.allowed&&!failed&&<button type="button" className="showreel-keyboard-control sr-only" aria-label={motion.paused?"Resume automatic preview":"Pause automatic preview"} aria-pressed={motion.paused} onClick={togglePreview}>{motion.paused?"Resume preview":"Pause preview"}</button>}
    </div>
  </section>;
}
