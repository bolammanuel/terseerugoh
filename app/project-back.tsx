"use client";
import {useEffect,useState} from "react";
import {ArrowLeft} from "lucide-react";
import {portfolioReturnPath} from "../lib/back-navigation";

export default function ProjectBack({fallback="/work",label="Back to projects"}:{fallback?:string;label?:string}){
  const [previous,setPrevious]=useState<string|null>(null);
  useEffect(()=>{
    const source=portfolioReturnPath(document.referrer,location.origin,"");
    if(source&&source!==location.pathname+location.search+location.hash)setPrevious(source);
  },[]);
  return <div className="project-back-row"><a className="project-back-icon" href={previous||fallback} aria-label={label} title="Back" onClick={event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(previous&&window.history.length>1){event.preventDefault();window.history.back();}
  }}><ArrowLeft size={21} aria-hidden="true"/></a></div>;
}
