import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const samples=JSON.parse(readFileSync('data/testimonials.json','utf8'));
const reviews=Array.from({length:3},(_,i)=>({id:'fixture-'+i,name:'Fixture reviewer '+i,quote:'Fixture quote '+i,attribution:i===1?'Fixture company':'',email:i===2?'fixture@example.test':''}));
const state={value:0};globalThis.__reviewState=state;
const result=await build({entryPoints:['app/testimonials.tsx'],bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic',plugins:[{name:'review-interaction',setup(b){
 b.onResolve({filter:/^(react|react\/jsx-runtime|lucide-react)$/},({path})=>({path,namespace:'review-test'}));
 b.onLoad({filter:/.*/,namespace:'review-test'},({path})=>({contents:path==='react'?'export function useState(){const state=globalThis.__reviewState;return [state.value,next=>state.value=typeof next==="function"?next(state.value):next];}':path==='react/jsx-runtime'?'export const jsx=(type,props)=>({type,props});export const jsxs=jsx;':'export const ChevronLeft="previous-icon",ChevronRight="next-icon";'}));
}}]});
const Reviews=(await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))).default;
function find(tree,predicate){if(!tree||typeof tree!=='object')return [];const children=tree.props?.children;return [...(predicate(tree)?[tree]:[]),...(Array.isArray(children)?children:[children]).flatMap(child=>find(child,predicate))];}
function render(){const tree=Reviews({reviews}),slides=find(tree,n=>n.props?.['aria-roledescription']==='slide'),active=slides.filter(n=>n.props['aria-hidden']===false);assert.equal(active.length,1);assert.equal(slides.length,reviews.length);assert.ok(slides.filter(n=>n!==active[0]).every(n=>n.props.inert===true));assert.equal(active[0].props.inert,false);return {tree,active:active[0]};}
try{
 const restored=Reviews();
 assert.equal(find(restored,n=>n.props?.['aria-roledescription']==='slide').length,samples.length,'The original sample carousel stays visible until real reviews are published.');
 assert.equal(find(restored,n=>n.props?.['aria-hidden']===false).length,1);
 assert.equal(find(restored,n=>n.type==='p')[0].props.children,samples[0].quote);
 assert.ok(find(restored,n=>n.props?.className==='testimonial-email').every(n=>n.type==='span'),'Sample emails must not be contact links.');
 find(restored,n=>n.props?.['aria-label']==='Next review')[0].props.onClick();
 assert.equal(find(find(Reviews(),n=>n.props?.['aria-hidden']===false)[0],n=>n.type==='p')[0].props.children,samples[1].quote);
 state.value=0;
 assert.equal(find(Reviews({reviews:[reviews[0]]}),n=>n.props?.['aria-roledescription']==='slide').length,1,'Published reviews replace the samples rather than mixing with them.');
 assert.ok(!JSON.stringify(Reviews({reviews:[reviews[0]]})).includes('Client Full Name'));
 assert.equal(find(Reviews({reviews:[reviews[0]]}),n=>n.type==='button').length,0,'One review needs no navigation arrows.');
 let view=render();assert.equal(view.active.props['aria-label'],`Review 1 of ${reviews.length}`);
 const controls=find(view.tree,n=>n.type==='button');assert.equal(controls.length,2);assert.ok(controls.every(n=>n.props['aria-controls']==='review-stage'));
 controls.find(n=>n.props['aria-label']==='Next review').props.onClick();view=render();assert.equal(state.value,1);assert.equal(find(view.active,n=>n.type==='p')[0].props.children,reviews[1].quote);
 for(let i=1;i<reviews.length;i++)find(view.tree,n=>n.props?.['aria-label']==='Next review')[0].props.onClick();view=render();assert.equal(state.value,0,'Next wraps to the first review');
 find(view.tree,n=>n.props?.['aria-label']==='Previous review')[0].props.onClick();view=render();assert.equal(state.value,reviews.length-1,'Previous wraps to the last review');
 let prevented=false;find(view.tree,n=>n.props?.className==='testimonials-nav')[0].props.onKeyDown({key:'ArrowLeft',preventDefault(){prevented=true;}});view=render();assert.ok(prevented);assert.equal(state.value,reviews.length-2);
 assert.equal(find(view.tree,n=>n.props?.id==='review-stage')[0].props['aria-live'],'polite');
 assert.equal(find(view.tree,n=>n.type==='img').length,0);
 for(const [i,review] of reviews.entries()){
  const slide=find(view.tree,n=>n.props?.['aria-label']===`Review ${i+1} of ${reviews.length}`)[0];
  const email=find(slide,n=>n.props?.className==='testimonial-email')[0];if(review.email){assert.equal(email.type,'a');assert.equal(email.props.href,'mailto:'+review.email);}else assert.equal(email,undefined);
  const attribution=find(slide,n=>n.props?.className==='testimonial-attribution')[0];if(review.attribution)assert.equal(attribution.props.children,review.attribution);else assert.equal(attribution,undefined);
 }
 state.value=10;const changed=Reviews({reviews:reviews.slice(0,2)});assert.equal(find(changed,n=>n.props?.['aria-hidden']===false).length,1,'Shrinking a review list still has one active slide.');
 console.log('PASS: restored sample carousel, published reviews replacing samples, inert inactive slides, manual/keyboard navigation, live announcements, optional attribution/email and changed-list safety.');
}finally{delete globalThis.__reviewState;}
