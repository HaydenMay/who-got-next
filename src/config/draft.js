'use strict';
// ============================================================================================
// CIRCUIT DRAFT (opt-in preview: ?procedural=1). A fresh Circuit run at any court opens with three quick picks.
// Pure and seeded: the same seed, zone and data give the same draft. Ratings and cosmetics use separate streams, so an
// appearance weight can never change a rating. No simulation RNG is used, and nothing is drawn while rendering.
//
// Three schemas, all loaded and played as they were saved; nothing is converted or rerolled:
//   schema 4 (WGN.draft, every fresh draft): Speed + IQ. Six ratings: three (Jump Shooting), finishing, defense, rebounding,
//     speed, iq. Exactly budget (300) per player and a hard cap of 75 on any rating. Each player has one of 37 profiles:
//     All-Around, a single specialty (6) or an ordered primary/secondary pair (30), shown with 22 labels (a pair and its reverse
//     share a label; the real ratings show which leads). See profiles, bands and labels below.
//   schema 3 (WGN.draft.dribble): six ratings with dribbling instead of iq, 300 points (the earlier six-rating preview).
//   schema 2 (WGN.draft.legacy): three ratings, 150 points.
//
// Draft record: {v:schema, seed, zone:'park'|'rec'|'underpass', budget, offers:[[P,P,P] per pick], picks:[chosen index per
//   finished pick], opponents:[[P,P,P] per local crew, authored order], boss:[P,P,P] | null (The Park has no boss)}
//   Schema 4: every pick offers three generated players, nine different labels across the three picks (default pool), never
//   ranked or marked; there is no fixed first pick. Schemas 2 and 3: pick 1 offers familiar regulars, picks 2 and 3 generated
//   players. Locals are generated from each authored slot's role and its crew's style, never from a name. boss: the authored
//   boss players unchanged (name, look, role, number; the crew keeps its plan) with tuned budget spreads.
//   P is the roster player shape documented in procedural.js, with ratings over the schema's keys; schema 4 players also carry
//   profile ('all', a key, or 'primary+secondary').
// Saved runs: schema 2 -> checkpoint v3, schema 3 -> v4, schema 4 -> v5 (older builds treat a newer one as a future save).
// All values are playtest tunables, not settled balance.
// ============================================================================================
(function(){
  const IDS={Dre:{name:'Dre',displayName:'#10 Dre',jersey:10,skin:0,hair:9,look:'brown'},Kenji:{name:'Kenji',displayName:'#7 Kenji',jersey:7,skin:0,hair:10,look:'brown'},
    Marcus:{name:'Marcus',displayName:'#21 Marcus',jersey:21,skin:1,hair:17,look:'brown'},Theo:{name:'Theo',displayName:'#44 Theo',jersey:44,skin:1,hair:15,look:'brown'},
    Rico:{name:'Rico',displayName:'#3 Rico',jersey:3,skin:1,hair:18,look:'brown'},Sol:{name:'Sol',displayName:'#32 Sol',jersey:32,skin:0,hair:16,look:'brown'}};
  // Generated first names. They never reuse an authored or regular name.
  const NAMES=['Andre','Benny','Calvin','Darius','Eli','Felix','Gabe','Hector','Isaiah','Jalen','Kofi','Luis','Malik','Nate','Omar','Pedro',
    'Quentin','Reggie','Sami','Terrell','Victor','Wes','Xavier','Yusuf','Zion','Rafael','Mateo','Jamal','Tyrese','Devin','Carlos',
    'Elijah','Rashad','Kai','Tariq','Owen','Luca','Desmond','Jordan','Miles'];
  const sp=(three,finishing,defense,rebounding,speed,dribbling)=>({three,finishing,defense,rebounding,speed,dribbling});
  // ---- schema 3: six ratings, 300 points. Spreads are relative and scaled to exactly budget; jitter is +/- per rating before the
  // exact fit. A specialist keeps his specialty strictly on top. Tradeoffs stay separated: the slasher is fast and finishes but is
  // no handler or shooter; the shooter handles but does not finish; the rebounder finishes inside and is slow.
  const DRIBBLE={
    schema:3,
    budget:300,
    picks:3,
    keys:['three','finishing','defense','rebounding','speed','dribbling'],
    archetypes:{
      balanced:{role:null,spread:sp(55,55,50,45,50,45),jitter:4},
      shooter:{role:'shooter',spread:sp(80,35,30,45,50,60),jitter:5},
      stopper:{role:'stopper',spread:sp(30,45,80,55,55,35),jitter:5},
      rebounder:{role:'stretch',spread:sp(40,65,45,80,35,35),jitter:5},
      slasher:{role:null,spread:sp(30,80,40,35,75,40),jitter:5},
    },
    // A crew slot with no authored role becomes a slasher when the crew's hidden plan leans on cuts at least this much.
    slasherCutLean:2,
    regulars:[
      {...IDS.Dre,archetype:'balanced',spread:sp(55,55,50,45,50,45)},{...IDS.Kenji,archetype:'shooter',spread:sp(80,35,30,45,50,60)},
      {...IDS.Marcus,archetype:'stopper',spread:sp(30,45,80,55,55,35)},{...IDS.Theo,archetype:'rebounder',spread:sp(40,65,45,80,35,35)},
      {...IDS.Rico,archetype:'slasher',spread:sp(30,80,40,35,75,40)},
    ],
    names:NAMES,
    bosses:{
      rec:{Mason:sp(45,65,50,80,30,30),Pike:sp(30,45,75,60,55,35),Hinge:sp(55,55,45,50,50,45)},
      underpass:{Flint:sp(75,45,55,30,50,45),Bolt:sp(25,55,75,65,45,35),Vice:sp(35,45,75,50,55,40)},
    },
    appearance:null,   // null = WGN.procedural.appearance (art tuning, not demographics)
  };
  // ---- schema 2 (legacy): the three-rating, 150-point draft, unchanged.
  const LEGACY={
    schema:2,
    budget:150,
    picks:3,
    keys:['three','defense','rebounding'],
    archetypes:{
      balanced:{role:null,spread:{three:60,defense:45,rebounding:45},jitter:4},
      shooter:{role:'shooter',spread:{three:70,defense:25,rebounding:55},jitter:6},
      stopper:{role:'stopper',spread:{three:30,defense:70,rebounding:50},jitter:6},
      rebounder:{role:'stretch',spread:{three:45,defense:35,rebounding:70},jitter:6},
    },
    regulars:[
      {...IDS.Dre,archetype:'balanced',spread:{three:60,defense:45,rebounding:45}},{...IDS.Kenji,archetype:'shooter',spread:{three:70,defense:25,rebounding:55}},
      {...IDS.Marcus,archetype:'stopper',spread:{three:30,defense:70,rebounding:50}},{...IDS.Theo,archetype:'rebounder',spread:{three:42,defense:36,rebounding:72}},
    ],
    names:NAMES,
    bosses:{
      rec:{Mason:{three:40,defense:42,rebounding:68},Pike:{three:28,defense:66,rebounding:56},Hinge:{three:56,defense:44,rebounding:50}},
      underpass:{Flint:{three:64,defense:52,rebounding:34},Bolt:{three:26,defense:68,rebounding:56},Vice:{three:36,defense:66,rebounding:48}},
    },
    appearance:null,
  };
  const iq=(three,finishing,defense,rebounding,speed,iq)=>({three,finishing,defense,rebounding,speed,iq});
  // ---- schema 4: Speed + IQ. Every number below is a playtest tunable.
  WGN.draft={
    schema:4,
    budget:300,
    cap:75,                                         // hard maximum on any one rating
    picks:3,
    keys:['three','finishing','defense','rebounding','speed','iq'],
    // Rating bands. all: every rating in [lo, hi], drawn around center +/- spread. single: primary peak, one meaningful weakness from
    // weakFor[primary], four fill ratings in fill. pair: a lower peak, a distinct secondary at least gap below it, one weakness, fill
    // ratings strictly between the weakness and the secondary.
    bands:{all:{lo:40,hi:65,center:50,spread:5},single:{peak:[70,75],weak:[25,35],fill:[38,62]},pair:{peak:[62,68],second:[55,61],gap:3,weak:[30,40],fillLo:35}},
    weakFor:{three:['defense','rebounding'],finishing:['three','iq'],defense:['three','finishing'],rebounding:['speed','three'],speed:['rebounding','defense'],iq:['speed','rebounding']},
    // AI role from the primary rating (existing roles only, no new plays): Jump Shooting -> shooter, Defense -> stopper,
    // Rebounding -> stretch, anything else (and All-Around) -> none.
    roleFor:{three:'shooter',defense:'stopper',rebounding:'stretch'},
    // ---- Circuit crew run (one Park draft carried through The Rec and The Underpass). Playtest tunables, not settled balance.
    // growth: after each won matchup, every active player rolls once per rating. Signature ratings (a specialist's one or two
    //   specialties; an All-Around player's allAroundPicks ratings drawn at matchup start) draw from big, the rest from small.
    //   Weights are relative chances of +0, +1, +2 (big) and +0, +1 (small). ceiling caps earned ratings; the 75 cap is the draft's.
    growth:{big:[1,1,1],small:[1,1],allAroundPicks:3,ceiling:99},
    // tiers: each court's generated locals at the same budget. A tier lifts the single/pair peak bands (and that court's cap) by
    //   peak and deepens the weakness bands by weak, so later recruits are sharper specialists with real holes, not better players.
    tiers:{rec:{peak:2,weak:2},underpass:{peak:4,weak:4}},
    labels:{all:'All-Around',three:'Shooter',finishing:'Slasher',defense:'Lockdown',rebounding:'Rebounder',speed:'Speedster',iq:'Brainiac',
      'three+finishing':'Inside-Out Scorer','three+defense':'3&D','three+rebounding':'Popper','three+speed':'Movement Shooter','three+iq':'Relocation Shooter',
      'finishing+defense':'Two-Way Slasher','finishing+rebounding':'Putback Finisher','finishing+speed':'Quick Slasher','finishing+iq':'Backdoor Cutter',
      'defense+rebounding':'Paint Anchor','defense+speed':'Speedy Lockdown','defense+iq':'Help Defender','rebounding+speed':'Mobile Rebounder',
      'rebounding+iq':'Box-Out Specialist','speed+iq':'Quick Rotator'},
    // Locals keep their authored role: a role's primary rating, and for a role-free slot a primary that fits the crew's style.
    localPrimary:{shooter:['three'],stopper:['defense'],stretch:['rebounding'],cut:['finishing','speed'],none:['all','finishing','speed','iq']},
    cutLean:2,                                      // a crew whose hidden plan leans on cuts at least this much is a cutting crew
    // SAVE COMPATIBILITY ONLY. Drafts saved before all picks were generated offered three of these fixed regulars in pick 1.
    // Fresh drafts never offer them; validOwn accepts them only as such an exact, complete first pick (never later or mixed).
    regulars:[
      {...IDS.Dre,profile:'all',ratings:iq(52,50,50,48,50,50)},{...IDS.Kenji,profile:'three',ratings:iq(75,45,32,48,50,50)},
      {...IDS.Marcus,profile:'defense',ratings:iq(30,45,74,52,50,49)},{...IDS.Theo,profile:'rebounding',ratings:iq(42,55,50,74,30,49)},
      {...IDS.Rico,profile:'finishing+speed',ratings:iq(35,66,42,40,60,57)},{...IDS.Sol,profile:'iq',ratings:iq(48,47,52,50,30,73)},
    ],
    names:DRIBBLE.names,
    bosses:{
      rec:{Mason:iq(40,60,50,75,30,45),Pike:iq(30,45,72,58,48,47),Hinge:iq(55,55,45,48,47,50)},
      underpass:{Flint:iq(72,45,55,30,48,50),Bolt:iq(25,52,72,64,42,45),Vice:iq(35,45,72,50,50,48)},
    },
    appearance:null,
  };
  WGN.draft.dribble=DRIBBLE;WGN.draft.legacy=LEGACY;
})();
(function(P){
  const U=P.util,ZONES=['park','rec','underpass'],isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const BOSS_IDENTITY=['name','displayName','jersey','skin','look','hair','role'],BANDS=['hasHeadband','hasRightArmband','hasLeftArmband'];
  function attach(D){
    const keys=D.keys,total=o=>keys.reduce((s,k)=>s+o[k],0);
    D.crews=zone=>zone==='park'?WGN.circuit.opponents:ZONES.includes(zone)?WGN.circuit[zone].opponents:null;
    D.picked=d=>d.picks.map((x,i)=>d.offers[i][x]);
    // Integer spread that sums to exactly budget (largest remainder, ties in key order).
    D.scale=function(spread,budget){
      const S=total(spread),raw=keys.map(k=>budget*spread[k]/S),out={};keys.forEach((k,i)=>{out[k]=Math.floor(raw[i]);});
      const order=keys.map((k,i)=>[k,raw[i]-out[k],i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]);
      for(let left=budget-total(out),i=0;left>0;left--,i=(i+1)%keys.length)out[order[i][0]]++;
      return out;
    };
    const specOf=s=>keys.reduce((b,k)=>s[k]>s[b]?k:b,keys[0]);
    if(keys.length===3){
      const weakOf=(s,top)=>keys.filter(k=>k!==top).reduce((b,k)=>s[k]<s[b]?k:b,keys.find(k=>k!==top));
      D.archetypeOf=(role,T=D)=>Object.keys(T.archetypes).find(a=>T.archetypes[a].role===(role??null));
      D.rate=function(r,A,budget){   // the shipped three-rating fit
        const base=D.scale(A.spread,budget),v={};for(const k of keys)v[k]=base[k]+U.int(r,-A.jitter,A.jitter);
        const s=specOf(A.spread),w=weakOf(A.spread,s),m=keys.find(k=>k!==s&&k!==w);
        v[m]+=budget-total(v);
        if(A.role!==null){
          if(v[m]>=v[s]){const t=v[m]+v[s];v[s]=Math.ceil((t+1)/2);v[m]=t-v[s];}
          if(v[m]<=v[w]){const t=v[m]+v[w];v[m]=Math.ceil((t+1)/2);v[w]=t-v[m];}
        }
        if(keys.some(k=>v[k]<0||v[k]>100))throw new RangeError('Draft spread leaves the 0-100 rating domain');
        return {three:v.three,defense:v.defense,rebounding:v.rebounding};
      };
    }else{
      // Crew style decides a role-free slot: a cutting crew's is a slasher, anyone else's is balanced.
      D.archetypeOf=(role,T=D,crew=null)=>{const lean=crew&&crew.tendency&&crew.tendency.offense&&crew.tendency.offense.cut;
        if((role??null)===null&&Number.isFinite(lean)&&lean>=T.slasherCutLean&&T.archetypes.slasher)return 'slasher';
        return Object.keys(T.archetypes).find(a=>T.archetypes[a].role===(role??null));};
      D.rate=function(r,A,budget){
        const base=D.scale(A.spread,budget),v={};for(const k of keys)v[k]=base[k]+U.int(r,-A.jitter,A.jitter);
        const s=specOf(A.spread),rest=keys.filter(k=>k!==s),strict=rest.every(k=>A.spread[k]<A.spread[s]);   // a unique top = a specialist
        if(strict)for(const k of rest)if(v[k]>=v[s])v[k]=v[s]-1;
        // exact total: one point at a time over the other ratings, in key order; a specialist's specialty stays strictly on top
        for(let diff=budget-total(v),i=0,guard=0;diff!==0&&guard<10000;i=(i+1)%rest.length,guard++){const k=rest[i];
          if(diff>0&&(!strict||v[k]+1<v[s])&&v[k]<100){v[k]++;diff--;}else if(diff<0&&v[k]>0){v[k]--;diff++;}}
        if(total(v)!==budget||(strict&&rest.some(k=>v[k]>=v[s]))||keys.some(k=>v[k]<0||v[k]>100))throw new RangeError('Draft spread cannot fit the budget');
        return Object.fromEntries(keys.map(k=>[k,v[k]]));
      };
    }
    D.generate=function(seed,zone,opt={}){
      const T=opt.tuning||D,crews=D.crews(zone),budget=T.budget,arch=Object.keys(T.archetypes);
      if(!crews)throw new RangeError('Unknown Circuit zone');
      if(!Number.isInteger(seed)||seed<0||seed>0xFFFFFFFF)throw new RangeError('Invalid draft seed');
      if(arch.length<T.picks||arch.length<2)throw new RangeError('Need more archetypes than picks');
      const R=P.rng(seed),L=P.rng((seed^0x85EBCA6B)>>>0);
      // Ratings stream. Three archetypes: each pick leaves out a different one. More: three consecutive per pick around a seeded
      // ring, so every archetype appears and no pick repeats one.
      let offerArch;
      if(arch.length===T.picks+1){const omit=U.shuffle(R,arch).slice(0,T.picks);offerArch=omit.map(o=>U.shuffle(R,arch.filter(a=>a!==o)));}
      else{const ring=U.shuffle(R,arch),per=Math.min(3,arch.length);offerArch=Array.from({length:T.picks},(_,k)=>U.shuffle(R,Array.from({length:per},(_,j)=>ring[(k*per+j)%ring.length])));}
      const offerRatings=offerArch.map((list,k)=>k===0?null:list.map(a=>D.rate(R,T.archetypes[a],budget)));
      const localRatings=crews.map(c=>c.players.map(p=>{const a=D.archetypeOf(p.role,T,c);return {a,r:D.rate(R,T.archetypes[a],budget)};}));
      // Cosmetics stream: names, numbers, looks.
      const regularNames=new Set(T.regulars.map(x=>x.name)),reserved=P.authoredNames(),taken=new Set(T.regulars.map(x=>x.jersey));
      const names=U.shuffle(L,T.names.filter(n=>!reserved.has(n)&&!regularNames.has(n)));
      const numbers=U.shuffle(L,Array.from({length:100},(_,i)=>i).filter(n=>!taken.has(n)));
      const need=offerArch.slice(1).reduce((s,l)=>s+l.length,0)+crews.reduce((s,c)=>s+c.players.length,0);
      if(names.length<need)throw new Error('Not enough draft names');
      const look={appearance:T.appearance||P.appearance},skins=opt.skins||P.skinCount();let k=0;
      // six-rating players also carry their archetype (two archetypes share the role-free AI role); schema 2 keeps its exact shape
      const tag=a=>keys.length>3?{archetype:a}:{};
      const person=(a,ratings)=>{const name=names[k],jersey=numbers[k++],l=P.looks(L,look,skins);
        return {name,displayName:'#'+jersey+' '+name,jersey,skin:l.skin,hair:l.hair,look:l.look,role:T.archetypes[a].role,ratings,
          hasHeadband:l.hasHeadband,hasRightArmband:l.hasRightArmband,hasLeftArmband:l.hasLeftArmband,...tag(a)};};
      const regular=a=>{const g=T.regulars.find(x=>x.archetype===a);
        return {name:g.name,displayName:g.displayName,jersey:g.jersey,skin:g.skin,hair:g.hair,look:g.look,role:T.archetypes[a].role,
          ratings:D.scale(g.spread,budget),hasHeadband:false,hasRightArmband:false,hasLeftArmband:false,...tag(a)};};
      const offers=offerArch.map((list,i)=>i===0?list.map(regular):list.map((a,j)=>person(a,offerRatings[i][j])));
      const opponents=localRatings.map(t=>t.map(x=>person(x.a,x.r)));
      const boss=zone==='park'?null:WGN.circuit[zone].boss.players.map(p=>({...JSON.parse(JSON.stringify(p)),ratings:D.scale(T.bosses[zone][p.name],budget)}));
      return {v:T.schema,seed,zone,budget,offers,picks:[],opponents,boss};
    };
    const ratingsOk=r=>isObj(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=100);
    const playerOk=(p,skins)=>isObj(p)&&typeof p.name==='string'&&!!p.name&&p.name.length<=40&&typeof p.displayName==='string'&&p.displayName.length<=60&&
      Number.isInteger(p.jersey)&&p.jersey>=0&&p.jersey<=99&&Number.isInteger(p.skin)&&p.skin>=0&&p.skin<skins&&Number.isInteger(p.hair)&&!!WGN.hairStyles[p.hair]&&
      ['brown','blond','bald'].includes(p.look)&&WGN.roles.includes(p.role)&&ratingsOk(p.ratings)&&BANDS.every(b=>typeof p[b]==='boolean')&&
      (keys.length===3||(typeof p.archetype==='string'&&p.archetype.length<=30));
    // Structural check of a saved draft of THIS schema, pending or picked. Totals are checked against the draft's own stored budget,
    // so retuning later never invalidates an active save.
    D.validOwn=function(d,zone,opt={}){
      const crews=D.crews(zone),skins=opt.skins||P.skinCount();
      if(!crews||!isObj(d)||d.v!==D.schema||d.zone!==zone||!Number.isInteger(d.seed)||d.seed<0||d.seed>0xFFFFFFFF||!Number.isInteger(d.budget)||d.budget<1)return false;
      if(!Array.isArray(d.offers)||d.offers.length!==D.picks||d.offers.some(o=>!Array.isArray(o)||!o.length))return false;
      if(!Array.isArray(d.picks)||d.picks.length>D.picks||d.picks.some((x,i)=>!Number.isInteger(x)||x<0||x>=d.offers[i].length))return false;
      if(!Array.isArray(d.opponents)||d.opponents.length!==crews.length||d.opponents.some((t,i)=>!Array.isArray(t)||t.length!==crews[i].players.length))return false;
      const all=[...d.offers.flat(),...d.opponents.flat()];
      if(!all.every(p=>playerOk(p,skins)&&total(p.ratings)===d.budget))return false;
      if(new Set(all.map(p=>p.name)).size!==all.length||new Set(all.map(p=>p.jersey)).size!==all.length)return false;
      const reserved=P.authoredNames();if(all.some(p=>reserved.has(p.name)))return false;
      if(zone==='park')return d.boss===null;
      const B=WGN.circuit[zone].boss.players;
      return Array.isArray(d.boss)&&d.boss.length===B.length&&d.boss.every((p,i)=>isObj(p)&&BOSS_IDENTITY.every(k=>p[k]===B[i][k])&&
        ratingsOk(p.ratings)&&total(p.ratings)===d.budget);
    };
  }
  // ---- schema 4 (Speed + IQ): profiles, banded ratings, labels.
  function attachIQ(D){
    const keys=D.keys,total=o=>keys.reduce((s,k)=>s+o[k],0);
    D.crews=zone=>zone==='park'?WGN.circuit.opponents:ZONES.includes(zone)?WGN.circuit[zone].opponents:null;
    D.picked=d=>d.picks.map((x,i)=>d.offers[i][x]);
    // The 37 profiles in a fixed order: All-Around, the six singles, then every ordered pair.
    D.profiles=['all',...keys,...keys.flatMap(a=>keys.filter(b=>b!==a).map(b=>a+'+'+b))];
    D.labelOf=pf=>{if(typeof pf!=='string')return '';if(D.labels[pf])return D.labels[pf];const [a,b]=pf.split('+');return D.labels[keys.indexOf(a)<keys.indexOf(b)?a+'+'+b:b+'+'+a]||'';};
    D.primaryOf=pf=>pf==='all'?null:pf.split('+')[0];
    D.roleOf=pf=>D.roleFor[D.primaryOf(pf)]??null;
    // Fill the listed ratings to exactly `left` within [lo, hi], one point at a time in key order (deterministic, always feasible
    // for the shipped bands).
    const fit=(v,fill,left,lo,hi)=>{for(let diff=left-fill.reduce((s,k)=>s+v[k],0),i=0,guard=0;diff!==0&&guard<10000;i=(i+1)%fill.length,guard++){const k=fill[i];
      if(diff>0&&v[k]<hi){v[k]++;diff--;}else if(diff<0&&v[k]>lo){v[k]--;diff++;}}
      if(fill.reduce((s,k)=>s+v[k],0)!==left)throw new RangeError('Draft profile cannot fit the budget');};
    D.rate=function(r,pf,T=D){
      const B=T.bands,v={},budget=T.budget;
      if(pf==='all'){const A=B.all;for(const k of keys)v[k]=clamp(A.center+U.int(r,-A.spread,A.spread),A.lo,A.hi);fit(v,keys,budget,A.lo,A.hi);}
      else{const [a,b]=pf.split('+');let wl=T.weakFor[a].filter(k=>k!==b);if(!wl.length)wl=T.weakFor[b].filter(k=>k!==a);const weak=wl[Math.floor(r()*wl.length)];
        if(!b){const S=B.single;v[a]=U.int(r,S.peak[0],S.peak[1]);v[weak]=U.int(r,S.weak[0],S.weak[1]);const fill=keys.filter(k=>k!==a&&k!==weak);
          const each=(budget-v[a]-v[weak])/fill.length;for(const k of fill)v[k]=clamp(Math.round(each)+U.int(r,-6,6),S.fill[0],S.fill[1]);fit(v,fill,budget-v[a]-v[weak],S.fill[0],S.fill[1]);}
        else{const Q=B.pair;v[a]=U.int(r,Q.peak[0],Q.peak[1]);v[b]=U.int(r,Q.second[0],Math.min(Q.second[1],v[a]-Q.gap));v[weak]=U.int(r,Q.weak[0],Q.weak[1]);
          const fill=keys.filter(k=>k!==a&&k!==b&&k!==weak),lo=Math.max(Q.fillLo,v[weak]+1),hi=v[b]-1,each=(budget-v[a]-v[b]-v[weak])/fill.length;
          for(const k of fill)v[k]=clamp(Math.round(each)+U.int(r,-5,5),lo,hi);fit(v,fill,budget-v[a]-v[b]-v[weak],lo,hi);}}
      if(total(v)!==budget||keys.some(k=>v[k]<0||v[k]>T.cap))throw new RangeError('Draft profile leaves the budget or cap');
      return Object.fromEntries(keys.map(k=>[k,v[k]]));
    };
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    // A local slot's candidate profiles: its authored role's primary, or for a role-free slot the crew's style.
    D.localProfiles=(player,crew,T=D)=>{const lean=crew&&crew.tendency&&crew.tendency.offense&&crew.tendency.offense.cut;
      const prim=player.role?T.localPrimary[player.role]:Number.isFinite(lean)&&lean>=T.cutLean?T.localPrimary.cut:T.localPrimary.none;
      return D.profiles.filter(pf=>prim.includes(pf==='all'?'all':D.primaryOf(pf)));};
    D.generate=function(seed,zone,opt={}){
      const T=opt.tuning||D,crews=D.crews(zone),budget=T.budget;
      if(!crews)throw new RangeError('Unknown Circuit zone');
      if(!Number.isInteger(seed)||seed<0||seed>0xFFFFFFFF)throw new RangeError('Invalid draft seed');
      const R=P.rng(seed),L=P.rng((seed^0x85EBCA6B)>>>0);
      // Ratings stream. Every pick: three generated players, each card its own seeded profile. Across the nine cards, nine different
      // labels while the pool has them (the shipped 22 always do); a smaller tuned pool repeats labels rather than failing.
      const n=T.picks*3,order=U.shuffle(R,D.profiles),used=new Set(),cards=[];
      for(const pf of order){const lb=D.labelOf(pf);if(used.has(lb))continue;used.add(lb);cards.push(pf);if(cards.length===n)break;}
      for(let i=0;cards.length<n;i++)cards.push(order[i%order.length]);
      const offerProfiles=Array.from({length:T.picks},(_,i)=>cards.slice(i*3,i*3+3)),offerRatings=offerProfiles.map(list=>list.map(pf=>D.rate(R,pf,T)));
      // Locals: a different label per crew slot where the role allows it.
      const localPicks=crews.map(c=>{const seen=new Set();return c.players.map(p=>{const pool=U.shuffle(R,D.localProfiles(p,c,T));const pf=pool.find(x=>!seen.has(D.labelOf(x)))||pool[0];seen.add(D.labelOf(pf));return {pf,r:D.rate(R,pf,T),role:p.role};});});
      // Cosmetics stream: names, numbers, looks.
      const regularNames=new Set(T.regulars.map(x=>x.name)),reserved=P.authoredNames(),taken=new Set(T.regulars.map(x=>x.jersey));
      const names=U.shuffle(L,T.names.filter(n=>!reserved.has(n)&&!regularNames.has(n))),numbers=U.shuffle(L,Array.from({length:100},(_,i)=>i).filter(n=>!taken.has(n)));
      const need=n+crews.reduce((s,c)=>s+c.players.length,0);if(names.length<need)throw new Error('Not enough draft names');
      const look={appearance:T.appearance||P.appearance},skins=opt.skins||P.skinCount();let k=0;
      const person=(pf,role,ratings)=>{const name=names[k],jersey=numbers[k++],l=P.looks(L,look,skins);
        return {name,displayName:'#'+jersey+' '+name,jersey,skin:l.skin,hair:l.hair,look:l.look,role,ratings,
          hasHeadband:l.hasHeadband,hasRightArmband:l.hasRightArmband,hasLeftArmband:l.hasLeftArmband,profile:pf};};
      const offers=offerProfiles.map((list,i)=>list.map((pf,j)=>person(pf,D.roleOf(pf),offerRatings[i][j])));
      // a local keeps his authored role (the crew's style and AI); his profile only shapes his ratings
      const opponents=localPicks.map(t=>t.map(x=>person(x.pf,x.role,x.r)));
      const boss=zone==='park'?null:WGN.circuit[zone].boss.players.map(p=>({...JSON.parse(JSON.stringify(p)),ratings:{...T.bosses[zone][p.name]}}));
      return {v:T.schema,seed,zone,budget,offers,picks:[],opponents,boss};
    };
    const ratingsOk=(r,cap)=>isObj(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Number.isInteger(r[k])&&r[k]>=0&&r[k]<=cap);
    const playerOk=(p,skins,cap)=>isObj(p)&&typeof p.name==='string'&&!!p.name&&p.name.length<=40&&typeof p.displayName==='string'&&p.displayName.length<=60&&
      Number.isInteger(p.jersey)&&p.jersey>=0&&p.jersey<=99&&Number.isInteger(p.skin)&&p.skin>=0&&p.skin<skins&&Number.isInteger(p.hair)&&!!WGN.hairStyles[p.hair]&&
      ['brown','blond','bald'].includes(p.look)&&WGN.roles.includes(p.role)&&ratingsOk(p.ratings,cap)&&BANDS.every(b=>typeof p[b]==='boolean')&&D.profiles.includes(p.profile);
    // ---- Circuit crew run: the later courts' locals and bosses, made once when the run starts (never rerolled). Names and numbers
    // avoid everyone already in the run (opt.exclude). Bosses are the authored players with their authored ratings.
    const tierOf=(zone,T)=>T.tiers&&T.tiers[zone]||{peak:0,weak:0};
    const tiered=(zone,T)=>{const t=tierOf(zone,T),B=T.bands,up=([a,b],d)=>[a+d,b+d];
      return {...T,cap:T.cap+t.peak,bands:{...B,single:{...B.single,peak:up(B.single.peak,t.peak),weak:up(B.single.weak,-t.weak)},
        pair:{...B.pair,peak:up(B.pair.peak,t.peak),weak:up(B.pair.weak,-t.weak)}}};};
    const SALT={rec:0x2545F491,underpass:0x9E3779B1};
    D.court=function(seed,zone,opt={}){
      const T=opt.tuning||D,crews=D.crews(zone);
      if(!crews||!SALT[zone])throw new RangeError('Crew courts are The Rec and The Underpass');
      if(!Number.isInteger(seed)||seed<0||seed>0xFFFFFFFF)throw new RangeError('Invalid court seed');
      const TT=tiered(zone,T),R=P.rng((seed^SALT[zone])>>>0),L=P.rng((seed^SALT[zone]^0x85EBCA6B)>>>0);
      const localPicks=crews.map(c=>{const seen=new Set();return c.players.map(p=>{const pool=U.shuffle(R,D.localProfiles(p,c,TT));const pf=pool.find(x=>!seen.has(D.labelOf(x)))||pool[0];seen.add(D.labelOf(pf));return {pf,r:D.rate(R,pf,TT),role:p.role??null};});});
      const ex=opt.exclude||{},usedNames=new Set(ex.names||[]),usedNumbers=new Set(ex.jerseys||[]);
      const regularNames=new Set(T.regulars.map(x=>x.name)),reserved=P.authoredNames();
      const names=U.shuffle(L,T.names.filter(n=>!reserved.has(n)&&!regularNames.has(n)&&!usedNames.has(n))),numbers=U.shuffle(L,Array.from({length:100},(_,i)=>i).filter(n=>!usedNumbers.has(n)));
      const need=crews.reduce((s,c)=>s+c.players.length,0);if(names.length<need||numbers.length<need)throw new Error('Not enough names for this court');
      const look={appearance:T.appearance||P.appearance},skins=opt.skins||P.skinCount();let k=0;
      const opponents=localPicks.map(t=>t.map(x=>{const name=names[k],jersey=numbers[k++],l=P.looks(L,look,skins);
        return {name,displayName:'#'+jersey+' '+name,jersey,skin:l.skin,hair:l.hair,look:l.look,role:x.role,ratings:x.r,
          hasHeadband:l.hasHeadband,hasRightArmband:l.hasRightArmband,hasLeftArmband:l.hasLeftArmband,profile:x.pf};}));
      const boss=WGN.circuit[zone].boss.players.map(p=>({...JSON.parse(JSON.stringify(p)),ratings:{...T.bosses[zone][p.name]}}));
      return {zone,seed,budget:T.budget,cap:TT.cap,opponents,boss};
    };
    // A saved crew court: checked against the budget and cap it was made with, so retuning tiers never invalidates a run.
    D.validCourt=function(c,zone,opt={}){
      const crews=D.crews(zone),skins=opt.skins||P.skinCount();
      if(!SALT[zone]||!isObj(c)||c.zone!==zone||!Number.isInteger(c.seed)||c.seed<0||c.seed>0xFFFFFFFF||!Number.isInteger(c.budget)||c.budget<1||
        !Number.isInteger(c.cap)||c.cap<1||c.cap>100)return false;
      if(!Array.isArray(c.opponents)||c.opponents.length!==crews.length||c.opponents.some((t,i)=>!Array.isArray(t)||t.length!==crews[i].players.length))return false;
      const all=c.opponents.flat();
      if(!c.opponents.every((t,i)=>t.every((p,j)=>playerOk(p,skins,c.cap)&&total(p.ratings)===c.budget&&p.role===(crews[i].players[j].role??null))))return false;
      if(new Set(all.map(p=>p.name)).size!==all.length||new Set(all.map(p=>p.jersey)).size!==all.length)return false;
      const reserved=P.authoredNames();if(all.some(p=>reserved.has(p.name)||REG.has(p.name)))return false;
      const B=WGN.circuit[zone].boss.players;
      return Array.isArray(c.boss)&&c.boss.length===B.length&&c.boss.every((p,i)=>isObj(p)&&BOSS_IDENTITY.every(k=>p[k]===B[i][k])&&ratingsOk(p.ratings,100));
    };
    // ---- Growth after a won matchup: pure and seeded by (run seed, matchup number, player name), so a retry or reload gives the
    // same draw. A specialist's signature ratings are his profile's one or two; an All-Around player's are drawn per matchup.
    const hash=str=>{let h=0x811C9DC5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h>>>0;};
    const weighted=(r,w)=>{const t=w.reduce((a,b)=>a+Math.max(0,b),0);let x=r()*t;for(let i=0;i<w.length;i++){if((x-=Math.max(0,w[i]))<0)return i;}return w.length-1;};
    D.growthFocus=function(seed,match,player,T=D){
      if(player.profile!=='all')return player.profile.split('+');
      const r=P.rng((seed^hash('focus|'+match+'|'+player.name))>>>0),n=Math.max(0,Math.min(keys.length,T.growth.allAroundPicks|0));
      const set=new Set(U.shuffle(r,keys).slice(0,n));return keys.filter(k=>set.has(k));};
    D.growthRoll=function(seed,match,player,focus,T=D){
      const r=P.rng((seed^hash('grow|'+match+'|'+player.name))>>>0),G=T.growth,out={};
      for(const k of keys)out[k]=weighted(r,focus.includes(k)?G.big:G.small);return out;};
    // Structural check of a saved schema-4 draft. Totals and the cap are checked against the values the draft was made with
    // (budget stored; cap = the schema cap), so retuning bands later never invalidates an active save.
    D.validOwn=function(d,zone,opt={}){
      const crews=D.crews(zone),skins=opt.skins||P.skinCount(),cap=D.cap;
      if(!crews||!isObj(d)||d.v!==D.schema||d.zone!==zone||!Number.isInteger(d.seed)||d.seed<0||d.seed>0xFFFFFFFF||!Number.isInteger(d.budget)||d.budget<1)return false;
      if(!Array.isArray(d.offers)||d.offers.length!==D.picks||d.offers.some(o=>!Array.isArray(o)||!o.length))return false;
      if(!Array.isArray(d.picks)||d.picks.length>D.picks||d.picks.some((x,i)=>!Number.isInteger(x)||x<0||x>=d.offers[i].length))return false;
      if(!Array.isArray(d.opponents)||d.opponents.length!==crews.length||d.opponents.some((t,i)=>!Array.isArray(t)||t.length!==crews[i].players.length))return false;
      const all=[...d.offers.flat(),...d.opponents.flat()];
      if(!all.every(p=>playerOk(p,skins,cap)&&total(p.ratings)===d.budget))return false;
      if(new Set(all.map(p=>p.name)).size!==all.length||new Set(all.map(p=>p.jersey)).size!==all.length)return false;
      const reserved=P.authoredNames();if(all.some(p=>reserved.has(p.name)))return false;
      // Pick 1 is either all generated (fresh drafts) or, in a draft saved before that, three exact curated regulars. A regular
      // name anywhere else, a mixed pick 1 or an altered regular is not a save this game made.
      const first=d.offers[0],isReg=first.map(p=>REG.has(p.name));
      if(isReg.some(Boolean)&&!(isReg.every(Boolean)&&first.every(p=>regularCard(p,REG.get(p.name)))))return false;
      if([...d.offers.slice(1).flat(),...d.opponents.flat()].some(p=>REG.has(p.name)))return false;
      if(zone==='park')return d.boss===null;
      const B=WGN.circuit[zone].boss.players;
      return Array.isArray(d.boss)&&d.boss.length===B.length&&d.boss.every((p,i)=>isObj(p)&&BOSS_IDENTITY.every(k=>p[k]===B[i][k])&&
        ratingsOk(p.ratings,cap)&&total(p.ratings)===d.budget);
    };
    // Save compatibility: the exact card an earlier build showed for a curated regular in pick 1.
    const REG=new Map(D.regulars.map(r=>[r.name,r]));
    const regularCard=(p,g)=>['name','displayName','jersey','skin','hair','look'].every(k=>p[k]===g[k])&&p.role===D.roleOf(g.profile)&&p.profile===g.profile&&
      keys.every(k=>p.ratings[k]===g.ratings[k])&&BANDS.every(b=>p[b]===false);
  }
  const D=WGN.draft,DR=D.dribble,L=D.legacy;attach(DR);attach(L);attachIQ(D);
  for(const S of [DR,L]){S.valid=S.validOwn;S.complete=(d,zone)=>S.valid(d,zone)&&d.picks.length===S.picks;}
  // Any saved draft: its own schema decides how it is read (schema 2 three-rating, schema 3 Dribbling, schema 4 Speed + IQ).
  D.schemaOf=d=>isObj(d)&&d.v===L.schema?L:isObj(d)&&d.v===DR.schema?DR:D;
  D.valid=(d,zone,opt)=>D.schemaOf(d).validOwn(d,zone,opt);
  D.complete=(d,zone)=>D.valid(d,zone)&&d.picks.length===D.schemaOf(d).picks;
})(WGN.procedural);
