// Headless harness: runs a built game HTML (its first <script>: the whole sim) inside a Node vm with a fake DOM.
// Config goes through the game's OWN resolver: pass {preset, overrides} exactly like a preset in src/config/presets.js.
//   const G = load('dist/who-got-next.html', {overrides: {shooting: {shotWinDeep: .06}}});
//   G.run('reset(); update(.5); update(.6)');   G.run('windowFor(g.p[0], "planted").width')
// Canvas calls are recorded (G.drawLog()) so rendering can be compared too.
const fs=require('fs'),vm=require('vm');
const rect={left:0,top:0,right:410,bottom:400,width:410,height:400};
function recorder(log){const state={};return new Proxy(state,{get:(t,k)=>k in t?t[k]:(...a)=>{log.push([k,...a.map(v=>typeof v==='number'?+v.toFixed(6):v)]);},
  set:(t,k,v)=>{t[k]=v;log.push(['='+String(k),v]);return true;}});}
// storage (optional): a plain object shared between loads to simulate a reload on this device; storage.__failWrites makes setItem throw
// (storage.__failKeys: only for those keys).
function load(file,{preset,overrides,search,storage}={}){
  const log=[],E=()=>{const L={},classes=new Set(),attrs={};return {L,attrs,style:{setProperty(){}},classList:{toggle(k,on){if(on===undefined)on=!classes.has(k);on?classes.add(k):classes.delete(k);},add(k){classes.add(k);},remove(k){classes.delete(k);},contains(k){return classes.has(k);}},addEventListener(t,f){(L[t]??=[]).push(f);},setPointerCapture(){},setAttribute(k,v){attrs[k]=String(v);},getAttribute(k){return Object.prototype.hasOwnProperty.call(attrs,k)?attrs[k]:null;},removeAttribute(k){delete attrs[k];},focus(){},
    closest:()=>null,getBoundingClientRect:()=>rect,getContext:()=>recorder(log),textContent:'',innerHTML:'',disabled:false};};
  const el={},clock={now:0},q=x=>el[x]||(el[x]=E());
  const ctx=vm.createContext({document:{querySelector:q,getElementById:x=>q('#'+x),documentElement:E(),createElement:E,title:''},
    addEventListener(){},requestAnimationFrame(){},innerWidth:410,innerHeight:800,performance:{now:()=>clock.now},
    localStorage:storage?{getItem(k){if(storage.__failReads)throw new Error('SecurityError');return Object.prototype.hasOwnProperty.call(storage,k)?storage[k]:k==='wgn-howto-seen'?'1':null;},setItem(k,v){if(storage.__failWrites||(storage.__failKeys||[]).includes(k))throw new Error('QuotaExceededError');storage[k]=String(v);},removeItem(k){if(storage.__failWrites||storage.__failRemovals)throw new Error('SecurityError');delete storage[k];}}:{getItem:k=>k==='wgn-howto-seen'?'1':null,setItem(){},removeItem(){}},WGN_PRESET:preset,WGN_OVERRIDES:overrides});
  if(search!==undefined)Object.assign(ctx,{location:{search,hash:''},URLSearchParams});
  const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
  vm.runInContext(src,ctx,{filename:file});const run=s=>vm.runInContext(s,ctx);run('closeMenu()');run('sb.setPointerCapture=()=>{}');
  let T=1000;const ev=(type,x,y,id=1,target)=>{T+=40;(el.main.L[type]||[]).forEach(f=>f({isPrimary:id===1,pointerId:id,clientX:x,clientY:y,timeStamp:T,target:target||el.main,cancelable:true,preventDefault(){}}));};
  return {run,ev,el,clock,drawLog:()=>log.splice(0),hud:()=>['#score','#note','#shoot','#restart','#mode','#tip','#rules'].map(s=>q(s).textContent||q(s).innerHTML)};
}
// Deterministic scripted + seeded-random play. Same calls on every game passed in; snapshot() after each action.
function play(games,steps,seed,snapshot){let s=seed>>>0;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;const out=[];
  for(const G of games)G.run("reset()");
  for(let i=0;i<steps;i++){const r=rnd(),a=rnd(),b=rnd(),n=1+Math.floor(rnd()*30);
    for(const G of games){
      if(G.run('g.win'))G.run("reset(rnd>.5?'drill':'game')".replace('rnd',a));
      if(r<.30){G.ev('pointerdown',40+a*200,300+b*90);G.ev('pointermove',40+a*200+(b-.5)*90,300+b*90+(a-.5)*90);}
      else if(r<.40)G.ev('pointerup',0,0);
      else if(r<.52){const t=G.run(`[g.p[${Math.floor(a*3)}].x,g.p[${Math.floor(a*3)}].y-6]`);G.ev('pointerdown',t[0],t[1],3,G.el['#court']);G.ev('pointerup',t[0],t[1],3);}
      else if(r<.64){G.clock.now+=1;G.run(`sb.onpointerdown({pointerId:7,timeStamp:${G.clock.now}})`);}
      else if(r<.74){G.clock.now+=1;G.run(`sb.onpointerup({pointerId:7,timeStamp:${G.clock.now}})`);}
      for(let k=0;k<n;k++){G.clock.now+=1000/60;G.run(`update(1/60);simTS={t:${G.clock.now},scale:1}`);}
      if(i%5===0)G.run('draw()');
    }
    out.push(games.map(G=>snapshot(G)));}
  return out;}
module.exports={load,play};
