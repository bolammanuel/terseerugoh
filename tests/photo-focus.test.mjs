// Exercise the real component effects and event handlers with a small deterministic hook clock.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
let current,now=0,nextTimer=0;
const timers=new Map();
const realTimeout=globalThis.setTimeout,realClear=globalThis.clearTimeout;
globalThis.setTimeout=(fn,delay)=>(timers.set(++nextTimer,{fn,at:now+delay}),nextTimer);
globalThis.clearTimeout=id=>timers.delete(id);
const runtime={
 useRef(initial){const h=current,i=h.cursor++;return h.slots[i]??=(h.refs[i]?{current:h.refs[i]}:{current:initial});},
 useState(initial){const h=current,i=h.cursor++;if(!h.slots[i])h.slots[i]={value:typeof initial==='function'?initial():initial};return [h.slots[i].value,value=>{const next=typeof value==='function'?value(h.slots[i].value):value;if(!Object.is(next,h.slots[i].value)){h.slots[i].value=next;h.dirty=true;}}];},
 useEffect(fn,deps){const h=current,i=h.cursor++,old=h.slots[i];if(!old||deps?.some((value,index)=>!Object.is(value,old.deps?.[index]))){h.pending.push(()=>{old?.cleanup?.();h.slots[i]={deps,cleanup:fn()};});}},
 useCallback:fn=>fn,
};
globalThis.__galleryHarness={runtime,paused:false};
const built=await build({stdin:{contents:"export {default as Preview} from './app/photo-story-preview.tsx';export {default as Viewer} from './app/project-viewer.tsx';export {default as Cards} from './app/project-cards.tsx';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic',plugins:[{name:'slideshow-runtime',setup(b){
 b.onResolve({filter:/^(react|react\/jsx-runtime|lucide-react|\.\/motion-preferences|\.\/accessible-dialog)$/},({path})=>({path,namespace:'gallery-test'}));
 b.onLoad({filter:/.*/,namespace:'gallery-test'},({path})=>({contents:path==='react'?'export const useState=(...a)=>globalThis.__galleryHarness.runtime.useState(...a);export const useRef=(...a)=>globalThis.__galleryHarness.runtime.useRef(...a);export const useEffect=(...a)=>globalThis.__galleryHarness.runtime.useEffect(...a);export const useCallback=(...a)=>globalThis.__galleryHarness.runtime.useCallback(...a);':path==='react/jsx-runtime'?'export const jsx=(type,props)=>({type,props});export const jsxs=jsx;export const Fragment="fragment";':path==='lucide-react'?'export const Play="play",Pause="pause",Images="images",Film="film",X="close",ChevronLeft="left",ChevronRight="right";':path==='./motion-preferences'?'export const useMotionPreference=()=>({paused:globalThis.__galleryHarness.paused});':'export default function Dialog(){}'}));
}}]});
const {Preview,Viewer,Cards}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
function mount(Component,props,refs={}){
 const h={slots:[],cursor:0,pending:[],refs,dirty:true,tree:null,flush(){let guard=0;while(this.dirty){assert.ok(guard++<20,'effects must settle');this.dirty=false;this.cursor=0;current=this;this.tree=Component(props);for(const effect of this.pending.splice(0))effect();}},unmount(){for(const slot of this.slots)slot?.cleanup?.();}};h.flush();return h;
}
function nodes(tree,predicate){if(!tree||typeof tree!=='object')return [];const children=tree.props?.children;return [...(predicate(tree)?[tree]:[]),...(Array.isArray(children)?children:[children]).flatMap(child=>nodes(child,predicate))];}
const button=(h,label)=>nodes(h.tree,n=>n.props?.['aria-label']===label)[0];
const slide=h=>nodes(h.tree,n=>n.type?.name==='SlidingPhoto')[0];
async function tick(h,ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();await Promise.resolve();h.flush();}now=end;await Promise.resolve();h.flush();}
const motion=Object.assign(new EventTarget(),{matches:false}),pointer=Object.assign(new EventTarget(),{matches:true}),connection=Object.assign(new EventTarget(),{saveData:false});
globalThis.window={matchMedia:q=>q.includes('reduced-motion')?motion:pointer};
globalThis.document=Object.assign(new EventTarget(),{hidden:false,querySelector:()=>null});
Object.defineProperty(globalThis,'navigator',{value:{connection},configurable:true});
let intersection;
globalThis.IntersectionObserver=class{constructor(fn){intersection=fn;}observe(){}disconnect(){}};
const album={id:'own-album',title:'Own album',category:'Pictures',cover:'/images/0.jpg',images:Array.from({length:30},(_,i)=>`/images/${i}.jpg`)};
try{
 const link=new EventTarget(),host={closest:()=>link};let loads=0;
 let h=mount(Preview,{loadGallery:async()=>{loads++;return album;}},{0:host});
 assert.equal(loads,0);assert.equal(slide(h),undefined);
 link.dispatchEvent(new Event('pointerenter'));await tick(h,199);assert.equal(loads,0);await tick(h,1);assert.equal(loads,1);assert.equal(slide(h).props.src,album.images[1]);
 slide(h).props.onReady();h.flush();await tick(h,3000);assert.equal(slide(h).props.src,album.images[2]);
 link.dispatchEvent(new Event('pointerleave'));h.flush();assert.equal(slide(h),undefined);assert.equal(timers.size,0);
 for(const [object,key,value] of [[motion,'matches',true],[pointer,'matches',false],[connection,'saveData',true],[document,'hidden',true]]){const old=object[key];object[key]=value;link.dispatchEvent(new Event('pointerenter'));await tick(h,500);assert.equal(loads,1);object[key]=old;}
 link.dispatchEvent(new Event('pointerenter'));await tick(h,200);intersection([{isIntersecting:false}]);h.flush();assert.equal(slide(h),undefined);h.unmount();
 // Modal playback waits for the image; the photograph is the only visible content beyond navigation.
 let closed=false;h=mount(Viewer,{project:album,autoPlay:true,onClose:()=>closed=true});
 assert.ok(button(h,'Pause slideshow'));assert.equal(slide(h).props.src,album.images[0]);await tick(h,6000);assert.equal(slide(h).props.src,album.images[0]);
 slide(h).props.onReady();h.flush();await tick(h,5000);assert.equal(slide(h).props.src,album.images[1]);
 button(h,'Next photograph').props.onClick();h.flush();assert.equal(slide(h).props.src,album.images[2]);assert.ok(button(h,'Play slideshow'));await tick(h,6000);assert.equal(slide(h).props.src,album.images[2]);
 assert.equal(nodes(h.tree,n=>String(n.props?.['aria-label']||'').startsWith('View photograph ')).length,0,'No thumbnail strip');
 assert.equal(nodes(h.tree,n=>n.props?.className==='viewer-count-divider'||n.props?.className==='viewer-album-title').length,0,'No visible title or numeric counter');
 const controls=nodes(h.tree,n=>n.props?.className==='viewer-controls')[0];assert.equal(nodes(controls,n=>n.type==='button').length,2,'Only previous and next arrows');
 assert.equal(button(h,'Play slideshow').props.className,'viewer-motion-control','Playback control is keyboard-focus-only, without an icon');
 const dialog=nodes(h.tree,n=>n.props?.className==='viewer-surface')[0];dialog.props.onKeyDown({target:{tagName:'DIV'},key:'ArrowLeft',preventDefault(){}});h.flush();assert.equal(slide(h).props.src,album.images[1]);
 const stage=nodes(h.tree,n=>n.props?.className==='viewer-stage')[0];stage.props.onTouchStart({touches:[{clientX:200}]});stage.props.onTouchEnd({changedTouches:[{clientX:80}]});h.flush();assert.equal(slide(h).props.src,album.images[2]);
 button(h,'Play slideshow').props.onClick();h.flush();document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));h.flush();assert.ok(button(h,'Play slideshow'));document.hidden=false;
 button(h,'Close photographs').props.onClick();h.flush();await tick(h,240);assert.ok(closed);h.unmount();assert.equal(timers.size,0);
 motion.matches=true;h=mount(Viewer,{project:album,autoPlay:true,onClose(){}});assert.ok(button(h,'Play slideshow'));h.unmount();motion.matches=false;
 // A normal photo-card click opens a viewer in place; modified clicks keep the original link.
 let fetches=0;const originalFetch=globalThis.fetch;globalThis.fetch=async url=>{fetches++;assert.match(url,/^\/api\/photo-gallery\?id=own-album&preview=photos$/);return Response.json(album);};
 h=mount(Cards,{projects:[{...album,photoCount:30,filmCount:0,previewImages:album.images.slice(0,3)}],photoReview:true});
 const anchor=nodes(h.tree,n=>n.type==='a')[0];assert.equal(anchor.props['aria-haspopup'],'dialog');
 let prevented=false;anchor.props.onClick({button:0,metaKey:true,preventDefault(){prevented=true;}});assert.equal(prevented,false);assert.equal(fetches,0);
 anchor.props.onClick({button:0,preventDefault(){prevented=true;}});h.flush();await Promise.resolve();await Promise.resolve();await Promise.resolve();h.flush();
 assert.ok(prevented);assert.equal(fetches,1);const viewer=nodes(h.tree,n=>n.type?.name==='ProjectViewer')[0];assert.ok(viewer);viewer.props.onClose();h.flush();assert.equal(nodes(h.tree,n=>n.type?.name==='ProjectViewer').length,0);h.unmount();globalThis.fetch=originalFetch;
 console.log('PASS: intentional album-only hover slides, deferred loading, still touch/preferences, in-place modal clicks, autoplay readiness, manual/keyboard/swipe navigation, keyboard-only playback control, minimal modal chrome and cleanup.');
}finally{globalThis.setTimeout=realTimeout;globalThis.clearTimeout=realClear;delete globalThis.__galleryHarness;}
