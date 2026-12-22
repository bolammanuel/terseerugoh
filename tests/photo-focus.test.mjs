import assert from 'node:assert/strict';
import {build} from 'esbuild';
let effect,paused=false,frame;
const result=await build({entryPoints:['app/photo-story-preview.tsx'],bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic',plugins:[{name:'focus-runtime',setup(b){
  b.onResolve({filter:/^(react|react\/jsx-runtime|\.\/motion-preferences)$/},({path})=>({path,namespace:'focus-test'}));
  b.onLoad({filter:/.*/,namespace:'focus-test'},({path})=>({contents:path==='react'?'export const useRef=()=>({current:globalThis.__focus.frame});export const useEffect=effect=>globalThis.__focus.effect=effect;':path==='react/jsx-runtime'?'export const jsx=(type,props)=>({type,props});export const jsxs=jsx;':'export const useMotionPreference=()=>({paused:globalThis.__focus.paused});'}));
}}]});
const Focus=(await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))).default;
const link=new EventTarget(),motion=new EventTarget(),pointer=new EventTarget(),connection=new EventTarget();
let keyboard=false,observer,raf,disconnected=false;
link.matches=()=>keyboard;
motion.matches=false;pointer.matches=true;connection.saveData=false;
frame={dataset:{},style:{values:{},setProperty(name,value){this.values[name]=value;}},closest:()=>link,parentElement:{getBoundingClientRect:()=>({left:100,top:100,width:500,height:400})}};
globalThis.__focus={frame,paused};
globalThis.window={matchMedia:query=>query.includes('reduced-motion')?motion:pointer};
globalThis.document=Object.assign(new EventTarget(),{hidden:false});
Object.defineProperty(globalThis,'navigator',{value:{connection},configurable:true});
globalThis.requestAnimationFrame=callback=>(raf=callback,1);
globalThis.cancelAnimationFrame=()=>raf=undefined;
globalThis.IntersectionObserver=class{constructor(callback){observer=callback;}observe(){}disconnect(){disconnected=true;}};
function mount(){const markup=Focus();effect=globalThis.__focus.effect;return {markup,cleanup:effect()};}
function point(type,x=300,y=250,pointerType='mouse'){const event=new Event(type);Object.assign(event,{clientX:x,clientY:y,pointerType});link.dispatchEvent(event);}
let {markup,cleanup}=mount();
assert.equal(markup.props['aria-hidden'],'true');
assert.equal(markup.props.children.type,'svg','decorative frame has no image or video source');
point('pointerenter');assert.equal(frame.dataset.active,'true');raf();
assert.equal(frame.style.values['--focus-x'],'200px');assert.equal(frame.style.values['--focus-y'],'150px');
point('pointermove',999,999);raf();assert.equal(frame.style.values['--focus-x'],'464px');assert.equal(frame.style.values['--focus-y'],'290px');
point('pointerleave');assert.equal(frame.dataset.active,'false');
keyboard=true;link.dispatchEvent(new Event('focus'));assert.equal(frame.dataset.active,'true');assert.equal(frame.style.values['--focus-x'],'50%');
keyboard=false;link.dispatchEvent(new Event('blur'));assert.equal(frame.dataset.active,'false');
for(const [object,key,value] of [[motion,'matches',true],[pointer,'matches',false],[connection,'saveData',true],[document,'hidden',true]]){
 const original=object[key];object[key]=value;point('pointerenter');assert.equal(frame.dataset.active,'false');object[key]=original;
}
point('pointerenter',300,250,'touch');assert.equal(frame.dataset.active,'false');
point('pointerenter');observer([{isIntersecting:false}]);assert.equal(frame.dataset.active,'false');assert.equal(raf,undefined);
cleanup();assert.ok(disconnected);point('pointerenter');assert.equal(frame.dataset.active,'false');
globalThis.__focus.paused=true;({cleanup}=mount());assert.equal(cleanup,undefined);
console.log('Photo focus: one still image, bounded pointer tracking, keyboard focus, preference gates and cleanup passed.');
