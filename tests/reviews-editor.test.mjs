import assert from 'node:assert/strict';
import {build} from 'esbuild';
const harness={state:[],cursor:0};globalThis.__reviewEditor=harness;
const compiled=await build({entryPoints:['app/admin/reviews.tsx'],bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic',plugins:[{name:'review-editor-interactions',setup(b){
 b.onResolve({filter:/^(react|react\/jsx-runtime|lucide-react)$/},({path})=>({path,namespace:'fixture'}));
 b.onResolve({filter:/accessible-dialog$/},()=>({path:'dialog',namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({contents:path==='react'?'export function useState(initial){const h=globalThis.__reviewEditor,i=h.cursor++;if(!(i in h.state))h.state[i]=initial;return [h.state[i],value=>h.state[i]=typeof value==="function"?value(h.state[i]):value];}export function useEffect(){}export function useRef(value){return {current:value};}':path==='react/jsx-runtime'?'export const jsx=(type,props)=>({type,props});export const jsxs=jsx;':path==='dialog'?'export default "dialog-fixture";':'export const Check="check",LoaderCircle="loading",Plus="plus",Trash2="trash";'}));
}}]});
const Editor=(await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'))).default;
function find(tree,predicate){if(!tree||typeof tree!=='object')return [];const children=tree.props?.children;return [...(predicate(tree)?[tree]:[]),...(Array.isArray(children)?children:[children]).flatMap(child=>find(child,predicate))];}
function text(tree){if(typeof tree==='string')return tree;if(!tree||typeof tree!=='object')return '';const c=tree.props?.children;return (Array.isArray(c)?c:[c]).map(text).join('');}
const render=()=>{harness.cursor=0;return Editor({onEditingChange:()=>{}});};
const button=(tree,label)=>find(tree,n=>n.type==='button'&&text(n).trim()===label)[0];
function field(label,value){const node=find(render(),n=>n.type==='label'&&(Array.isArray(n.props.children)?n.props.children[0]:n.props.children)===label)[0];find(node,n=>n.type==='input'||n.type==='textarea')[0].props.onChange({target:{value}});}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const originalFetch=globalThis.fetch,calls=[];let server={reviews:[],revision:0},fail=false;
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'/api/studio/reviews');const body=options.body?JSON.parse(options.body):null;calls.push({method:options.method,body});
 if(options.method==='GET')return Response.json(server);
 if(fail)return Response.json({error:'Reviews changed in another window. Reload the list before saving again.'},{status:409});
 assert.equal(body.revision,server.revision);
 if(options.method==='POST')server={reviews:[body.review],revision:server.revision+1};
 if(options.method==='DELETE'){assert.equal(body.id,server.reviews[0].id);server={reviews:[],revision:server.revision+1};}
 return Response.json(server);
};
try{
 harness.state=[server,null,null,false,'',''];
 assert.match(text(render()),/No reviews yet/);
 button(render(),'Add review').props.onClick();
 button(render(),'Save draft').props.onClick();await settle();assert.equal(calls.length,0);assert.match(harness.state[4],/reviewer's name/);
 field('Reviewer’s name','Fixture reviewer');field('Role or company (optional)','Fixture company');field('Review','Exact supplied fixture wording.');
 button(render(),'Save draft').props.onClick();await settle();assert.equal(server.reviews[0].published,false);assert.equal(server.reviews[0].quote,'Exact supplied fixture wording.');assert.equal(harness.state[1],null);
 button(render(),'Edit review').props.onClick();const form=find(render(),n=>n.type==='form')[0];form.props.onSubmit({preventDefault(){}});await settle();assert.equal(server.reviews[0].published,true);assert.equal(server.reviews[0].name,'Fixture reviewer');
 button(render(),'Edit review').props.onClick();field('Review','Unsaved fixture edit.');fail=true;button(render(),'Save draft').props.onClick();await settle();assert.match(harness.state[4],/another window/);assert.equal(harness.state[1].quote,'Unsaved fixture edit.');assert.equal(harness.state[3],false);
 const count=calls.length;button(render(),'Cancel').props.onClick();assert.equal(calls.length,count);assert.equal(harness.state[1],null);
 fail=false;button(render(),'Edit review').props.onClick();button(render(),'Save draft').props.onClick();await settle();assert.equal(server.reviews[0].published,false);
 const remove=find(render(),n=>n.type==='button'&&n.props['aria-label']==='Remove review by Fixture reviewer')[0];remove.props.onClick();assert.ok(harness.state[2]);button(render(),'Keep review').props.onClick();assert.equal(harness.state[2],null);assert.equal(server.reviews.length,1);
 find(render(),n=>n.type==='button'&&n.props['aria-label']==='Remove review by Fixture reviewer')[0].props.onClick();button(render(),'Remove review').props.onClick();await settle();assert.equal(server.reviews.length,0);assert.match(text(render()),/No reviews yet/);
 console.log('PASS: review editor validates blank entries, saves exact feedback as drafts, publishes/unpublishes explicitly, retains failed edits, cancels safely and confirms removal.');
}finally{globalThis.fetch=originalFetch;delete globalThis.__reviewEditor;}
