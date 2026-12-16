'use strict';
// Park roster schema v1: {v,seed,focus,starters,opponents,lead}. It lives
// inside checkpoint v2. Tuning affects only new draws, not saved rosters.
// LEGACY: new runs use the Circuit draft (src/config/draft.js). v1 saves still load and play unchanged; generate() is kept
// only to build v1 fixtures in tests. This file also provides the shared seeded helpers, player check and looks.
WGN.procedural={
  schema:1,
  keys:['three','defense','rebounding'],
  focuses:['three','defense','rebounding'],
  roleOf:{three:'shooter',defense:'stopper',rebounding:'stretch'},
  weaknessOf:{three:'defense',defense:'three',rebounding:'defense'},
  starter:{focusBand:[74,80],specialtyBand:[66,72],weaknessBand:[32,44],middleBand:[46,62],cap:80,budget:172},
  local:{jitter:6,specialtyCap:96,otherCap:78,weaknessCap:60,budgetSlack:4,leadEdge:2},
  nicknames:['Ace','Blaze','Boomer','Buckets','Chip','Cruz','Deuce','Dime','Drift','Echo','Fade','Gator','Hook','Juke','Kip','Lefty',
    'Loop','Mags','Nash','Nova','Ozzie','Pace','Quill','Rook','Rumble','Scoop','Skye','Spin','Sterling','Tempo','Trey','Vic','Wheels','Zeke','Zip','Rio'],
  appearance:{skin:null,hair:null,look:{brown:5,blond:3,bald:2},headband:.15,armband:.12},
};
(function(P){
  const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  P.rng=function(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};};
  const int=(r,lo,hi)=>lo+Math.floor(r()*(hi-lo+1));
  const pickWeighted=(r,entries)=>{const total=entries.reduce((s,[,w])=>s+w,0);let x=r()*total;for(const [v,w] of entries){if((x-=w)<0)return v;}return entries[entries.length-1][0];};
  const shuffle=(r,list)=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const sum=o=>P.keys.reduce((s,k)=>s+o[k],0);
  P.specialtyOf=r=>P.keys.reduce((b,k)=>r[k]>r[b]?k:b,P.keys[0]);
  P.weaknessKey=(r,s)=>P.keys.filter(k=>k!==s).reduce((b,k)=>r[k]<=r[b]?k:b,P.keys.find(k=>k!==s));
  const skinCount=()=>(typeof COLORS!=='undefined'?COLORS:WGN.colors).scene.skin.length;
  P.authoredNames=function(){const C=WGN.circuit,out=new Set();
    for(const t of [...C.opponents,...C.rec.opponents,...C.underpass.opponents,C.rec.boss,C.underpass.boss])for(const p of t.players)out.add(p.name);
    for(const p of WGN.roster)out.add(p.name);return out;};
  P.enabled=function(search){
    if(typeof WGN_PROCEDURAL!=='undefined')return WGN_PROCEDURAL===true;
    try{return typeof URLSearchParams!=='undefined'&&new URLSearchParams(search||'').get('procedural')==='1';}catch(_){return false;}
  };
  function starterRatings(R,T,spec,focus){
    const S=T.starter,band=spec===focus?S.focusBand:S.specialtyBand,weak=T.weaknessOf[spec],mid=T.keys.find(k=>k!==spec&&k!==weak),r={};
    r[spec]=Math.min(S.cap,int(R,band[0],band[1]));r[weak]=int(R,S.weaknessBand[0],S.weaknessBand[1]);
    r[mid]=Math.max(r[weak]+1,Math.min(int(R,S.middleBand[0],S.middleBand[1]),r[spec]-1,S.budget-r[spec]-r[weak]));
    return Object.fromEntries(T.keys.map(k=>[k,r[k]]));
  }
  function localRatings(R,T,authored,minSpec){
    const L=T.local,a=authored.ratings,s=P.specialtyOf(a),w=P.weaknessKey(a,s),m=T.keys.find(k=>k!==s&&k!==w),v={};
    for(const k of T.keys)v[k]=Math.max(0,Math.min(100,a[k]+int(R,-L.jitter,L.jitter)));
    v[m]=Math.min(v[m],L.otherCap);v[w]=Math.min(v[w],L.weaknessCap,v[m]-1);
    v[s]=Math.min(L.specialtyCap,Math.max(v[s],v[m]+1,minSpec));
    let over=v[s]+v[m]+v[w]-(sum(a)+L.budgetSlack);
    if(over>0){const cut=Math.min(over,v[m]-v[w]-1);v[m]-=cut;over-=cut;}
    if(over>0){const cut=Math.min(over,v[s]-Math.max(v[m]+1,minSpec));v[s]-=cut;over-=cut;}
    if(over>0)v[w]=Math.max(0,v[w]-over);
    return Object.fromEntries(T.keys.map(k=>[k,v[k]]));
  }
  function looks(Lr,T,skins){
    const A=T.appearance,styles=WGN.hairStyles;
    const skin=pickWeighted(Lr,Array.from({length:skins},(_,i)=>[i,A.skin?A.skin[i]||0:1]));
    const look=pickWeighted(Lr,Object.entries(A.look));
    const hair=look==='bald'?0:pickWeighted(Lr,styles.map((s,i)=>[i,s?(A.hair?A.hair[i]||0:1):0]));
    return {skin,hair,look,hasHeadband:Lr()<A.headband,hasRightArmband:Lr()<A.armband,hasLeftArmband:Lr()<A.armband};
  }
  P.generate=function(seed,focus,opt={}){
    const T=opt.tuning||P,teams=opt.teams||WGN.circuit.opponents,skins=opt.skins||skinCount();
    if(!Number.isInteger(seed)||seed<0||seed>0xFFFFFFFF)throw new RangeError('Invalid procedural seed');
    if(!T.focuses.includes(focus))throw new RangeError('Invalid scouting focus');
    const R=P.rng(seed),Lr=P.rng((seed^0x9E3779B9)>>>0);
    const specs=shuffle(R,[focus,...T.keys.filter(k=>k!==focus)]);
    const starterRatingsList=specs.map(s=>starterRatings(R,T,s,focus));
    const focusValue=starterRatingsList[specs.indexOf(focus)][focus];
    const candidates=[];teams.slice(0,-1).forEach((t,team)=>t.players.forEach((p,slot)=>{if(P.specialtyOf(p.ratings)===focus)candidates.push({team,slot});}));
    const lead=candidates.length?candidates[Math.floor(R()*candidates.length)]:null;
    const localList=teams.map((t,ti)=>t.players.map((p,si)=>localRatings(R,T,p,lead&&lead.team===ti&&lead.slot===si?focusValue+T.local.leadEdge:0)));
    const reserved=P.authoredNames(),names=shuffle(Lr,T.nicknames.filter(n=>!reserved.has(n)));
    const count=3+teams.reduce((s,t)=>s+t.players.length,0);
    if(names.length<count)throw new Error('Not enough procedural nicknames');
    const numbers=shuffle(Lr,Array.from({length:100},(_,i)=>i));let k=0;
    const person=(role,ratings)=>{const name=names[k],jersey=numbers[k++],look=looks(Lr,T,skins);
      return {name,displayName:'#'+jersey+' '+name,jersey,skin:look.skin,hair:look.hair,look:look.look,role,ratings,
        hasHeadband:look.hasHeadband,hasRightArmband:look.hasRightArmband,hasLeftArmband:look.hasLeftArmband};};
    const starters=specs.map((s,i)=>person(T.roleOf[s],starterRatingsList[i]));
    const opponents=teams.map((t,ti)=>t.players.map((p,si)=>person(p.role,localList[ti][si])));
    return {v:T.schema,seed,focus,starters,opponents,lead};
  };
  const BANDS=['hasHeadband','hasRightArmband','hasLeftArmband'];
  P.bandKeys=BANDS;
  function validPlayer(p,skins){
    if(!isObj(p)||typeof p.name!=='string'||!p.name||p.name.length>40||typeof p.displayName!=='string'||p.displayName.length>60)return false;
    if(!Number.isInteger(p.jersey)||p.jersey<0||p.jersey>99||!Number.isInteger(p.skin)||p.skin<0||p.skin>=skins)return false;
    if(!Number.isInteger(p.hair)||!WGN.hairStyles[p.hair]||!['brown','blond','bald'].includes(p.look)||!WGN.roles.includes(p.role))return false;
    if(!isObj(p.ratings)||Object.keys(p.ratings).length!==P.keys.length||!P.keys.every(k=>Number.isInteger(p.ratings[k])&&p.ratings[k]>=0&&p.ratings[k]<=100))return false;
    return BANDS.every(b=>typeof p[b]==='boolean');
  }
  P.validPlayer=validPlayer;P.looks=looks;P.skinCount=skinCount;P.util={int,pickWeighted,shuffle};
  P.validRoster=function(proc,opt={}){
    const teams=opt.teams||WGN.circuit.opponents,skins=opt.skins||skinCount();
    if(!isObj(proc)||proc.v!==P.schema||!Number.isInteger(proc.seed)||proc.seed<0||proc.seed>0xFFFFFFFF||!P.focuses.includes(proc.focus))return false;
    if(!Array.isArray(proc.starters)||proc.starters.length!==3||!Array.isArray(proc.opponents)||proc.opponents.length!==teams.length)return false;
    if(proc.opponents.some((t,i)=>!Array.isArray(t)||t.length!==teams[i].players.length))return false;
    const all=[...proc.starters,...proc.opponents.flat()];
    if(!all.every(p=>validPlayer(p,skins)))return false;
    if(new Set(all.map(p=>p.name)).size!==all.length||new Set(all.map(p=>p.jersey)).size!==all.length)return false;
    const reserved=P.authoredNames();if(all.some(p=>reserved.has(p.name)))return false;
    if(proc.lead===null)return true;
    return isObj(proc.lead)&&Number.isInteger(proc.lead.team)&&proc.lead.team>=0&&proc.lead.team<teams.length-1&&
      Number.isInteger(proc.lead.slot)&&!!proc.opponents[proc.lead.team][proc.lead.slot];
  };
})(WGN.procedural);
