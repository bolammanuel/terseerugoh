import {readPublicProject} from "../../../lib/public-portfolio";
import {photoReviewProjects} from "../../../lib/photo-review";
import {requireStudioUser,HttpError} from "../../../lib/portfolio-store";
import type {PhotoGalleryData} from "../../../lib/portfolio-data";
export const dynamic="force-dynamic";

// One requested album only. Listing pages never serialize complete galleries.
export async function GET(request:Request){
  const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Vary":"Cookie"};
  try{
    const params=new URL(request.url).searchParams,id=params.get("id")||"";
    if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw new HttpError(400,"Choose a photo project.");
    const review=params.get("preview")==="photos";
    if(review)await requireStudioUser(request);
    const project=review?photoReviewProjects.find(p=>p.id===id):(await readPublicProject(id))?.project;
    if(!project?.images.length)throw new HttpError(404,"This photo collection is unavailable.");
    const gallery:PhotoGalleryData={id:project.id,title:project.title,category:project.category,cover:project.cover,images:project.images,imageDescriptions:project.imageDescriptions};
    return Response.json(gallery,{headers});
  }catch(error){
    return Response.json({error:error instanceof HttpError?error.message:"Unable to load this photo collection. Please try again."},{status:error instanceof HttpError?error.status:500,headers});
  }
}
