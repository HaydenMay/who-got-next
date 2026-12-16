'use strict';
// ============================================================================================
// CREW LOCKER rules + store. Catalog and tunables: src/config/locker.js.
//
// Evidence (written by src/ui/circuit.js into the run checkpoint before anything is credited):
//   match = {k: durable id `${runId}:${n}`, zone, boss: 'kings'|'board'|'deadbolt'|null, s:[ours, theirs], rec: recruits in the trio,
//            crew: carry-your-crew run?, ev: match ledger evidence (src/game/ledger.js)}
//   run   = {k: runId, matches: [match...], final: [{name, origin, kind, ratings}] (Deadbolt tip-off, before growth),
//            locals: {rec:[beaten local ids], underpass:[...]}, localCount: {rec, underpass}}
// Every credit is keyed by its durable id; a key already credited never counts again (repeated callbacks, resumed runs, stale tabs).
// Anything malformed earns nothing (fail closed). Nothing is backfilled from before this build.
// ============================================================================================
const LOCKER=(()=>{
  const L=WGN.locker,KITS=L.kits,byId=new Map(KITS.map(k=>[k.id,k]));
  const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),nat=v=>Number.isInteger(v)&&v>=0;
  const evOk=e=>isObj(e)&&Array.isArray(e.pts)&&e.pts.length===3&&e.pts.every(nat)&&['outsideTries','lostLive','redOreb','extra'].every(k=>nat(e[k]));
  const matchOk=m=>isObj(m)&&typeof m.k==='string'&&m.k.length<=140&&Array.isArray(m.s)&&m.s.length===2&&m.s.every(nat)&&m.s[0]>m.s[1]&&
    [null,'kings','board','deadbolt'].includes(m.boss??null)&&nat(m.rec??0);
  // ---- match feats (any Circuit win)
  function matchUnlocks(m){if(!matchOk(m))return [];const out=[],e=evOk(m.ev)?m.ev:null;
    if(m.rec>0)out.push('fresh_ink');
    if(m.s[1]===0)out.push('shutout');
    if(m.boss&&e&&e.pts.every(p=>p>0))out.push('share_rock');
    if(m.boss&&e&&e.lostLive===0)out.push('clean_hands');
    if(m.boss==='board'&&e&&e.redOreb===0)out.push('box_out');
    if(m.boss==='deadbolt'&&e&&e.extra>=byId.get('extra_pass').at)out.push('extra_pass');
    return out;}
  // ---- full-clear feats (carry-your-crew runs only)
  const top=r=>L.tiePriority.reduce((b,k)=>r[k]>r[b]?k:b,L.tiePriority[0]);
  function runUnlocks(R){
    if(!isObj(R)||typeof R.k!=='string'||!Array.isArray(R.final)||R.final.length!==3||!Array.isArray(R.matches))return [];
    const F=R.final;if(!F.every(p=>isObj(p)&&isObj(p.ratings)&&L.tiePriority.every(k=>Number.isFinite(p.ratings[k]))&&typeof p.origin==='string'&&typeof p.kind==='string'))return [];
    const ms=R.matches.filter(matchOk),bossGame=b=>ms.find(m=>m.boss===b),dead=bossGame('deadbolt');if(!dead)return [];
    const count=(f,v)=>F.filter(p=>p[f]===v).length,mix=(f,want)=>Object.entries(want).every(([v,n])=>count(f,v)===n);
    const out=['night_shift'],R_=p=>p.ratings;
    for(const k of KITS){let ok=false;
      switch(k.req){
        case 'founders':ok=count('origin','draft')===3;break;
        case 'secondWind':ok=count('origin','draft')===0;break;
        case 'origins':ok=mix('origin',k.mix);break;
        case 'kinds':ok=mix('kind',k.mix);break;
        case 'fullRoute':ok=isObj(R.locals)&&isObj(R.localCount)&&['rec','underpass'].every(z=>nat(R.localCount[z])&&R.localCount[z]>0&&
          Array.isArray(R.locals[z])&&new Set(R.locals[z]).size===R.localCount[z]);break;
        case 'lanes':{const t=F.map(p=>top(R_(p)));ok=new Set(t).size===3&&F.every((p,i)=>R_(p)[t[i]]>=k.at);break;}
        case 'twoWay':ok=F.every(p=>R_(p).three>=k.at&&R_(p).defense>=k.at);break;
        case 'allAbove':ok=F.every(p=>R_(p)[k.key]>k.over);break;
        case 'allAtLeast':ok=F.every(p=>R_(p)[k.key]>=k.at);break;
        case 'franchise':ok=F.some(p=>L.tiePriority.some(r=>R_(p)[r]>=k.at));break;
        case 'insideJob':ok=evOk(dead.ev)&&dead.ev.outsideTries===0;break;
        case 'clamps':ok=['kings','board','deadbolt'].every(b=>{const m=bossGame(b);return !!m&&m.s[1]<=k.at;});break;
      }
      if(ok)out.push(k.id);}
    return out;}
  // ---- store: {v, rev, own:{id:{at}}, n:{crew,circuit,clears}, done:[credited keys], eq:kit id|null}
  const get=k=>{try{return {ok:true,value:localStorage.getItem(k)}}catch(_){return {ok:false,value:null}}};
  const set=(k,v)=>{try{localStorage.setItem(k,v);return localStorage.getItem(k)===v}catch(_){return false}};
  const del=k=>{try{localStorage.removeItem(k);return true}catch(_){return false}};
  const empty=()=>({v:L.version,rev:0,own:{},n:{crew:0,circuit:0,clears:0},done:[],eq:null});
  function sanitize(o){const s=empty();s.rev=nat(o.rev)?o.rev:0;
    if(isObj(o.own))for(const [id,v] of Object.entries(o.own))if(typeof id==='string'&&id.length<=60&&isObj(v))s.own[id]={at:typeof v.at==='string'?v.at.slice(0,140):''};
    if(isObj(o.n))for(const k of Object.keys(s.n))if(nat(o.n[k]))s.n[k]=o.n[k];
    if(Array.isArray(o.done))s.done=o.done.filter(x=>typeof x==='string'&&x.length<=140).slice(-L.creditMemory);
    s.eq=typeof o.eq==='string'&&(o.eq===L.defaultKit.id||byId.has(o.eq))?o.eq:null;return s;}
  // status: valid | empty | invalid (unreadable JSON or shape; treated as empty, moved aside before it is ever overwritten) | future | error
  function read(){const got=get(L.storeKey);if(!got.ok)return {status:'error',data:empty()};if(got.value===null)return {status:'empty',data:empty()};
    let o;try{o=JSON.parse(got.value)}catch(_){return {status:'invalid',data:empty(),raw:got.value};}
    if(!isObj(o)||!Number.isInteger(o.v))return {status:'invalid',data:empty(),raw:got.value};
    if(o.v>L.version)return {status:'future',data:sanitize(o)};
    return {status:'valid',data:sanitize(o)};}
  function write(cur,data){if(cur.status==='future'||cur.status==='error')return false;
    if(cur.status==='invalid'&&!set(L.storeKey+'-unreadable',cur.raw))return false;   // keep the unreadable copy for inspection
    data.rev=cur.data.rev+1;const raw=JSON.stringify(data);if(!set(L.storeKey,raw))return false;
    const back=read();return back.status==='valid'&&back.data.rev===data.rev;}
  // Credits: [{k, kind:'match'|'run', match?|run?}]. Counters move only for keys not yet credited; unlocks are idempotent anyway.
  function apply(data,credits){const done=new Set(data.done),newly=[];
    const unlock=(id,at)=>{if(byId.has(id)&&!data.own[id]){data.own[id]={at};newly.push(id);}};
    for(const c of credits){if(!isObj(c)||typeof c.k!=='string')continue;const key=c.kind+':'+c.k;
      if(c.kind==='match'&&matchOk(c.match)){if(!done.has(key)){data.n.circuit++;if(c.match.crew)data.n.crew++;done.add(key);data.done.push(key);}
        for(const id of matchUnlocks(c.match))unlock(id,c.k);}
      if(c.kind==='run'&&isObj(c.run)){const ids=runUnlocks(c.run);
        if(ids.length&&!done.has(key)){data.n.clears++;done.add(key);data.done.push(key);}
        for(const id of ids)unlock(id,c.k);}}
    for(const k of KITS){const n=k.req==='crewWins'?data.n.crew:k.req==='circuitWins'?data.n.circuit:k.req==='clears'?data.n.clears:null;if(n!==null&&n>=k.at)unlock(k.id,'count');}
    data.done=data.done.slice(-L.creditMemory);return newly;}
  // Outbox: credits that could not reach the locker yet. Drained on every successful locker write.
  function readOutbox(){const got=get(L.outboxKey);if(!got.ok||got.value===null)return [];try{const o=JSON.parse(got.value);return Array.isArray(o?.items)?o.items.filter(isObj).slice(-60):[];}catch(_){return [];}}
  // Returns {status:'saved'|'queued'|'failed', newly:[kit ids]}. saved = in the locker; queued = safe in the outbox, retried later.
  function credit(credits){const cur=read(),data=JSON.parse(JSON.stringify(cur.data)),box=readOutbox();
    const newly=apply(data,[...box,...credits]);
    if(write(cur,data)){if(box.length)del(L.outboxKey);return {status:'saved',newly};}
    const items=[...box,...credits].slice(-60);
    return {status:credits.length&&set(L.outboxKey,JSON.stringify({v:1,items}))?'queued':'failed',newly:[]};}
  const drain=()=>readOutbox().length?credit([]):{status:'saved',newly:[]};
  function state(){const r=read(),d=r.data;return {status:r.status,owned:new Set([L.defaultKit.id,...Object.keys(d.own).filter(id=>byId.has(id))]),
    counts:{...d.n},equipped:d.eq&&(d.eq===L.defaultKit.id||d.own[d.eq])?d.eq:L.defaultKit.id};}
  // Equip: owned kits only, never in a read-only (showcase) view.
  function equip(id){const cur=read();if(id!==L.defaultKit.id&&!cur.data.own[id])return false;const data=JSON.parse(JSON.stringify(cur.data));data.eq=id;return write(cur,data);}
  const kit=id=>id===L.defaultKit.id?L.defaultKit:byId.get(id)||null;
  return {matchUnlocks,runUnlocks,credit,drain,state,equip,kit,read,kits:KITS};
})();
// The kit the Blue side wears in the Circuit (the default kit anywhere else). Read by the player renderer.
function lockerKitColors(){const s=LOCKER.state(),k=LOCKER.kit(s.equipped)||WGN.locker.defaultKit;return {primary:k.primary,secondary:k.secondary};}
// Red's colors against a Blue kit: kept unless the two jersey colors are too close (RGB distance), else the first alternate far
// enough away (or, failing that, the farthest one). The jersey color carries the team read at gameplay distance.
function lockerRedColors(blue,red){const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),d=(a,b)=>Math.hypot(...hex(a).map((v,i)=>v-hex(b)[i]));
  const C=WGN.locker.clash,gap=r=>d(blue.primary,r.primary);if(gap(red)>=C.minDistance)return red;
  return C.redAlternates.find(r=>gap(r)>=C.minDistance)||C.redAlternates.reduce((a,b)=>gap(b)>gap(a)?b:a);}
