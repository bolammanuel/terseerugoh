// Supplied organization marks retain their original artwork and aspect ratios.
export default function ClientLogos(){
  return <section className="client-logos" aria-label="Organizations">
    <ul className="client-logo-list" aria-label="Organization logos">
      <li className="client-logo"><img className="client-logo-nsitf" src="/logos/nsitf.png" alt="Nigeria Social Insurance Trust Fund (NSITF)" width={224} height={225} loading="lazy" decoding="async"/></li>
      <li className="client-logo"><img className="client-logo-african-union" src="/logos/african-union-white.webp" alt="African Union" width={172} height={60} loading="lazy" decoding="async"/></li>
    </ul>
  </section>;
}
