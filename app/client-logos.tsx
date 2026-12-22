// Neutral placeholders only. Replace these slots with approved client logos.
export default function ClientLogos(){
  return <section className="client-logos" aria-label="Organizations">
    <ul className="client-logo-list" aria-label="Organization logo placeholders">
      {[1,2,3,4,5].map(number=><li key={number} className="client-logo-placeholder"><svg width="24" height="24" viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d="M13 2 24 13 13 24 2 13Z" stroke="currentColor"/><circle cx="13" cy="13" r="5" stroke="currentColor"/></svg><span>Your logo</span></li>)}
    </ul>
  </section>;
}
