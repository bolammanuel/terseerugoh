import {env} from "cloudflare:workers";
import {demoProjects,videoDetails} from "../../../lib/portfolio-data";
import {requireStudioUser,HttpError,errorResponse} from "../../../lib/portfolio-store";
import {resolveVideoThumbnail} from "../../../lib/video-covers";
export const dynamic="force-dynamic";
// Covers for published work are public; unsaved/draft links require the studio owner.
export async function GET(request:Request){
  try{
    const input=new URL(request.url).searchParams.get("video")||"";
    const media=input.length<=3000?videoDetails(input):null;
    if(!media)throw new HttpError(400,"Use a supported video link.");
    let published=false;
    if(env.DB){
      const project=await env.DB.prepare("SELECT projects.id FROM projects,json_each(projects.videos) AS video WHERE projects.published=1 AND video.value=? LIMIT 1").bind(media.url).first();
      const profile=await env.DB.prepare("SELECT value FROM studio_settings WHERE key='profile'").first<{value:string}>();
      const settings=JSON.parse(profile?.value||"{}");
      published=!!project||(settings.showreelEnabled!==false&&videoDetails(settings.showreelUrl||"")?.url===media.url);
      if(!published){const initialized=await env.DB.prepare("SELECT value FROM studio_settings WHERE key='initialized'").first();if(!initialized)published=demoProjects.some(p=>p.published&&p.videos.includes(media.url));}
    }else published=demoProjects.some(p=>p.published&&p.videos.includes(media.url));
    if(!published)await requireStudioUser(request);
    const image=await resolveVideoThumbnail(media.url);
    if(!image)return Response.json({error:"This platform did not share a cover. The film can still be published."},{status:404,headers:{"Cache-Control":"private, max-age=60"}});
    // Short browser caching plus metadata expiry avoids retaining expiring social CDN links.
    return new Response(null,{status:302,headers:{Location:image,"Cache-Control":"private, max-age=300","Referrer-Policy":"no-referrer"}});
  }catch(error){return errorResponse(error);}
}
