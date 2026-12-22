"use client";
import {useState,useEffect,useRef,type ReactNode} from "react";
import {X,Mail,ChevronUp} from "lucide-react";
import {InstagramIcon,LinkedInIcon} from "./brand-icons";
import {profileDisplayName,contactHeading,contactEmails,socialProfiles} from "../lib/profile-presentation";
import ProfileContactLinks from "./profile-contact-links";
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
  const socials=socialProfiles(settings).map(s=>({...s,icon:s.kind==="linkedin"?<LinkedInIcon/>:<InstagramIcon/>}));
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
    <header className="site-header"><a className="wordmark public-wordmark" href="/" aria-label={`${profileDisplayName(settings.name)} home`}>{profileDisplayName(settings.name).toUpperCase()}</a><div className="header-discipline">{settings.tagline}</div><nav id="main-navigation" className={mobileNav?"mobile-open":""} aria-label="Main navigation" inert={compactNav&&!mobileNav} aria-hidden={compactNav&&!mobileNav?true:undefined}><a href="/" className={page==="home"?"active":""} aria-current={page==="home"?"page":undefined}>Home</a><a href="/work" className={page==="work"?"active":""} aria-current={page==="work"?"page":undefined}>The work</a><a href="/behind-the-lens" aria-current={page==="about"?"page":undefined} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();openPanel("about");}}}>Behind the lens</a><a href="/contact" className="nav-contact" aria-current={page==="contact"?"page":undefined} onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();openPanel("contact");}}}>Contact</a></nav><button ref={menuButton} aria-controls="main-navigation" className="menu-toggle icon-button" onClick={()=>setMobileNav(open=>!open)} aria-expanded={mobileNav} aria-label={mobileNav?"Close navigation":"Open navigation"}><span className="menu-toggle-glyph" aria-hidden="true"><span/><span/></span></button></header>
    <main id="main-content" tabIndex={-1}>{children}</main>
    <footer ref={footerRef} className="site-footer"><a href="/" className="wordmark public-wordmark">{profileDisplayName(settings.name).toUpperCase()}</a><nav className="footer-links" aria-label="Footer navigation"><a href="/work">Work</a><a href="/contact" onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();setPanel("contact");}}}>Contact</a></nav><p className="footer-copyright">© 2026</p>{socials.length>0&&<nav className="footer-socials" aria-label="Social profiles">{socials.map(social=><a className="footer-social-link" key={social.label} href={social.url} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}>{social.icon}</a>)}</nav>}</footer>
    {footerVisible&&<a className="back-to-top floating-back-to-top" href="#top" onClick={()=>document.getElementById("top")?.focus({preventScroll:true})} aria-label="Back to top" title="Back to top"><ChevronUp size={24} aria-hidden="true"/></a>}
    {panel&&<InfoOverlay label={panel==="about"?"Behind the lens":"Get in touch"} onClose={()=>setPanel(null)}><div className="info-layout"><div className="info-image"><img className={panel==="about"?"owner-portrait":"wedding-portrait"} src={panel==="about"?"/images/terseer-ugoh-headshot.jpg":"/images/wedding2.jpg"} alt={panel==="about"?"Terseer Ugoh":"A close-up of a couple holding hands, with an engagement ring and turquoise embroidered wedding attire."}/></div><div className="info-content"><h2>{panel==="about"?"About.":"Contact."}</h2><p>{panel==="about"?settings.bio:contactHeading(settings)}</p><ProfileContactLinks settings={settings}/>{!contactEmails(settings).length&&!whatsapp&&<div className="contact-pending"><Mail size={20}/><p>Contact details coming soon.</p></div>}<div className="profile-social-links">{socials.map(social=><a key={social.label} href={social.url} target="_blank" rel="noreferrer">{social.icon}{social.label}</a>)}</div>{settings.location&&<span className="info-footnote">{settings.location}</span>}</div></div></InfoOverlay>}
  </div>;
}
