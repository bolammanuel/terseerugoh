// Neutral placeholders only. Replace these slots with approved client logos.
export default function ClientLogos(){
  return <section className="client-logos" aria-labelledby="client-logos-title">
    <h2 id="client-logos-title" className="eyebrow">Client logos</h2>
    <ul className="client-logo-list" aria-label="Organization logo placeholders">
      {[1,2,3,4].map(number=><li key={number} className="client-logo-placeholder"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d={number%2?"M13 2 24 13 13 24 2 13Z":"M3 3h20v20H3Z"} stroke="currentColor"/><circle cx="13" cy="13" r={number%2?5:7} stroke="currentColor"/></svg><span>Logo 0{number}</span></li>)}
    </ul>
  </section>;
}
