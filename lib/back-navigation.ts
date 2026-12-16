// Keep return links inside the public portfolio, including category/page queries.
export function portfolioReturnPath(referrer:string,origin:string,fallback:string){
  try{
    const source=new URL(referrer),site=new URL(origin);
    if(source.origin!==site.origin)return fallback;
    if(source.pathname!=="/"&&!/^\/(?:work(?:\/[^/]+(?:\/films\/\d+)?)?|behind-the-lens|contact)\/?$/.test(source.pathname))return fallback;
    return source.pathname+source.search+source.hash;
  }catch{return fallback;}
}
