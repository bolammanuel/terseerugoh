"use client";
import {useState,type CSSProperties} from "react";
import {FileVideo2} from "lucide-react";
import {videoDetails} from "../lib/portfolio-data";
import type {FilmAccessibility} from "../lib/media-accessibility";
import VideoEmbed from "./video-embed";
import {DEFAULT_VIDEO_ASPECT} from "../lib/video-frame";

export default function FilmPlayer({url,title,watchHref,immediate=false,accessibility={}}:{url:string;title:string;watchHref?:string;immediate?:boolean;accessibility?:FilmAccessibility}){
  const [described,setDescribed]=useState(false);
  const playUrl=described&&accessibility.audioDescriptionUrl?accessibility.audioDescriptionUrl:url;
  // Keep the player landscape. The provider fits the original film inside it.
  const filmTitle=accessibility.title||title,aspect=DEFAULT_VIDEO_ASPECT;
  const provider=videoDetails(playUrl)?.provider;
  return <div className="film-player" data-provider={provider} role="group" aria-label={filmTitle} style={{"--film-aspect":aspect} as CSSProperties}>
    <div className="film-player-stage">
      <div className="film-player-screen"><VideoEmbed key={playUrl} url={playUrl} title={filmTitle} immediate={immediate} aspectRatio={aspect}/></div>
      {watchHref&&<div className="film-player-tools"><a className="film-tool film-watch-link" href={watchHref} aria-label={`Open film page: ${filmTitle}`} title="Film page"><FileVideo2 size={20} aria-hidden="true"/></a></div>}
    </div>
    {accessibility.audioDescriptionUrl&&<button type="button" className="audio-description-control" aria-pressed={described} onClick={()=>setDescribed(value=>!value)}>{described?"Original version":"Audio-described version"}</button>}
    {accessibility.transcript&&<details className="film-transcript"><summary>Transcript</summary><div>{accessibility.transcript}</div></details>}
  </div>;
}
