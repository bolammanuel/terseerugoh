import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

process.on('uncaughtException',error=>{console.error((error.stack||error.message).split('\n').filter(line=>!line.includes('data:text/javascript;base64,')).join('\n'));process.exit(1);});

const built=await build({stdin:{contents:"export * from './lib/preview-video';export * from './lib/preview-video-server';export * from './lib/preview-video-client';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'preview-fixture-env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const env={};'}));}}]});
const {
  previewUploadSignature,resolveDrivePreview,importDrivePreview,preparedPreview,
  previewFileError,uploadPreviewFile,importPreviewLink,PREVIEW_SOURCE_MAX_BYTES,PREVIEW_TRANSFORMATION,
}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const config={cloudName:'fixture-cloud',apiKey:'fixture-key',apiSecret:'disposable-preview-secret'};
const drive='https://drive.google.com/file/d/fixturevideo12345/view?resourcekey=0-key';
const signature=await previewUploadSignature(config,1800000000,'fixture-id');
const stringToSign=Object.keys(signature.parameters).sort().map(key=>key+'='+signature.parameters[key]).join('&');
assert.equal(signature.signature,createHash('sha256').update(stringToSign+config.apiSecret).digest('hex'));
assert.equal(signature.parameters.transformation,PREVIEW_TRANSFORMATION);
assert.match(PREVIEW_TRANSFORMATION,/du_15/);assert.match(PREVIEW_TRANSFORMATION,/ac_none/);assert.match(PREVIEW_TRANSFORMATION,/c_limit/);
assert.equal(signature.parameters.format,'mp4');assert.equal(signature.parameters.overwrite,'false');
assert.ok(!JSON.stringify(signature).includes(config.apiSecret));
const result=(publicId='stillframe-portfolio/previews/fixture-id')=>({secure_url:`https://res.cloudinary.com/fixture-cloud/video/upload/v123/${publicId}.mp4`,public_id:publicId,resource_type:'video',format:'mp4',duration:15,bytes:2_000_000,width:1280,height:720});
assert.equal(preparedPreview(result(),'fixture-cloud','stillframe-portfolio/previews/fixture-id').duration,15);
for(const partial of [{duration:90},{bytes:90_000_000},{width:4000},{format:'html'},{resource_type:'image'},{public_id:'other'},{secure_url:'https://evil.test/clip.mp4'},{secure_url:'https://res.cloudinary.com/another-cloud/video/upload/test.mp4'}]){
 assert.throws(()=>preparedPreview({...result(),...partial},'fixture-cloud','stillframe-portfolio/previews/fixture-id'));
}
const binary=(size=45356626)=>new Response(new Uint8Array([0]),{status:206,headers:{'Content-Type':'video/mp4','Content-Length':'1','Content-Range':`bytes 0-0/${size}`}});
const calls=[];
const resolved=await resolveDrivePreview(drive,async(url,options)=>{
 calls.push({url,options});
 if(calls.length===1)return new Response(null,{status:302,headers:{Location:'https://drive.usercontent.google.com/download?id=fixturevideo12345&export=download'}});
 return binary();
});
assert.equal(calls.length,2);assert.equal(calls[0].options.redirect,'manual');assert.equal(calls[0].options.headers.Range,'bytes=0-0');
assert.match(calls[0].url,/resourcekey=0-key/);assert.match(resolved,/^https:\/\/drive\.usercontent\.google\.com\/download/);
let attempts=0;
await assert.rejects(resolveDrivePreview(drive,async()=>{attempts++;return new Response(null,{status:302,headers:{Location:'http://127.0.0.1/private'}});}),error=>error.status===422);
assert.equal(attempts,1,'A redirect outside Google must never be fetched.');
for(const value of ['https://drive.google.com.evil.test/file/d/fixturevideo12345/view','https://example.test/clip.mp4','http://drive.google.com/file/d/fixturevideo12345/view','https://drive.google.com@evil.test/file/d/fixturevideo12345/view']){
 let fetched=false;await assert.rejects(resolveDrivePreview(value,async()=>{fetched=true;return binary();}),error=>error.status===400);assert.equal(fetched,false);
}
await assert.rejects(resolveDrivePreview(drive,async()=>binary(PREVIEW_SOURCE_MAX_BYTES+1)),error=>error.status===413);
await assert.rejects(resolveDrivePreview(drive,async()=>new Response('Sign in',{headers:{'Content-Type':'text/html'}})),error=>error.status===422);
await assert.rejects(resolveDrivePreview(drive,async()=>new Response('No access',{status:403})),error=>error.status===422);
await assert.rejects(resolveDrivePreview(drive,async()=>new Response(new Uint8Array([0]),{headers:{'Content-Type':'video/mp4'}})),error=>error.status===422);
let confirmed=false;
const confirmedUrl=await resolveDrivePreview(drive,async(url)=>{
 if(!confirmed){confirmed=true;return new Response('<form id="download-form"><input name="id" value="fixturevideo12345"><input name="export" value="download"><input name="confirm" value="t"><input name="uuid" value="fixture-uuid"></form>',{headers:{'Content-Type':'text/html'}});}
 assert.match(url,/confirm=t/);assert.match(url,/resourcekey=0-key/);return binary();
});
assert.match(confirmedUrl,/confirm=t/);
await assert.rejects(resolveDrivePreview(drive,async()=>new Response('<form id="download-form"><input name="id" value="another-video"><input name="export" value="download"><input name="confirm" value="t"></form>',{headers:{'Content-Type':'text/html'}})),error=>error.status===422);
let uploaded=0;
const imported=await importDrivePreview(drive,config,async(url,options)=>{
 if(url.startsWith('https://drive.google.com/'))return binary();
 uploaded++;assert.equal(url,'https://api.cloudinary.com/v1_1/fixture-cloud/video/upload');assert.equal(options.redirect,'manual');
 const body=options.body;assert.ok(body instanceof URLSearchParams);assert.match(body.get('file'),/^https:\/\/drive\.google\.com\/uc\?/);
 const params=Object.fromEntries([...body.entries()].filter(([key])=>!['file','api_key','signature'].includes(key)));
 assert.equal(body.get('signature'),createHash('sha256').update(Object.keys(params).sort().map(key=>key+'='+params[key]).join('&')+config.apiSecret).digest('hex'));
 return Response.json(result(params.folder+'/'+params.public_id));
});
assert.equal(uploaded,1);assert.match(imported.url,/\.mp4$/);
await assert.rejects(importDrivePreview(drive,config,async(url)=>url.includes('drive.google.com')?binary():new Response('private provider diagnostics',{status:401})),error=>error.status===502&&!error.message.includes('private provider diagnostics'));
await assert.rejects(importDrivePreview(drive,config,async(url,options)=>{if(url.includes('drive.google.com'))return binary();assert.equal(options.redirect,'manual');return new Response(null,{status:302,headers:{Location:'https://other.example/upload'}});}),error=>error.status===502);
assert.equal(previewFileError({name:'clip.mp4',type:'video/mp4',size:1000}),null);
assert.ok(previewFileError({name:'clip.mp4',type:'video/mp4',size:50_000_001}));
assert.ok(previewFileError({name:'clip.html',type:'text/html',size:1000}));
const controller=new AbortController(),progress=[];
let sent;
class FakeXHR{
 upload={};status=200;responseText=JSON.stringify(result());
 open(method,url){assert.equal(method,'POST');assert.equal(url,'https://api.cloudinary.com/v1_1/fixture-cloud/video/upload');}
 send(body){sent=body;queueMicrotask(()=>{this.upload.onprogress({lengthComputable:true,loaded:5,total:10});this.onload();});}
 abort(){this.onabort();}
}
const uploadedFile=await uploadPreviewFile(new File(['fixture-video'],'clip.mp4',{type:'video/mp4'}),controller.signal,n=>progress.push(n),async(url,options)=>{
 assert.equal(url,'/api/studio/preview-video');assert.equal(JSON.parse(options.body).action,'signature');assert.equal(options.credentials,'same-origin');return Response.json(signature);
},()=>new FakeXHR());
assert.equal(uploadedFile.url,result().secure_url);assert.deepEqual(progress,[50]);assert.ok(sent.get('file') instanceof File);assert.equal(sent.get('transformation'),PREVIEW_TRANSFORMATION);assert.ok(![...sent.values()].includes(config.apiSecret));
let requested=false;
await assert.rejects(uploadPreviewFile(new File(['bad'],'file.txt',{type:'text/plain'}),controller.signal,()=>{},async()=>{requested=true;}),/MP4/);assert.equal(requested,false);
class CancelXHR extends FakeXHR{send(){controller.abort();}}
await assert.rejects(uploadPreviewFile(new File(['clip'],'clip.mov',{type:'video/quicktime'}),controller.signal,()=>{},async()=>Response.json(signature),()=>new CancelXHR()),error=>error.name==='AbortError');
const linkResult=await importPreviewLink(drive,new AbortController().signal,async(url,options)=>{assert.equal(JSON.parse(options.body).driveUrl,drive);return Response.json(imported);});
assert.equal(linkResult.url,imported.url);
await assert.rejects(importPreviewLink('https://example.test/clip.mp4',new AbortController().signal),/Drive sharing link/);
await assert.rejects(importPreviewLink(drive,new AbortController().signal,async()=>Response.json({error:'Connect Cloudinary to add preview videos.'},{status:503})),/Connect Cloudinary/);
console.log('PASS: bounded public Drive imports, checked redirects/confirmation forms, signed silent 15-second uploads, optimized playback validation, direct device uploads, progress/cancellation, and clear disconnected/provider errors.');

const require=createRequire(import.meta.url);
const ui=await build({stdin:{contents:"import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Preview from './app/preview-video-field';export const renderField=props=>renderToStaticMarkup(React.createElement(Preview,props));",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic',plugins:[{name:'native-react',setup(b){b.onResolve({filter:/^(react|react\/jsx-runtime|react-dom\/server|lucide-react)$/},args=>({path:pathToFileURL(require.resolve(args.path)).href,external:true}));}}]});
const {renderField}=await import('data:text/javascript;base64,'+Buffer.from(ui.outputFiles[0].text).toString('base64'));
const disconnected=renderField({value:'/videos/nsitf-preview.mp4',connected:false,onChange:()=>{}});
assert.match(disconnected,/Preview Drive link/);assert.match(disconnected,/Connect Cloudinary/);assert.match(disconnected,/<button[^>]*disabled[^>]*>[\s\S]*?Upload preview/);
assert.match(disconnected,/<video[^>]*src="\/videos\/nsitf-preview\.mp4"/);assert.doesNotMatch(disconnected,/autoPlay|autoplay/);
assert.match(disconnected,/<details class="preview-url-settings">/);assert.doesNotMatch(disconnected,/<details[^>]*open/);
const connected=renderField({value:'',connected:true,onChange:()=>{}});
const uploadButton=connected.match(/<button[^>]*>[\s\S]*?<\/button>/g)?.find(button=>button.includes('Upload preview'));
assert.ok(uploadButton);assert.doesNotMatch(uploadButton,/disabled/);assert.doesNotMatch(connected,/Connect Cloudinary/);
console.log('PASS: preview controls expose labelled Drive/file inputs, disable unavailable uploads, retain existing clips, and keep manual file paths folded away.');
