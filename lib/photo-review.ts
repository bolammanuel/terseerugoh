import {redirect} from "next/navigation";
import {HttpError,requireStudioUser} from "./portfolio-store";
import {demoProjects} from "./portfolio-data";
import {photoStoryCard} from "./photo-story";

// This demonstration never publishes or modifies the client's draft albums.
export const photoReviewProjects=demoProjects.filter(p=>p.images.length>=2&&!p.videos.length).slice(0,3);
export const photoReviewCards=photoReviewProjects.map(photoStoryCard);
export async function requirePhotoReviewOwner(){
  try{await requireStudioUser();}
  catch(error){if(error instanceof HttpError&&(error.status===401||error.status===403))redirect(error.status===401?"/admin":"/");throw error;}
}
