import type {Project} from "./portfolio-data";
export type FilmAccessibility={title?:string;transcript?:string;audioDescriptionUrl?:string;captionsReviewed?:boolean;uploadDate?:string;thumbnailUrl?:string};
// Descriptions verified against the bundled sample assets. Client media uses studio entries.
export const samplePhotoDescriptions:Record<string,string>={
  "/images/conference.jpg":"Delegates fill an auditorium facing a stage under blue conference lighting.",
  "/images/event.jpg":"A concert crowd raises hands and phones toward a brightly lit stage.",
  "/images/event2.jpg":"A microphone in focus against softly blurred stage lights.",
  "/images/fashion.jpg":"A person in a yellow outfit and white boots poses outdoors against a blue sky.",
  "/images/landscape.jpg":"Mist drifts over green mountain ridges and a winding road beneath a glowing sunset.",
  "/images/portrait.jpg":"A close-up portrait lit with blue and violet light against a plain background.",
  "/images/portrait2.jpg":"A person wearing a dark knitted sweater faces the camera against a black background.",
  "/images/wedding.jpg":"A close-up of a couple holding hands, with an engagement ring and turquoise embroidered wedding attire.",
  "/images/wedding2.jpg":"A close-up of a couple holding hands, with an engagement ring and turquoise embroidered wedding attire.",
  "/images/wedding3.jpg":"A wedding couple releases white balloons above an outdoor celebration decorated with red flowers."
};
export function photoDescription(project:Pick<Project,"title"|"imageDescriptions">,src:string,index:number){
  return project.imageDescriptions?.[src]?.trim()||samplePhotoDescriptions[src]||`${project.title} — photograph ${index+1}`;
}
