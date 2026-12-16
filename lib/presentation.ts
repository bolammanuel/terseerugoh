// Compiled into the offline presentation build only. Provider URLs stay intact.
import driveVideos from "../data/client-drive-videos.json";
export const offlinePresentation=import.meta.env?.VITE_OFFLINE_PRESENTATION==='true';
export function offlineFilm(url:string){
  const video=driveVideos.find(video=>url.includes(`/file/d/${video.fileId}/`));
  if(video)return {clip:'/videos/showreel-preview.mp4',poster:video.poster};
  return url.includes('aqz-KE-bpKQ')
    ?{clip:'/videos/sample-preview.mp4',poster:'/images/landscape.jpg'}
    :{clip:'/videos/showreel-preview.mp4',poster:'/images/conference.jpg'};
}
