"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {Check,LoaderCircle,Plus,Trash2} from "lucide-react";
import {cleanReview,MAX_REVIEWS,type Review} from "../../lib/reviews";
import AccessibleDialog from "../accessible-dialog";

type ReviewList={reviews:Review[];revision:number};
async function request(method="GET",body?:unknown):Promise<ReviewList>{
  const response=await fetch("/api/studio/reviews",{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
  const result=await response.json() as ReviewList&{error?:string};
  if(!response.ok)throw new Error(result.error||"Unable to save reviews. Please try again.");
  return result;
}
const draft=():Review=>({id:crypto.randomUUID(),name:"",quote:"",attribution:"",email:"",published:false});

export default function StudioReviews({onEditingChange}:{onEditingChange:(editing:boolean)=>void}){
  const [data,setData]=useState<ReviewList|null>(null),[edit,setEdit]=useState<Review|null>(null),[remove,setRemove]=useState<Review|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const errorRef=useRef<HTMLDivElement>(null),nameRef=useRef<HTMLInputElement>(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;void load();return()=>{mounted.current=false;onEditingChange(false);};},[onEditingChange]);
  useEffect(()=>{onEditingChange(!!edit||!!remove||busy);},[edit,remove,busy,onEditingChange]);
  useEffect(()=>{if(error)errorRef.current?.focus();},[error]);
  useEffect(()=>{if(edit)nameRef.current?.focus();},[edit?.id]);
  async function load(){
    setError("");
    try{const next=await request();if(mounted.current)setData(next);}
    catch(failure){if(mounted.current)setError((failure as Error).message);}
  }
  function open(review:Review){setEdit({...review});setError("");setNotice("");}
  async function save(published:boolean){
    if(!edit||!data||busy)return;
    setError("");let review:Review;
    try{review=cleanReview({...edit,published});}catch(failure){setError((failure as Error).message);return;}
    setBusy(true);
    try{setData(await request("POST",{review,revision:data.revision}));setEdit(null);setNotice(published?"Review published.":"Draft saved.");}
    catch(failure){setError((failure as Error).message);}
    finally{setBusy(false);}
  }
  async function deleteReview(){
    if(!remove||!data||busy)return;setBusy(true);setError("");
    try{setData(await request("DELETE",{id:remove.id,revision:data.revision}));setRemove(null);setNotice("Review removed.");}
    catch(failure){setRemove(null);setError((failure as Error).message);}
    finally{setBusy(false);}
  }
  function submit(event:FormEvent){event.preventDefault();void save(true);}
  return <section className="studio-reviews"><div className="studio-heading"><h1>Reviews<span className="gold">.</span></h1>{data&&!edit&&<button type="button" className="gold-button" disabled={busy||data.reviews.length>=MAX_REVIEWS} onClick={()=>open(draft())}><Plus size={18} aria-hidden="true"/> Add review</button>}</div>
    {error&&<div className="studio-alert" role="alert" tabIndex={-1} ref={errorRef}>{error}<button type="button" disabled={busy} onClick={()=>void load()}>Reload reviews</button></div>}
    {notice&&<p className="studio-account-success" role="status">{notice}</p>}
    {!data&&!error&&<p role="status">Loading reviews…</p>}
    {edit&&<form className="studio-review-editor" onSubmit={submit}><p className="field-hint">Use feedback approved for display.</p><label>Reviewer’s name<input ref={nameRef} value={edit.name} required maxLength={100} disabled={busy} onChange={event=>setEdit({...edit,name:event.target.value})}/></label><label>Role or company (optional)<input value={edit.attribution} maxLength={150} disabled={busy} onChange={event=>setEdit({...edit,attribution:event.target.value})}/></label><label>Review<textarea rows={6} required maxLength={1500} value={edit.quote} disabled={busy} onChange={event=>setEdit({...edit,quote:event.target.value})}/></label><details><summary>Email (optional, public)</summary><label>Email address<input type="email" value={edit.email} maxLength={200} disabled={busy} onChange={event=>setEdit({...edit,email:event.target.value})}/></label></details><div className="studio-review-actions"><button type="button" className="secondary-button" disabled={busy} onClick={()=>{setEdit(null);setError("");}}>Cancel</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>void save(false)}>Save draft</button><button type="submit" className="gold-button" disabled={busy}>{busy?<LoaderCircle size={17} className="spin" aria-hidden="true"/>:<Check size={17} aria-hidden="true"/>} Publish review</button></div></form>}
    {data&&!edit&&data.reviews.length===0&&<p className="field-hint">No reviews yet. Publish client feedback to replace the homepage samples.</p>}
    {data&&!edit&&<div className="studio-review-list">{data.reviews.map(review=><article key={review.id} className="studio-review-item"><div className="studio-review-item-top"><div><h2>{review.name}</h2>{review.attribution&&<p>{review.attribution}</p>}</div><span className={`publish-status ${review.published?"published":""}`}>{review.published?"Published":"Draft"}</span></div><blockquote>{review.quote}</blockquote><div className="studio-review-actions"><button type="button" className="secondary-button" disabled={busy} onClick={()=>open(review)} aria-label={`Edit review by ${review.name}`}>Edit review</button><button type="button" className="row-action delete-action" disabled={busy} onClick={()=>{setError("");setRemove(review);}} aria-label={`Remove review by ${review.name}`}><Trash2 size={18} aria-hidden="true"/></button></div></article>)}</div>}
    {remove&&<AccessibleDialog className="dialog-backdrop" labelledBy="remove-review-title" describedBy="remove-review-description" alert onRequestClose={()=>{if(!busy)setRemove(null);}}><div className="confirm-dialog"><h2 id="remove-review-title">Remove review?</h2><p id="remove-review-description">The review by {remove.name} will be removed.</p><div><button type="button" data-dialog-initial-focus disabled={busy} onClick={()=>setRemove(null)}>Keep review</button><button type="button" className="danger-button" disabled={busy} onClick={()=>void deleteReview()}>{busy?"Removing…":"Remove review"}</button></div></div></AccessibleDialog>}
  </section>;
}
