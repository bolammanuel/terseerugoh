import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export * from './lib/video-frame'; export * from './lib/project-titles';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {driveFrame,knownVideoAspect,driveAspectThumbnail,projectDisplayTitle}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} should equal ${b}`);
for(const aspect of [4/3,16/9,9/16,21/9])for(const width of [258,296,328,533,960,1200]){
  const frame=driveFrame(width,aspect);
  assert.ok(frame.width>=320-.001&&frame.height>=300-.001,'Drive must receive its full minimum viewport');
  near(frame.width/frame.height,aspect);
  near(frame.width*frame.scale,width);
  near(frame.height*frame.scale,width/aspect);
  assert.ok(frame.scale>0&&frame.scale<=1);
}
const wedding='https://drive.google.com/file/d/1I5Rfy1oIZW-2n2nLzzyJUekwByIY3dXf/preview';
near(knownVideoAspect(wedding),4/3);
near(knownVideoAspect('<iframe src="https://drive.google.com/file/d/1WJTfqthdODitWq-KYQcjqjLSK_pf978f/preview"></iframe>'),16/9);
assert.equal(knownVideoAspect('https://drive.google.com.evil.test/file/d/1WJTfqthdODitWq-KYQcjqjLSK_pf978f/preview'),null);
assert.equal(driveAspectThumbnail('https://drive.google.com/file/d/unknownfilm123/preview?resourcekey=0-abc'),'https://drive.google.com/thumbnail?id=unknownfilm123&sz=w1200&resourcekey=0-abc');
assert.equal(driveAspectThumbnail('https://example.com/film.mp4'),null);
assert.ok(Number.isFinite(driveFrame(0,NaN).scale));
assert.equal(projectDisplayTitle({id:'aminu-wedding-film',title:'Aminu Post'}),'Aminu’s Wedding');
assert.equal(projectDisplayTitle({id:'aminu-wedding-film',title:'A client-approved title'}),'A client-approved title');
assert.equal(projectDisplayTitle({id:'another-project',title:'Aminu Post'}),'Aminu Post');
console.log('PASS: native film proportions, complete Drive viewports at mobile and desktop widths, safe automatic aspect lookup, and preserved custom project titles.');
