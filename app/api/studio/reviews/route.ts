import {requireStudioUser} from "../../../../lib/portfolio-store";
import {authResponse,HttpError,smallJson} from "../../../../lib/studio-security";
import {readStoredReviews,changeReview} from "../../../../lib/reviews-store";

export const dynamic="force-dynamic";
function failure(error:unknown){return authResponse({error:error instanceof HttpError?error.message:"Unable to save reviews. Please try again."},error instanceof HttpError?error.status:500);}
export async function GET(request:Request){
  try{await requireStudioUser(request);const {reviews,revision}=await readStoredReviews();return authResponse({reviews,revision});}
  catch(error){return failure(error);}
}
export async function POST(request:Request){
  try{await requireStudioUser(request);return authResponse(await changeReview(await smallJson(request),"save"));}
  catch(error){return failure(error);}
}
export async function DELETE(request:Request){
  try{await requireStudioUser(request);return authResponse(await changeReview(await smallJson(request),"delete"));}
  catch(error){return failure(error);}
}
