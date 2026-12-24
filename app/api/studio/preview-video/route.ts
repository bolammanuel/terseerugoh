import {requireStudioUser,cloudinaryConfig,HttpError} from "../../../../lib/portfolio-store";
import {smallJson,authResponse} from "../../../../lib/studio-security";
import {previewUploadSignature,importDrivePreview} from "../../../../lib/preview-video-server";

export const dynamic="force-dynamic";
export async function POST(request:Request){
  try{
    await requireStudioUser(request);
    const payload=await smallJson(request);
    if(payload.action!=='signature'&&payload.action!=='import-drive')throw new HttpError(400,"Choose a preview video to add.");
    const config=cloudinaryConfig();
    if(!config.connected)throw new HttpError(503,"Connect Cloudinary to add preview videos.");
    if(payload.action==='signature')return authResponse(await previewUploadSignature(config));
    if(typeof payload.driveUrl!=='string'||payload.driveUrl.length>3000)throw new HttpError(400,"Paste the preview clip’s Google Drive sharing link.");
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(75_000)]);
    return authResponse(await importDrivePreview(payload.driveUrl,config,fetch,signal));
  }catch(error){
    if(error instanceof HttpError)return authResponse({error:error.message},error.status);
    return authResponse({error:"The preview import was interrupted. Please try again, or upload the clip from your device."},502);
  }
}
