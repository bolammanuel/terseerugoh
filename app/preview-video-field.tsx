"use client";
import {useEffect,useId,useRef,useState} from "react";
import {Upload,Check,LoaderCircle} from "lucide-react";
import {isPreviewClip} from "../lib/portfolio-data";
import {importPreviewLink,uploadPreviewFile} from "../lib/preview-video-client";

export default function PreviewVideoField({value,onChange,connected,disabled=false,onBusyChange,label="Preview video"}:{value:string;onChange:(url:string)=>void;connected:boolean;disabled?:boolean;onBusyChange?:(busy:boolean)=>void;label?:string}){
  const id=useId(),input=useRef<HTMLInputElement>(null),operation=useRef<AbortController|null>(null);
  const changed=useRef(onChange),busyChanged=useRef(onBusyChange),mounted=useRef(true);
  changed.current=onChange;busyChanged.current=onBusyChange;
  const [driveUrl,setDriveUrl]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState<number|null>(null),[status,setStatus]=useState(''),[error,setError]=useState('');
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;operation.current?.abort();busyChanged.current?.(false);};},[]);
  async function add(file?:File){
    if(busy||disabled||!connected)return;
    const controller=new AbortController();operation.current=controller;setBusy(true);busyChanged.current?.(true);setError('');setProgress(null);setStatus(file?'Uploading preview…':'Importing preview…');
    try{
      const result=file?await uploadPreviewFile(file,controller.signal,percent=>{if(mounted.current){setProgress(percent);setStatus(percent===100?'Preparing preview…':`Uploading ${percent}%…`);}}):await importPreviewLink(driveUrl.trim(),controller.signal);
      if(mounted.current&&!controller.signal.aborted){changed.current(result.url);setDriveUrl('');setStatus('Preview ready. Save to keep this change.');}
    }catch(failure){
      if(mounted.current){if(controller.signal.aborted||(failure as Error).name==='AbortError')setStatus('Cancelled.');else{setStatus('');setError(failure instanceof Error?failure.message:'The preview could not be added.');}}
    }finally{
      if(mounted.current){setBusy(false);setProgress(null);busyChanged.current?.(false);if(input.current)input.current.value='';}
      operation.current=null;
    }
  }
  return <section className="preview-video-field" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{label}</h4>
    {!connected&&<p className="field-hint">Connect Cloudinary to add preview videos.</p>}
    <label htmlFor={`${id}-drive`}>Preview Drive link</label>
    <div className="preview-import-row"><input id={`${id}-drive`} type="text" inputMode="url" autoCapitalize="none" autoComplete="off" value={driveUrl} onChange={event=>setDriveUrl(event.target.value)} placeholder="Paste the short preview clip’s Drive link" disabled={disabled||busy||!connected} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(driveUrl.trim())void add();}}}/><button type="button" className="secondary-button" onClick={()=>void add()} disabled={disabled||busy||!connected||!driveUrl.trim()}>Import preview</button></div>
    <input ref={input} type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden onChange={event=>{const file=event.target.files?.[0];if(file)void add(file);}}/>
    <div className="preview-upload-row"><button type="button" className="secondary-button" disabled={disabled||busy||!connected} onClick={()=>input.current?.click()}><Upload size={17} aria-hidden="true"/> Upload preview</button><span className="field-hint">MP4, MOV or WebM · Up to 50 MB</span></div>
    <p className="field-hint">Imports and uploads use the first 15 seconds, without sound.</p>
    {busy&&<div className="preview-upload-progress"><progress aria-label="Preview upload progress" max={100} value={progress===null||progress===100?undefined:progress}/><button type="button" onClick={()=>operation.current?.abort()}>Cancel</button></div>}
    {status&&<p className="preview-upload-status" role="status">{busy?<LoaderCircle size={16} className="spin" aria-hidden="true"/>:value?<Check size={16} aria-hidden="true"/>:null}{status}</p>}
    {error&&<p className="preview-upload-error" role="alert">{error}</p>}
    {isPreviewClip(value)&&<div className="current-preview"><video key={value} src={value} controls muted playsInline preload="metadata" aria-label={`${label} playback`}/><button type="button" className="preview-remove" disabled={disabled||busy} onClick={()=>{onChange('');setError('');setStatus('Preview removed. Save to keep this change.');}}>Remove preview</button></div>}
    <details className="preview-url-settings"><summary>Use a video file URL</summary><label>Direct MP4 or WebM URL<input value={value} onChange={event=>onChange(event.target.value)} placeholder="https://…/preview.mp4" disabled={disabled||busy}/></label></details>
  </section>;
}
