import {checkStudioOrigin,smallJson,authResponse,authError,HttpError} from "../../../../lib/studio-security";
import {readStudioAccount,reserveStudioAttempt,createStudioSession,endStudioSession,readStudioSession} from "../../../../lib/studio-session";
import {verifyStudioPassword} from "../../../../lib/studio-password";

export const dynamic="force-dynamic";
export async function POST(request:Request){
  try{
    checkStudioOrigin(request,true);
    const input=await smallJson(request);
    const username=typeof input.username==="string"?input.username.trim().toLowerCase():"";
    const password=typeof input.password==="string"?input.password:"";
    if(username.length>64||password.length>128)throw new HttpError(401,"The username or password is incorrect.");
    await reserveStudioAttempt(request);
    const account=await readStudioAccount();
    const valid=await verifyStudioPassword(password,account?.password_hash||null);
    if(!valid||username!==account?.username)throw new HttpError(401,"The username or password is incorrect.");
    const cookie=await createStudioSession(request);
    return authResponse({ok:true},200,cookie);
  }catch(error){return authError(error);}
}
export async function DELETE(request:Request){
  try{
    checkStudioOrigin(request,true);
    const passwordLogin=!!await readStudioSession(request);
    const cookie=await endStudioSession(request);
    return authResponse({ok:true,redirect:passwordLogin?"/admin":"/signout-with-chatgpt?return_to=%2Fadmin"},200,cookie);
  }catch(error){return authError(error);}
}
