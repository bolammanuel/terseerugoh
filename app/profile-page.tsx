import {Mail,MessageCircle} from "lucide-react";
import {InstagramIcon,LinkedInIcon} from "./brand-icons";
import PortfolioShell from "./portfolio-shell";
import type {StudioSettings} from "../lib/portfolio-data";
// Same content as the existing overlays, reachable without a click or JavaScript.
export default function ProfilePage({settings,kind}:{settings:StudioSettings;kind:"about"|"contact"}){
  const socials=[{url:settings.instagram,label:"Instagram",icon:<InstagramIcon/>},{url:settings.instagramSecondary,label:"Personal Instagram",icon:<InstagramIcon/>},{url:settings.linkedin,label:"LinkedIn",icon:<LinkedInIcon/>}].filter(s=>s.url);
  return <PortfolioShell settings={settings} page={kind}>
    <section className="info-layout profile-page"><div className="info-image"><img className={kind==="about"?"owner-portrait":"wedding-portrait"} src={kind==="about"?"/images/terseer-ugoh-headshot.jpg":"/images/wedding2.jpg"} alt={kind==="about"?"Terseer Ugoh":"A close-up of a couple holding hands, with an engagement ring and turquoise embroidered wedding attire."}/></div>
      <div className="info-content"><h1>{kind==="about"?"About.":"Contact."}</h1><p>{kind==="about"?settings.bio:settings.businessName||"Let’s discuss your next project."}</p>
        <div className="profile-contact-links">{settings.email&&<a className="contact-button" href={`mailto:${settings.email}`}><Mail size={18} aria-hidden="true"/>{settings.email}</a>}{settings.phone&&<a className="contact-button" href={`https://wa.me/${settings.phone.replace(/\D/g,"")}`} target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden="true"/>WhatsApp · {settings.phone}</a>}</div>
        <div className="profile-social-links">{socials.map(s=><a key={s.label} href={s.url} target="_blank" rel="noreferrer">{s.icon}{s.label}</a>)}</div>
      </div>
    </section>
  </PortfolioShell>;
}
