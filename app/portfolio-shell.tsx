"use client";
import {useState,useEffect,useRef,type ReactNode} from "react";
import {X,Mail,ChevronUp,MessageCircle} from "lucide-react";
import {InstagramIcon,LinkedInIcon} from "./brand-icons";
import AccessibleDialog from "./accessible-dialog";
import type {StudioSettings} from "../lib/portfolio-data";

function InfoOverlay({children,onClose,label}:{children:ReactNode;onClose:()=>void;label:string}){
  return <AccessibleDialog className="overlay info-overlay" label={label} onRequestClose={onClose}><button className="close-overlay icon-button" onClick={onClose} aria-label="Close"><X size={23} aria-hidden="true"/></button>{children}</AccessibleDialog>;
}

export function useReveal(key:string|number=""){
  useEffect(()=>{
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");observer.unobserve(e.target);}}),{threshold:.06});
    document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
    return()=>observer.disconnect();
  },[key]);
}

export default function PortfolioShell({settings,page,children}:{settings:StudioSettings;page:"home"|"work"|"about"|"contact";children:ReactNode}){
  const [panel,setPanel]=useState<"about"|"contact"|null>(null),[mobileNav,setMobileNav]=useState(false),[compactNav,setCompactNav]=useState(false),[footerVisible,setFooterVisible]=useState(false);
  const footerRef=useRef<HTMLElement>(null);
  useEffect(()=>{const footer=footerRef.current;if(!footer)return;const observer=new IntersectionObserver(([entry])=>setFooterVisible(entry.isIntersecting),{threshold:0});observer.observe(footer);return()=>observer.disconnect();},[]);
  const socials=[
    {url:settings.instagram,label:"Instagram",icon:<InstagramIcon/>},
    {url:settings.instagramSecondary,label:"Personal Instagram",icon:<InstagramIcon/>},
    {url:settings.linkedin,label:"LinkedIn",icon:<LinkedInIcon/>},
  ].filter(social=>!!social.url);
  const whatsapp=settings.phone?`https://wa.me/${settings.phone.replace(/\D/g,"")}`:"";
  const menuButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const breakpoint=window.matchMedia("(max-width: 800px)");
    function resize(){setCompactNav(breakpoint.matches);if(!breakpoint.matches)setMobileNav(false);}
    resize();breakpoint.addEventListener("change",resize);
    return()=>breakpoint.removeEventListener("change",resize);
  },[]);
  useEffect(()=>{
    if(!mobileNav)return;
    function key(event:KeyboardEvent){if(event.key==="Escape"){setMobileNav(false);menuButton.current?.focus();}}
    document.addEventListener("keydown",key);
    return()=>document.removeEventListener("keydown",key);
  },[mobileNav]);
  function openPanel(kind:"about"|"contact"){
    // Restore focus to the visible menu control when a mobile overlay closes.
    if(compactNav&&mobileNav)menuButton.current?.focus({preventScroll:true});
    setMobileNav(false);setPanel(kind);
  }
  return <div id="top" className={page==="contact"?"contact-page":undefined} tabIndex={-1}>
    <a className="skip-link" href="#main-content" onClick={()=>document.getElementById("main-content")?.focus()}>Skip to content</a>
    <header className="site-header"><a className="wordmark" href="/" aria-label={`${settings.name} home`}>{settings.name}</a><div className="header-discipline">{settings.tagline}</div><nav id="main-navigation" className={mobileNav?"mobile-open":""} aria-label="Main navigation" inert={compactNav&&!mobileNav} aria-hidden={compactNav&&!mobileNav?true:undefined}><a href="/" className={page==="home"?"active":""} aria-current={page==="home"?"page":undefined}>Home</a><a href="/work" className={page==="work"?"active":""} aria-current={page==="work"?"page":undefined}>The work</a><a href="/behind-the-lens" aria-current={page==="about"?"page":undefined} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();openPanel("about");}}}>Behind the lens</a><a href="/contact" className="nav-contact" aria-current={page==="contact"?"page":undefined} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();openPanel("contact");}}}>Contact</a></nav><button ref={menuButton} aria-controls="main-navigation" className="menu-toggle icon-button" onClick={()=>setMobileNav(open=>!open)} aria-expanded={mobileNav} aria-label={mobileNav?"Close navigation":"Open navigation"}><span className="menu-toggle-glyph" aria-hidden="true"><span/><span/></span></button></header>
    <main id="main-content" tabIndex={-1}>{children}</main>
    <footer ref={footerRef} className="site-footer"><a href="/" className="wordmark">{settings.name}</a><nav className="footer-links" aria-label="Footer navigation"><a href="/work">Work</a><a href="/contact" onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();setPanel("contact");}}}>Contact</a></nav><p className="footer-copyright">© 2026</p>{socials.length>0&&<nav className="footer-socials" aria-label="Social profiles">{socials.map(social=><a className="footer-social-link" key={social.label} href={social.url} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}>{social.icon}</a>)}</nav>}</footer>
    {footerVisible&&<a className="back-to-top floating-back-to-top" href="#top" onClick={()=>document.getElementById("top")?.focus({preventScroll:true})} aria-label="Back to top" title="Back to top"><ChevronUp size={24} aria-hidden="true"/></a>}
    {panel&&<InfoOverlay label={panel==="about"?"Behind the lens":"Get in touch"} onClose={()=>setPanel(null)}><div className="info-layout"><div className="info-image"><img className={panel==="about"?"owner-portrait":"wedding-portrait"} src={panel==="about"?"/images/terseer-ugoh-headshot.jpg":"/images/wedding2.jpg"} alt={panel==="about"?"Terseer Ugoh":"A close-up of a couple holding hands, with an engagement ring and turquoise embroidered wedding attire."}/></div><div className="info-content"><h2>{panel==="about"?"About.":"Contact."}</h2><p>{panel==="about"?settings.bio:settings.businessName||"Let’s discuss your next project."}</p><div className="profile-contact-links">{settings.email&&<a className="contact-button" href={`mailto:${settings.email}`}><Mail size={18} aria-hidden="true"/>{settings.email}</a>}{whatsapp&&<a className="contact-button" href={whatsapp} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${settings.phone}`}><MessageCircle size={18} aria-hidden="true"/>WhatsApp · {settings.phone}</a>}</div>{!settings.email&&!whatsapp&&<div className="contact-pending"><Mail size={20}/><p>Contact details coming soon.</p></div>}<div className="profile-social-links">{socials.map(social=><a key={social.label} href={social.url} target="_blank" rel="noreferrer">{social.icon}{social.label}</a>)}</div>{settings.location&&<span className="info-footnote">{settings.location}</span>}</div></div></InfoOverlay>}
  </div>;
}
