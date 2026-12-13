"use client";
import {useEffect,useRef,type ReactNode} from "react";
let openDialogs=0;
let unlockPage:(()=>void)|undefined;
function lockPage(){
  if(openDialogs++===0){
    const body=document.body,x=window.scrollX,y=window.scrollY,opener=document.activeElement as HTMLElement|null;
    const saved={position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,overflow:body.style.overflow};
    Object.assign(body.style,{position:"fixed",top:`-${y}px`,left:`-${x}px`,width:"100%",overflow:"hidden"});
    unlockPage=()=>{Object.assign(body.style,saved);window.scrollTo({left:x,top:y,behavior:"instant"});queueMicrotask(()=>{if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});});};
  }
  return()=>{if(--openDialogs===0){unlockPage?.();unlockPage=undefined;}};
}
// Browser-native modal isolation also covers nested confirmations and video frames.
export default function AccessibleDialog({children,className,label,labelledBy,describedBy,onRequestClose,state,alert=false,initialFocus,closeOnBackdrop=false}:{
  children:ReactNode;className:string;label?:string;labelledBy?:string;describedBy?:string;onRequestClose:()=>void;
  state?:string;alert?:boolean;initialFocus?:string;closeOnBackdrop?:boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null),close=useRef(onRequestClose);close.current=onRequestClose;
  useEffect(()=>{
    const node=dialog.current;if(!node)return;
    const before=document.activeElement as HTMLElement|null,unlock=lockPage();
    node.showModal();
    const target=node.querySelector<HTMLElement>(initialFocus||'[data-dialog-initial-focus],button:not(:disabled),[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="-1"]');
    target?.focus({preventScroll:true});
    return()=>{
      node.close();unlock();
      if(before?.isConnected&&before.getClientRects().length)before.focus({preventScroll:true});
      else if(document.activeElement===document.body)document.querySelector<HTMLElement>('#main-content,#studio-main')?.focus({preventScroll:true});
    };
  },[initialFocus]);
  return <dialog ref={dialog} className={`a11y-dialog ${className}`} role={alert?"alertdialog":undefined} aria-modal="true" aria-label={label} aria-labelledby={labelledBy} aria-describedby={describedBy} data-state={state}
    onCancel={event=>{event.preventDefault();close.current();}}
    onClick={event=>{if(closeOnBackdrop&&event.target===event.currentTarget)close.current();}}
    onKeyDown={event=>{
      if(event.key!=="Tab")return;
      const nodes=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),iframe,[tabindex="0"]')||[])
        .filter(node=>node.tabIndex>=0&&node.getClientRects().length&&!node.closest('[hidden],[inert]'));
      const first=nodes[0],last=nodes.at(-1),active=document.activeElement;
      if(!first){event.preventDefault();return;}
      if(event.shiftKey&&(active===first||!nodes.includes(active as HTMLElement))){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&(active===last||!nodes.includes(active as HTMLElement))){event.preventDefault();first.focus();}
    }}>{children}</dialog>;
}
