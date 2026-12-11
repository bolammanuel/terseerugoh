"use client";
import {useState,useEffect,useRef,type ReactNode} from "react";
import {X,Mail,Camera,ChevronUp,MessageCircle,ExternalLink} from "lucide-react";
import type {StudioSettings} from "../lib/portfolio-data";

function InfoOverlay({children,onClose,label}:{children:ReactNode;onClose:()=>void;label:string}){
  const ref=useRef<HTMLDivElement>(null),close=useRef(onClose);close.current=onClose;
  useEffect(()=>{
    const before=document.activeElement as HTMLElement,overflow=document.body.style.overflow;
    document.body.style.overflow="hidden";ref.current?.focus();
    function key(e:KeyboardEvent){
      if(e.key==="Escape")close.current();
      if(e.key==="Tab"){
        const nodes=ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],[tabindex="0"]');
        if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];
        if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    }
    document.addEventListener("keydown",key);
    return()=>{document.body.style.overflow=overflow;document.removeEventListener("keydown",key);before?.focus({preventScroll:true});};
  },[]);
  return <div className="overlay info-overlay" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}><button className="close-overlay icon-button" onClick={onClose} aria-label="Close"><X size={23}/></button>{children}</div>;
}

export function useReveal(key:string|number=""){
  useEffect(()=>{
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");observer.unobserve(e.target);}}),{threshold:.06});
    document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
    return()=>observer.disconnect();
  },[key]);
}

export default function PortfolioShell({settings,page,children}:{settings:StudioSettings;page:"home"|"work";children:ReactNode}){
  const [panel,setPanel]=useState<"about"|"contact"|null>(null),[mobileNav,setMobileNav]=useState(false);
  const socials=[
    {url:settings.instagram,label:"Instagram",icon:<Camera size={18} aria-hidden="true"/>},
    {url:settings.instagramSecondary,label:"Personal Instagram",icon:<Camera size={18} aria-hidden="true"/>},
    {url:settings.linkedin,label:"LinkedIn",icon:<ExternalLink size={18} aria-hidden="true"/>},
  ].filter(social=>!!social.url);
  const whatsapp=settings.phone?`https://wa.me/${settings.phone.replace(/\D/g,"")}`:"";
  const menuButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!mobileNav)return;
    const breakpoint=window.matchMedia("(max-width: 800px)");
    function resize(){if(!breakpoint.matches)setMobileNav(false);}
    function key(event:KeyboardEvent){if(event.key==="Escape"){setMobileNav(false);menuButton.current?.focus();}}
    breakpoint.addEventListener("change",resize);document.addEventListener("keydown",key);
    return()=>{breakpoint.removeEventListener("change",resize);document.removeEventListener("keydown",key);};
  },[mobileNav]);
  return <main id="top" tabIndex={-1}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header"><a className="wordmark" href="/" aria-label={`${settings.name} home`}>{settings.name}</a><div className="header-discipline">{settings.tagline}</div><nav id="main-navigation" className={mobileNav?"mobile-open":""} aria-label="Main navigation"><a href="/" className={page==="home"?"active":""} aria-current={page==="home"?"page":undefined}>Home</a><a href="/work" className={page==="work"?"active":""} aria-current={page==="work"?"page":undefined}>The work</a><button onClick={()=>{setPanel("about");setMobileNav(false);}}>Behind the lens</button><button className="nav-contact" onClick={()=>{setPanel("contact");setMobileNav(false);}}>Contact <span className="contact-dot"/></button></nav><button ref={menuButton} aria-controls="main-navigation" className="menu-toggle icon-button" onClick={()=>setMobileNav(!mobileNav)} aria-expanded={mobileNav} aria-label={mobileNav?"Close navigation":"Open navigation"}>{mobileNav?<X/>:<span className="hamburger"/>}</button></header>
    <div id="main-content">{children}</div>
    <footer className="site-footer"><a href="/" className="wordmark">{settings.name}</a><div className="footer-links">{socials.map(social=><a key={social.label} href={social.url} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}>{social.icon}</a>)}<a href="/work">Work</a><button onClick={()=>setPanel("contact")}>Contact</button><a className="back-to-top" href="#top" aria-label="Back to top" title="Back to top"><ChevronUp size={24} aria-hidden="true"/></a></div></footer>
    {panel&&<InfoOverlay label={panel==="about"?"Behind the lens":"Get in touch"} onClose={()=>setPanel(null)}><div className="info-layout"><div className="info-image"><img className={panel==="about"?"owner-portrait":undefined} src={panel==="about"?"/images/terseer-ugoh-headshot.jpg":"/images/wedding2.jpg"} alt={panel==="about"?"Terseer Ugoh":"A couple together by the sea"}/></div><div className="info-content"><h2>{panel==="about"?"About.":"Contact."}</h2><p>{panel==="about"?settings.bio:settings.businessName||"Let’s discuss your next project."}</p><div className="profile-contact-links">{settings.email&&<a className="contact-button" href={`mailto:${settings.email}`}><Mail size={18} aria-hidden="true"/>{settings.email}</a>}{whatsapp&&<a className="contact-button" href={whatsapp} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${settings.phone}`}><MessageCircle size={18} aria-hidden="true"/>WhatsApp · {settings.phone}</a>}</div>{!settings.email&&!whatsapp&&<div className="contact-pending"><Mail size={20}/><p>Contact details coming soon.</p></div>}<div className="profile-social-links">{socials.map(social=><a key={social.label} href={social.url} target="_blank" rel="noreferrer">{social.icon}{social.label}</a>)}</div>{settings.location&&<span className="info-footnote">{settings.location}</span>}</div></div></InfoOverlay>}
  </main>;
}
