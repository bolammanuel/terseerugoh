// Compiled into the offline presentation build only. Provider URLs stay intact.
export const offlinePresentation=import.meta.env?.VITE_OFFLINE_PRESENTATION==='true';
export function offlineFilm(url:string){
  return url.includes('aqz-KE-bpKQ')
    ?{clip:'/videos/sample-preview.mp4',poster:'/images/landscape.jpg'}
    :{clip:'/videos/showreel-preview.mp4',poster:'/images/conference.jpg'};
}
