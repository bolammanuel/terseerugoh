"use client";
import {useEffect,useRef,useState,type CSSProperties} from "react";
import {optimizedImage} from "../lib/portfolio-data";

/** Two image layers slide horizontally; the current one enters only after loading. */
export default function SlidingPhoto({src,previous=null,direction=1,width=800,description="",onReady,onError,showError=false}:{src:string;previous?:string|null;direction?:number;width?:number;description?:string;onReady?:()=>void;onError?:()=>void;showError?:boolean}){
  const image=useRef<HTMLImageElement>(null),callbacks=useRef({onReady,onError});callbacks.current={onReady,onError};
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  function loaded(){setReady(true);callbacks.current.onReady?.();}
  function failure(){setFailed(true);callbacks.current.onError?.();}
  useEffect(()=>{if(image.current?.complete){if(image.current.naturalWidth)loaded();else failure();}},[]);
  return <span className={`photo-slide ${previous?"has-previous":""} ${ready?"is-ready":""} ${failed?"is-failed":""}`} aria-busy={!ready&&!failed} style={{"--slide-from":`${direction*100}%`,"--slide-to":`${direction*-100}%`} as CSSProperties}>
    {previous&&<span className="photo-slide-layer photo-slide-previous-layer"><img className="photo-slide-previous" src={optimizedImage(previous,width)} alt="" aria-hidden="true" draggable={false}/></span>}
    <span className="photo-slide-layer photo-slide-current-layer"><img ref={image} className="photo-slide-current" src={optimizedImage(src,width)} alt={description} onLoad={loaded} onError={failure} draggable={false}/></span>
    {failed&&showError&&<span className="viewer-photo-error" role="status">This photograph couldn’t load. Use the arrows to continue.</span>}
  </span>;
}
