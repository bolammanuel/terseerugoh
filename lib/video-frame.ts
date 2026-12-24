import driveVideos from "../data/client-drive-videos.json";
import {videoDetails} from "./portfolio-data";

export const DEFAULT_VIDEO_ASPECT=16/9;
export function videoAspect(value:number){return Number.isFinite(value)&&value>=.2&&value<=5?value:DEFAULT_VIDEO_ASPECT;}
export function knownVideoAspect(url:string):number|null {
  const media=videoDetails(url);if(media?.provider!=="drive")return null;
  const id=new URL(media.src!).pathname.split("/")[3];
  const film=driveVideos.find(film=>film.fileId===id);
  return film?.aspectWidth&&film.aspectHeight?videoAspect(film.aspectWidth/film.aspectHeight):null;
}
export function driveFrame(width:number,aspect:number){
  const ratio=videoAspect(aspect),minimumWidth=Math.max(320,300*ratio);
  const available=Number.isFinite(width)&&width>0?width:minimumWidth;
  const scale=Math.min(1,available/minimumWidth);
  return {scale,width:available/scale,height:available/ratio/scale};
}
export function driveAspectThumbnail(url:string){
  const media=videoDetails(url);if(media?.provider!=="drive")return null;
  const source=new URL(media.src!),id=source.pathname.split("/")[3],key=source.searchParams.get("resourcekey");
  return `https://drive.google.com/thumbnail?id=${id}&sz=w1200${key?`&resourcekey=${encodeURIComponent(key)}`:""}`;
}
