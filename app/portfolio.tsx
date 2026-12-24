"use client";
import {useState} from "react";
import {type ProjectCardData,type StudioSettings} from "../lib/portfolio-data";
import type {ShowreelData,HeroData} from "../lib/public-portfolio";
import PortfolioShell,{useReveal} from "./portfolio-shell";
import PhotoReviewNotice from "./photo-review-notice";
import ClientLogos from "./client-logos";
import Testimonials from "./testimonials";
import type {PublicReview} from "../lib/reviews";
import ProjectCards from "./project-cards";
import VideoModal from "./video-modal";
import {MotionHero,AmbientShowreel} from "./home-motion";
import {playbackExamples,type PlaybackPreviewKey} from "../lib/playback-preview";

export default function Portfolio({projects,settings,showreel,hero,reviews=[],playbackPreview,photoReview=false}:{projects:ProjectCardData[];settings:StudioSettings;total:number;showreel:ShowreelData|null;hero:HeroData|null;reviews?:PublicReview[];playbackPreview?:PlaybackPreviewKey;photoReview?:boolean}){
  const [playing,setPlaying]=useState<(ShowreelData & {title:string})|null>(null);
  useReveal();
  return <PortfolioShell settings={settings} page="home">
    {playbackPreview&&<aside className="playback-preview-bar" aria-label="Playback preview"><strong>Playback preview</strong><nav aria-label="Preview source">{(Object.keys(playbackExamples) as PlaybackPreviewKey[]).map(key=><a key={key} href={`/?preview=${key}#showreel`} aria-current={playbackPreview===key?"page":undefined}>{playbackExamples[key].label}</a>)}</nav>{playbackPreview==="instagram"&&<a href="/?preview=instagram&player=basic#showreel">Try fallback player</a>}<a className="preview-exit" href="/">Exit preview</a><p>{playbackPreview==="sample"?"Sample footage · Autoplays silently. Click to watch.":"Click to watch. Add a preview clip for automatic playback."}</p></aside>}
    {photoReview&&<PhotoReviewNotice/>}
    <MotionHero hero={hero}/>
    {showreel&&<AmbientShowreel key={showreel.url+showreel.previewClip} showreel={showreel} suspended={!!playing} onOpen={()=>setPlaying({...showreel,title:"Showreel"})}/>}

    <ClientLogos/>
    <section className="work-section home-selected" id="selected-work"><div className="work-intro reveal"><div><h2>Stories in <em>focus.</em></h2></div></div><ProjectCards projects={projects} preferPhotos={photoReview} photoReview={photoReview}/><div className="all-work-link"><a className="contact-button" href={photoReview?"/work?preview=photos":"/work"}>View all work</a></div></section>
    <Testimonials reviews={reviews}/>
    {playing&&<VideoModal url={playing.url} title={playing.title} demo={playing.demo} instagramFallback={playing.instagramFallback} accessibility={playing.accessibility} onClose={()=>setPlaying(null)}/>}
  </PortfolioShell>;
}
