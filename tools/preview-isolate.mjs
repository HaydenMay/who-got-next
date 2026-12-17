// Review preview: a built single file whose saves can never touch the live game's. Every localStorage key is read and written under a
// prefix (default 'wgn-preview:'), so even on the same origin as the live build the preview starts empty and leaves live saves alone.
//   node tools/preview-isolate.mjs <built.html> <out.html> [prefix]
import fs from 'node:fs';
const [src,out,prefix='wgn-preview:']=process.argv.slice(2);
if(!src||!out){console.error('usage: node tools/preview-isolate.mjs <built.html> <out.html> [prefix]');process.exit(1);}
const shim=`<script data-preview-storage>(()=>{const P=${JSON.stringify(prefix)};let real=null;try{real=window.localStorage;}catch(_){}
const own=()=>{const out=[];if(!real)return out;for(let i=0;i<real.length;i++){const k=real.key(i);if(k&&k.startsWith(P))out.push(k.slice(P.length));}return out;};
const store={getItem:k=>real?real.getItem(P+k):null,setItem:(k,v)=>{if(!real)throw new Error('storage unavailable');real.setItem(P+k,String(v));},
  removeItem:k=>{if(real)real.removeItem(P+k);},clear:()=>{for(const k of own())real.removeItem(P+k);},key:i=>own()[i]??null,get length(){return own().length;}};
try{Object.defineProperty(window,'localStorage',{configurable:true,get:()=>store});window.WGN_PREVIEW_STORAGE=P;}catch(e){console.warn('preview storage isolation unavailable',e);}})();</script>`;
let html=fs.readFileSync(src,'utf8');const mark='<meta charset=utf-8>',at=html.indexOf(mark);if(at<0)throw new Error('no charset meta in '+src);
html=html.slice(0,at+mark.length)+shim+html.slice(at+mark.length);   // before any game script runs
html=html.replace(/<title>([^<]*)<\/title>/,(_,t)=>`<title>${t} · review preview</title><meta name="claude:search" content="A phone-first 3v3 half-court streetball game in the browser. Draft a crew, play quick games with a touch stick and Shoot button, and browse earned kits. Review build with its own saves.">`);
fs.mkdirSync(out.replace(/\/[^/]*$/,''),{recursive:true});fs.writeFileSync(out,html);console.log('wrote',out,(html.length/1024).toFixed(1)+' KB, storage prefix',prefix);
