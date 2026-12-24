import {Mail,MessageCircle} from "lucide-react";
import type {StudioSettings} from "../lib/portfolio-data";
import {contactEmails} from "../lib/profile-presentation";

export default function ProfileContactLinks({settings}:{settings:StudioSettings}){
  return <div className="profile-contact-links">
    {contactEmails(settings).map(email=><a key={email} className="contact-button" href={`mailto:${email}`}><Mail size={18} aria-hidden="true"/><span className="contact-button-label">{email}</span></a>)}
    {settings.phone&&<a className="contact-button" href={`https://wa.me/${settings.phone.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${settings.phone}`}><MessageCircle size={18} aria-hidden="true"/><span className="contact-button-label">WhatsApp · {settings.phone}</span></a>}
  </div>;
}
