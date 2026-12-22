import type {StudioSettings} from "../lib/portfolio-data";
import {profileDisplayName,profileBusinessName} from "../lib/profile-presentation";

export default function PortfolioBrand({settings}:{settings:StudioSettings}){
  const person=profileDisplayName(settings.name),business=profileBusinessName(settings.businessName);
  return <a className="wordmark public-wordmark" href="/" aria-label={`${[business,person].filter(Boolean).join(" | ")} home`}>
    <span className="brand-title">{(business||person).toUpperCase()}</span>
    {business&&<span className="brand-subtitle">{person.toUpperCase()}</span>}
  </a>;
}
