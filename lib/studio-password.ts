import {randomBytes,scrypt,timingSafeEqual,createHash} from "node:crypto";

// OWASP's memory-constrained scrypt configuration: 16 MiB, r=8, p=5.
const parameters={N:16384,r:8,p:5,maxmem:32*1024*1024};
const dummyHash=`scrypt-v1:${"00".repeat(16)}:${"00".repeat(32)}`;
let pending:Promise<unknown>=Promise.resolve();
function derive(password:string,salt:Buffer):Promise<Buffer>{
  // Bound concurrent memory use within an isolate while native scrypt runs.
  const operation=pending.then(()=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,32,parameters,(error,key)=>error?reject(error):resolve(key))));
  pending=operation.then(()=>undefined,()=>undefined);return operation;
}
export async function hashStudioPassword(password:string){const salt=randomBytes(16);const key=await derive(password,salt);return `scrypt-v1:${salt.toString("hex")}:${key.toString("hex")}`;}
export async function verifyStudioPassword(password:string,encoded:string|null){
  const value=encoded||dummyHash;
  if(!/^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{64}$/.test(value))return false;
  const [,salt,expected]=value.split(":");
  const actual=await derive(password,Buffer.from(salt,"hex"));
  return timingSafeEqual(actual,Buffer.from(expected,"hex"))&&encoded!==null;
}
export const studioToken=()=>randomBytes(32).toString("hex");
export const tokenHash=(token:string)=>createHash("sha256").update(token).digest("hex");
