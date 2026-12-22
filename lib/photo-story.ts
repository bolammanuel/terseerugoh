import type {Project,ProjectCardData} from "./portfolio-data";

// Listings carry at most three photographs, never the complete gallery.
export function photoStoryImages(images:unknown):string[]{
  return Array.isArray(images)?Array.from(new Set(images.filter((src):src is string=>typeof src==="string"&&!!src))).slice(0,3):[];
}
export function photoStoryCard(p:Project):ProjectCardData{
  return {id:p.id,title:p.title,category:p.category,location:p.location,year:p.year,cover:p.cover,demo:p.demo,position:p.position,photoCount:p.images.length,filmCount:p.videos.length,filmUrl:p.videos[0]||undefined,previewClip:p.filmPreviews?.[p.videos[0]],coverDescription:p.imageDescriptions?.[p.cover],previewImages:photoStoryImages(p.images)};
}
export function projectCardHref(id:string,photos=false,review=false){
  const params=new URLSearchParams();if(photos)params.set("media","photos");if(review)params.set("preview","photos");
  return `/work/${encodeURIComponent(id)}${params.size?`?${params}`:""}`;
}
