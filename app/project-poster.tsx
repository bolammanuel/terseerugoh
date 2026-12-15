"use client";
import {useState,useEffect,useRef} from "react";
import {Film} from "lucide-react";
import {optimizedImage,videoDetails} from "../lib/portfolio-data";
import {offlinePresentation,offlineFilm} from "../lib/presentation";
export default function ProjectPoster({cover,videoUrl,fallbackCover,fallbackLabel,alt="",width=900,className=""}:{cover?:string;videoUrl?:string;fallbackCover?:string;fallbackLabel?:string;alt?:string;width?:number;className?:string}){
  const [failed,setFailed]=useState<string[]>([]),image=useRef<HTMLImageElement>(null);
  const media=videoUrl?videoDetails(videoUrl):null;
  const automatic=media?`/api/video-cover?video=${encodeURIComponent(media.url)}`:"";
  const primary=cover||(offlinePresentation?offlineFilm(videoUrl||"").poster:automatic);
  const src=primary&&!failed.includes(primary)?primary:fallbackCover&&!failed.includes(fallbackCover)?fallbackCover:"";
  useEffect(()=>{if(src&&image.current?.complete&&image.current.naturalWidth===0)setFailed(previous=>previous.includes(src)?previous:[...previous,src]);},[src]);
  return src?<img ref={image} className={className} src={optimizedImage(src,width)} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(previous=>[...previous,src])}/>:<span className={`film-poster ${className}`} role={alt?"img":undefined} aria-label={alt||undefined} aria-hidden={!alt}><Film size={48} strokeWidth={1}/>{fallbackLabel&&<small>{fallbackLabel}</small>}</span>;
}
