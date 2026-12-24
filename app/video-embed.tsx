"use client";
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from "react";
import {RotateCw} from "lucide-react";
import {videoDetails,instagramEmbedUrl} from "../lib/portfolio-data";
import {offlinePresentation,offlineFilm} from "../lib/presentation";
import {DEFAULT_VIDEO_ASPECT,driveFrame,videoAspect} from "../lib/video-frame";

type InstagramWindow=Window & {instgrm?:{Embeds:{process:()=>void}}};
let instagramScript:Promise<void>|null=null;
function loadInstagram(){
  if((window as InstagramWindow).instgrm)return Promise.resolve();
  if(!instagramScript)instagramScript=new Promise<void>((resolve,reject)=>{
    const script=document.createElement("script");script.src="https://www.instagram.com/embed.js";script.async=true;
    let settled=false;
    function fail(){if(settled)return;settled=true;clearTimeout(timer);script.remove();instagramScript=null;reject(new Error("Instagram could not load."));}
    const timer=setTimeout(fail,12000);
    script.onload=()=>{if(settled)return;clearTimeout(timer);if((window as InstagramWindow).instgrm){settled=true;resolve();}else fail();};script.onerror=fail;
    document.head.appendChild(script);
  });
  return instagramScript;
}

function DrivePlayer({children,aspect}:{children:ReactNode;aspect:number}){
  const frame=useRef<HTMLDivElement>(null),[scale,setScale]=useState(1);
  useEffect(()=>{
    if(!frame.current)return;
    // Give Drive its minimum 320×300 viewport at the player's aspect ratio,
    // then scale the entire viewport. A tall minimum on only one side adds bars.
    const observer=new ResizeObserver(entries=>{
      const width=entries[0]?.contentRect.width;
      if(width)setScale(driveFrame(width,aspect).scale);
    });
    observer.observe(frame.current);return()=>observer.disconnect();
  },[aspect]);
  return <div ref={frame} className="drive-video-embed" style={{"--drive-player-scale":scale,"--film-aspect":aspect} as CSSProperties}>{children}</div>;
}

export default function VideoEmbed({url,title,autoplay=false,instagramFallback=false,immediate=false,aspectRatio}:{url:string;title:string;autoplay?:boolean;instagramFallback?:boolean;immediate?:boolean;aspectRatio?:number}){
  const media=videoDetails(url),container=useRef<HTMLDivElement>(null);
  const aspect=videoAspect(aspectRatio??DEFAULT_VIDEO_ASPECT);
  const [visible,setVisible]=useState(immediate),[basic,setBasic]=useState(instagramFallback||immediate),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0),[basicHeight,setBasicHeight]=useState(800);
  useEffect(()=>{
    if(offlinePresentation||media?.provider!=="instagram"||!container.current)return;
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"100px"});
    observer.observe(container.current);return()=>observer.disconnect();
  },[media?.provider,media?.url]);
  useEffect(()=>{
    if(offlinePresentation||!visible||basic||media?.provider!=="instagram")return;
    let active=true;
    const timer=setTimeout(()=>{if(active&&!container.current?.querySelector("iframe"))setBasic(true);},14000);
    loadInstagram().then(()=>{if(active)(window as InstagramWindow).instgrm?.Embeds.process();}).catch(()=>{if(active)setBasic(true);});
    return()=>{active=false;clearTimeout(timer);};
  },[visible,basic,attempt,media?.provider,media?.url]);
  useEffect(()=>{
    const host=container.current;if(offlinePresentation||!host||media?.provider!=="instagram")return;
    function labelPlayer(){host?.querySelectorAll("iframe").forEach(frame=>{frame.title=`${title} — Instagram video`;});}
    const observer=new MutationObserver(labelPlayer);observer.observe(host,{childList:true,subtree:true});labelPlayer();
    const resize=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width)setBasicHeight(Math.round(Math.min(width,540)*1.25+182));});resize.observe(host);
    return()=>{observer.disconnect();resize.disconnect();};
  },[media?.provider,media?.url,title]);
  function retry(){setFailed(false);setBasic(true);setAttempt(n=>n+1);}
  if(!media)return <p className="embed-status">Video unavailable.</p>;
  if(offlinePresentation){const local=offlineFilm(url);return <div className="offline-film">{local.clip?<video src={local.clip} poster={local.poster} controls autoPlay={autoplay} muted={autoplay} playsInline loop aria-label={`${title} — offline playback sample`}/>:local.poster?<img src={local.poster} alt={`${title} — video cover`}/>:null}<p>{local.clip?"Offline sample · Full film needs internet.":"Full film needs internet."}</p></div>;}
  if(media.provider==="instagram")return <div ref={container} className="social-video-embed" aria-label={title}>
    {failed?<div className="embed-failure" role="alert"><p>Instagram is unavailable in this browser right now.</p><button type="button" onClick={retry}>Retry player</button></div>:basic?<div className="instagram-basic-shell"><div className="basic-player-actions"><button type="button" onClick={retry} aria-label="Retry Instagram player" title="Retry player"><RotateCw size={18}/></button></div><iframe key={`${media.url}-${attempt}`} className="instagram-media instagram-basic-player" title={`${title} — Instagram video`} src={instagramEmbedUrl(media.url)!} height={basicHeight} width="100%" loading="eager" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onError={()=>setFailed(true)}/></div>:visible?<blockquote key={`${media.url}-${attempt}`} className="instagram-media" data-instgrm-permalink={media.url} data-instgrm-version="14"><p className="embed-status" role="status">Loading Instagram…</p></blockquote>:<p className="embed-status" role="status">Loading player…</p>}
  </div>;
  const source=media.src!+(autoplay&&!["linkedin","drive"].includes(media.provider)?`${media.src!.includes("?")?"&":"?"}autoplay=1`:"");
  const player=<iframe title={title} src={source} loading={autoplay||immediate?"eager":"lazy"} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>;
  // Drive's inner player has a 300px minimum height. A shorter outer iframe
  // clips its picture and controls instead of scaling the complete player.
  return media.provider==="drive"?<DrivePlayer aspect={aspect}>{player}</DrivePlayer>:player;
}
