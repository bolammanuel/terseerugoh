export type Review={id:string;name:string;quote:string;attribution:string;email:string;published:boolean};
export type PublicReview=Omit<Review,"published">;
export const MAX_REVIEWS=20;

export function cleanReview(value:unknown):Review{
  if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Check the review details.");
  const input=value as Record<string,unknown>;
  function text(key:string,max:number,required=false){
    const value=input[key]??"";
    if(typeof value!=="string"||value.length>max||required&&!value.trim())throw new Error(key==="quote"?"Add the client's review (up to 1,500 characters).":key==="name"?"Add the reviewer's name (up to 100 characters).":"Check the review details.");
    return value.trim();
  }
  const id=text("id",100,true);
  if(!/^[a-zA-Z0-9_-]+$/.test(id)||typeof input.published!=="boolean"||input.placeholder===true)throw new Error("Check the review details.");
  const review={id,name:text("name",100,true),quote:text("quote",1500,true),attribution:text("attribution",150),email:text("email",200),published:input.published};
  if(review.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(review.email))throw new Error("Enter a valid email address, or leave it blank.");
  return review;
}

export function publishedReviews(reviews:Review[]):PublicReview[]{
  return reviews.filter(review=>review.published).map(({id,name,quote,attribution,email})=>({id,name,quote,attribution,email}));
}
