// Keep the original imported filename from resurfacing in older databases.
// Saving the project in the studio persists the new title normally.
export function projectDisplayTitle(project:{id:string;title:string}){
  return project.id==="aminu-wedding-film"&&project.title==="Aminu Post"?"Aminu’s Wedding":project.title;
}
export function isCategoryTitle(title:string,category:string){
  const label=(value:string)=>value.normalize("NFKC").trim().replace(/[.!:]+$/u,"").trim().replace(/\s+/g," ").toLowerCase();
  return label(title)===label(category);
}
