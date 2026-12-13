import {requireStudioUser} from "../../../../lib/portfolio-store";
import {db,checkStudioOrigin,smallJson,authResponse,authError,HttpError} from "../../../../lib/studio-security";
import {readStudioAccount,reserveStudioAttempt,createStudioSession} from "../../../../lib/studio-session";
import {hashStudioPassword,verifyStudioPassword} from "../../../../lib/studio-password";

export const dynamic="force-dynamic";
export async function GET(request:Request){try{const user=await requireStudioUser(request);const account=await readStudioAccount();return authResponse({configured:!!account,username:account?.username||"",requiresCurrentPassword:user.authMethod==="password"});}catch(error){return authError(error);}}
export async function POST(request:Request){
  try{
    checkStudioOrigin(request,true);
    const user=await requireStudioUser(request),input=await smallJson(request);
    const username=typeof input.username==="string"?input.username.trim().toLowerCase():"";
    const password=typeof input.password==="string"?input.password:"";
    if(!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username))throw new HttpError(400,"Use a username of 3–64 letters, numbers, dots, underscores or hyphens.");
    if(password.length<15||password.length>128)throw new HttpError(400,"Use a password or passphrase of 15–128 characters.");
    if(password!==input.confirmPassword)throw new HttpError(400,"The passwords do not match.");
    const account=await readStudioAccount();
    if(user.authMethod==="password"){
      await reserveStudioAttempt(request);
      const current=typeof input.currentPassword==="string"?input.currentPassword:"";
      if(current.length>128||!await verifyStudioPassword(current,account?.password_hash||null))throw new HttpError(400,"Your current password is incorrect.");
    }
    const encoded=await hashStudioPassword(password);
    await db().batch([
      db().prepare("INSERT INTO studio_credentials (key,username,password_hash,updated_at) VALUES ('client',?,?,?) ON CONFLICT(key) DO UPDATE SET username=excluded.username,password_hash=excluded.password_hash,updated_at=excluded.updated_at").bind(username,encoded,Date.now()),
      db().prepare("DELETE FROM studio_sessions WHERE account_key='client'"),
      db().prepare("DELETE FROM studio_login_limits"),
    ]);
    const cookie=user.authMethod==="password"?await createStudioSession(request):undefined;
    return authResponse({ok:true,username},200,cookie);
  }catch(error){return authError(error);}
}
