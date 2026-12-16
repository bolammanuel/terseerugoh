"use client";
import {useEffect,useState} from "react";
import {DEFAULT_VIDEO_ASPECT,knownVideoAspect,driveAspectThumbnail,videoAspect} from "../lib/video-frame";

// Supplied films have verified proportions. New Drive films use the original
// automatic thumbnail, never a separately cropped cover chosen in the studio.
export function useVideoAspect(url:string,preferred?:number){
  const known=preferred||knownVideoAspect(url);
  const [detected,setDetected]=useState<{url:string;aspect:number}|null>(null);
  useEffect(()=>{
    const thumbnail=driveAspectThumbnail(url);if(known||!thumbnail)return;
    let active=true;const image=new Image();
    image.onload=()=>{if(active&&image.naturalWidth&&image.naturalHeight)setDetected({url,aspect:videoAspect(image.naturalWidth/image.naturalHeight)});};
    image.src=thumbnail;
    return()=>{active=false;image.onload=null;};
  },[url,known]);
  return known||(detected?.url===url?detected.aspect:DEFAULT_VIDEO_ASPECT);
}
