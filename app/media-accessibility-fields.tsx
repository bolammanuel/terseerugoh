"use client";
import type {FilmAccessibility} from "../lib/media-accessibility";
export default function MediaAccessibilityFields({value={},onChange,label="Video accessibility"}:{value?:FilmAccessibility;onChange:(value:FilmAccessibility)=>void;label?:string}){
  return <details className="media-accessibility-fields"><summary>{label}</summary>
    <p>Enable accurate captions on the video platform. A transcript and an audio-described version can be added here when needed.</p>
    <label>Film title<input value={value.title||""} maxLength={150} onChange={e=>onChange({...value,title:e.target.value})}/></label>
    <label>Transcript<textarea rows={5} value={value.transcript||""} maxLength={20000} onChange={e=>onChange({...value,transcript:e.target.value})}/></label>
    <label>Audio-described video link<input type="url" value={value.audioDescriptionUrl||""} placeholder="https://…" onChange={e=>onChange({...value,audioDescriptionUrl:e.target.value})}/></label>
    <label className="check-label"><input type="checkbox" checked={value.captionsReviewed===true} onChange={e=>onChange({...value,captionsReviewed:e.target.checked})}/> Captions checked on the video platform</label>
  </details>;
}
