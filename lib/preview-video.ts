export const PREVIEW_SOURCE_MAX_BYTES=50_000_000;
export const PREVIEW_MAX_SECONDS=15;
export const PREVIEW_OUTPUT_MAX_BYTES=8_000_000;

export type PreviewVideoResult={url:string;duration:number;bytes:number};
export type PreviewVideoSignature={cloudName:string;apiKey:string;parameters:Record<string,string>;signature:string};

export function previewFileError(file:{name:string;type:string;size:number}):string|null{
  if(!Number.isFinite(file.size)||file.size<=0)return "Choose a video file.";
  if(file.size>PREVIEW_SOURCE_MAX_BYTES)return "Use a preview clip smaller than 50 MB.";
  if(!/\.(mp4|webm|mov)$/i.test(file.name)||file.type&&!['video/mp4','video/webm','video/quicktime'].includes(file.type))return "Use an MP4, MOV or WebM video.";
  return null;
}

// Both import paths accept only the prepared video returned by Cloudinary.
export function preparedPreview(value:unknown,cloudName:string,publicId:string):PreviewVideoResult{
  const media=value as Record<string,unknown>|null;
  if(!media||typeof media.secure_url!=="string"||media.resource_type!=="video"||media.format!=="mp4"||media.public_id!==publicId)throw new Error("The preview could not be prepared. Please try another clip.");
  let url:URL;
  try{url=new URL(media.secure_url);}catch{throw new Error("The preview did not return a valid playback address.");}
  if(url.protocol!=="https:"||url.hostname!=="res.cloudinary.com"||url.username||url.password||url.port||!url.pathname.startsWith(`/${cloudName}/video/upload/`)||!url.pathname.endsWith('.mp4'))throw new Error("The preview did not return a valid playback address.");
  const duration=Number(media.duration),bytes=Number(media.bytes),width=Number(media.width),height=Number(media.height);
  if(!Number.isFinite(duration)||duration<=0||duration>PREVIEW_MAX_SECONDS+.5||!Number.isFinite(bytes)||bytes<=0||bytes>PREVIEW_OUTPUT_MAX_BYTES||!Number.isFinite(width)||width<=0||width>1280||!Number.isFinite(height)||height<=0||height>720)throw new Error("The preview could not be optimized. Please try a shorter clip.");
  return {url:url.href,duration,bytes};
}

export function previewStorageError(status:number,drive=false){
  if(status===401||status===403)return "The media-storage connection needs attention. Please contact your site administrator.";
  if(status===413)return "Use a preview clip smaller than 50 MB.";
  if(status===429)return "Media storage is busy. Please try again shortly.";
  return drive?"Drive could not provide that clip. Check its sharing permissions, or upload the file from your device.":"The preview upload failed. Please try again with a short MP4, MOV or WebM clip.";
}
