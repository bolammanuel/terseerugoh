"use client";
import {useState,useEffect,useRef,type FormEvent} from "react";
import {LoaderCircle,Check} from "lucide-react";

type Account={configured:boolean;username:string;requiresCurrentPassword:boolean};
export default function AccountSettings(){
  const [account,setAccount]=useState<Account|null>(null),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[confirmPassword,setConfirm]=useState(""),[currentPassword,setCurrent]=useState(""),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const errorRef=useRef<HTMLDivElement>(null);
  async function load(){try{const response=await fetch("/api/studio/account",{cache:"no-store"});const data=await response.json() as Account&{error?:string};if(!response.ok)throw new Error(data.error||"Unable to open account settings.");setAccount(data);setUsername(data.username);}catch(e){setError((e as Error).message);}}
  useEffect(()=>{load();},[]);
  async function save(event:FormEvent){event.preventDefault();setError("");setMessage("");setBusy(true);try{
    if(password!==confirmPassword)throw new Error("The passwords do not match.");
    const response=await fetch("/api/studio/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password,confirmPassword,currentPassword})});
    const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||"Unable to save account details.");
    setPassword("");setConfirm("");setCurrent("");await load();setMessage("Login saved. Other sessions have been signed out.");
  }catch(e){setError((e as Error).message);requestAnimationFrame(()=>errorRef.current?.focus());}finally{setBusy(false);}}
  return <><div className="studio-heading"><div><h1>Admin access<span className="gold">.</span></h1></div></div>{error&&<div className="studio-alert" role="alert" tabIndex={-1} ref={errorRef}>{error}</div>}{!account&&!error&&<p role="status">Opening account settings…</p>}{account&&<form className="studio-account-form" onSubmit={save}><label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={64} pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,63}" value={username} onChange={e=>setUsername(e.target.value)}/></label>{account.requiresCurrentPassword&&<label>Current password<input type="password" name="current-password" autoComplete="current-password" required maxLength={128} value={currentPassword} onChange={e=>setCurrent(e.target.value)}/></label>}<label>{account.configured?"New password":"Password"}<input type="password" name="new-password" autoComplete="new-password" required minLength={15} maxLength={128} aria-describedby="studio-password-help" value={password} onChange={e=>setPassword(e.target.value)}/></label><p className="studio-field-help" id="studio-password-help">15–128 characters.</p><label>Confirm password<input type="password" name="confirm-password" autoComplete="new-password" required minLength={15} maxLength={128} value={confirmPassword} onChange={e=>setConfirm(e.target.value)}/></label><button className="gold-button" disabled={busy}>{busy?<LoaderCircle size={18} className="spin" aria-hidden="true"/>:<Check size={18} aria-hidden="true"/>}{busy?"Saving…":account.configured?"Update login":"Create login"}</button>{message&&<p role="status" className="studio-account-success">{message}</p>}</form>}</>;
}
