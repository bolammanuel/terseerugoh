import {env} from "cloudflare:workers";
import {db,HttpError} from "./studio-security";
import {cleanReview,publishedReviews,MAX_REVIEWS,type Review} from "./reviews";

const KEY="client-reviews";
type StoredReviews={revision:number;reviews:Review[];raw:string|null};
export async function readStoredReviews():Promise<StoredReviews>{
  if(!env.DB)return {revision:0,reviews:[],raw:null};
  const row=await db().prepare("SELECT value FROM studio_settings WHERE key=?").bind(KEY).first<{value:string}>();
  if(!row)return {revision:0,reviews:[],raw:null};
  try{
    if(row.value.length>100_000)throw new Error();
    const data=JSON.parse(row.value);
    if(data.version!==1||!Number.isSafeInteger(data.revision)||data.revision<1||!Array.isArray(data.reviews)||data.reviews.length>MAX_REVIEWS)throw new Error();
    const reviews:Review[]=data.reviews.map(cleanReview);
    if(new Set(reviews.map(review=>review.id)).size!==reviews.length)throw new Error();
    return {revision:data.revision,reviews,raw:row.value};
  }catch{throw new HttpError(503,"Reviews could not be loaded. Please try again.");}
}

export async function readPublicReviews(){
  try{return publishedReviews((await readStoredReviews()).reviews);}
  catch{return [];}
}

export async function changeReview(payload:Record<string,unknown>,action:"save"|"delete"){
  const stored=await readStoredReviews();
  if(payload.revision!==stored.revision)throw new HttpError(409,"Reviews changed in another window. Reload the list before saving again.");
  let reviews=[...stored.reviews];
  if(action==="save"){
    let review:Review;
    try{review=cleanReview(payload.review);}catch(error){throw new HttpError(400,error instanceof Error?error.message:"Check the review details.");}
    const index=reviews.findIndex(item=>item.id===review.id);
    if(index<0){if(reviews.length>=MAX_REVIEWS)throw new HttpError(400,`Use up to ${MAX_REVIEWS} reviews.`);reviews.push(review);}
    else reviews[index]=review;
  }else{
    if(typeof payload.id!=="string"||!reviews.some(review=>review.id===payload.id))throw new HttpError(404,"That review no longer exists.");
    reviews=reviews.filter(review=>review.id!==payload.id);
  }
  const revision=stored.revision+1;
  const result=await db().prepare("INSERT INTO studio_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE studio_settings.value=?")
    .bind(KEY,JSON.stringify({version:1,revision,reviews}),stored.raw).run();
  if(result.meta.changes!==1)throw new HttpError(409,"Reviews changed in another window. Reload the list before saving again.");
  return {reviews,revision};
}
