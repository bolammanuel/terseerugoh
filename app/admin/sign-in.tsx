"use client";
import {useState,useRef,type FormEvent} from "react";
import {LoaderCircle} from "lucide-react";

export default function AdminLogin({name}:{name:string}){
  const [username,setUsername]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const errorRef=useRef<HTMLDivElement>(null);
  async function submit(event:FormEvent){event.preventDefault();setError("");setBusy(true);try{
    const response=await fetch("/api/studio/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
    const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Unable to sign in.");
    window.location.assign("/admin");
  }catch(e){setError((e as Error).message);setBusy(false);requestAnimationFrame(()=>errorRef.current?.focus());}}
  return <main className="studio-login" id="main-content"><div className="studio-login-card"><a href="/" className="studio-login-brand">{name}</a><h1>Studio sign in<span className="gold">.</span></h1><p>Manage your work.</p><form onSubmit={submit} className="studio-account-form">{error&&<div className="studio-alert" role="alert" ref={errorRef} tabIndex={-1}>{error}</div>}<label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={64} required value={username} onChange={e=>setUsername(e.target.value)}/></label><label>Password<input name="password" type="password" autoComplete="current-password" maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="gold-button" disabled={busy}>{busy?<><LoaderCircle size={18} className="spin" aria-hidden="true"/> Signing in…</>:"Sign in"}</button></form><a href="/" className="studio-login-back">Back to portfolio</a><details className="studio-login-help"><summary>Need help signing in?</summary><p>Ask the portfolio owner to set up or reset your access.</p><a href="/signin-with-chatgpt?return_to=%2Fadmin">Owner access</a></details></div></main>;
}
