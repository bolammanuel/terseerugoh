import type {ProjectCardData} from "./portfolio-data";

const core=["Pictures","Conferences","Seminars","Documentaries"];
export function publicWorkFilters(categories:string[]){
  const extra=categories.filter(c=>![...core,"Films","Summits","Weddings"].includes(c));
  return Array.from(new Set([...core,...extra,"Weddings"]));
}
// Pictures is a media filter, not an event category. Preserve existing summit
// projects while presenting them with seminars in the requested navigation.
export function matchesWorkFilter(project:Pick<ProjectCardData,"category"|"photoCount">,category:string){
  if(!category)return true;
  if(category==="Pictures")return project.photoCount>0;
  if(category==="Seminars")return project.category==="Seminars"||project.category==="Summits";
  return project.category===category;
}
