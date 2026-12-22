import {contactHeading,socialProfiles} from "../lib/profile-presentation";
import ProfileContactLinks from "./profile-contact-links";
import {InstagramIcon,LinkedInIcon} from "./brand-icons";
import PortfolioShell from "./portfolio-shell";
import type {StudioSettings} from "../lib/portfolio-data";
// Same content as the existing overlays, reachable without a click or JavaScript.
export default function ProfilePage({settings,kind}:{settings:StudioSettings;kind:"about"|"contact"}){
  const socials=socialProfiles(settings).map(s=>({...s,icon:s.kind==="linkedin"?<LinkedInIcon/>:<InstagramIcon/>}));
  return <PortfolioShell settings={settings} page={kind}>
    <section className="info-layout profile-page"><div className="info-image"><img className={kind==="about"?"owner-portrait":"wedding-portrait"} src={kind==="about"?"/images/terseer-ugoh-headshot.jpg":"/images/wedding2.jpg"} alt={kind==="about"?"Terseer Ugoh":"A close-up of a couple holding hands, with an engagement ring and turquoise embroidered wedding attire."}/></div>
      <div className="info-content"><h1>{kind==="about"?"About.":"Contact."}</h1><p>{kind==="about"?settings.bio:contactHeading(settings)}</p>
        <ProfileContactLinks settings={settings}/>
        <div className="profile-social-links">{socials.map(s=><a key={s.label} href={s.url} target="_blank" rel="noreferrer">{s.icon}{s.label}</a>)}</div>
      </div>
    </section>
  </PortfolioShell>;
}
