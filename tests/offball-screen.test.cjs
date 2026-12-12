// Off-ball screen pool entry (aim-pass preview, Blue, Space plan). Seeded games, real Aim taps, real update() frames; the human holds the ball.
// Flag off = defense.screenPlay false on the same build, same seed.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const act=(G,type)=>{for(const fn of G.el['#passAim'].L[type]??[])fn({pointerId:7,clientX:20,clientY:20,button:0,detail:1,cancelable:true,preventDefault(){}});};
const step=(G,n=1)=>{for(let k=0;k<n;k++)G.run('update(1/60)');};
// check lineup -> mandatory first pass (neutral Aim tap: nearest) -> caught; returns the game at the first live frame after the catch
function live({seed=13,red='mixed',on=true,search='?passButtons=aim',plan='space'}={}){const G=load(DIST,{preset:'player-roles',search,overrides:{defense:{screenPlay:on}}});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    setDecSeed(${seed});setGamePlan({offense:'${plan}',defense:'balanced'});applyLineups('${red}');reset('game');lineup(0);0`);
  while(G.run('g.ready>0'))step(G);if(search==='?passButtons=aim'){G.run('syncPassButtons()');for(const t of ['pointerdown','pointerup','click'])act(G,t);}else G.run('pass(1)');
  for(let k=0;k<120&&G.run('!!g.flight');k++)step(G);assert.equal(G.run('g.possession===0&&!g.flight&&!g.passFirst'),true,'first pass caught');return G;}
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const pos=G=>G.run('JSON.stringify(g.p.map(p=>[+p.x.toFixed(3),+p.y.toFixed(3)]))');

test('normal setup (Balanced Red): the screener plants before the cut; the trailing defender routes around at off-ball speed; real separation',()=>{
  const G=live(),off=live({on:false});const seen=[];let minT=1e9,S,C,d,plantAt=null,cutAt=null,fast=0,minS=1e9,prev=null,cPos=null;
  for(let k=0;k<170;k++){step(G);const c=JSON.parse(G.run('JSON.stringify(g.scr||null)'));
    if(c){S=c.S;C=c.C;d=c.d;if(seen[seen.length-1]!==c.phase)seen.push(c.phase);if(c.phase==='plant'&&plantAt===null){plantAt=k;cPos=G.run(`[g.p[${C}].x,g.p[${C}].y]+''`);}
      if(c.phase==='cut'&&cutAt===null){cutAt=k;assert.ok(G.run(`dist(g.p[${S}],{x:${c.x},y:${c.y}})`)<1,'planted on the spot when the cut starts');}}
    if(d!==undefined){const p=JSON.parse(G.run(`JSON.stringify([g.p[${d}].x,g.p[${d}].y])`));if(prev&&c)fast=Math.max(fast,Math.hypot(p[0]-prev[0],p[1]-prev[1])*60);prev=p;if(plantAt!==null&&c)minS=Math.min(minS,G.run(`dist(g.p[${d}],g.p[${S}])`));if(!c&&G.run('!!g.scrTail'))minT=Math.min(minT,G.run(`dist(g.p[${d}],g.p[${S}])`));}}
  assert.deepEqual(seen,['set','plant','cut'],'set -> plant -> cut');assert.ok((cutAt-plantAt)/60>=G.run('CFG.scrPlantTime')-.02,'visible plant before the cut');
  assert.equal(G.run('g.scrLast.why'),'done');assert.ok(G.run('g.scrLast.routed')>0,'the trailing defender was routed');
  assert.ok(fast<=G.run('CFG.denySpeed')+1e-3,`bounded: ${fast} px/s`);assert.ok(minS>=G.run('CFG.scrBody')-.5,`around, not through: closest ${minS.toFixed(1)}`);assert.ok(minT<1e9&&minT>=G.run('CFG.bodyRadius'),`no overlap while both reset (tail): closest ${minT.toFixed(1)}`);
  assert.equal(G.run('g.redPlan.defense'),'balanced');assert.equal(G.run('g.control'),G.run('g.carry'),'the human still has the ball');
  // matched separation at 1.9 s after the catch
  const G2=live(),O2=live({on:false});step(G2,114);step(O2,114);const on=G2.run(`dist(g.p[${C}],g.p[${C+3}])`),of=O2.run(`dist(g.p[${C}],g.p[${C+3}])`);
  assert.ok(on>=of+15,`separation ${of.toFixed(1)} -> ${on.toFixed(1)}`);});

test('a defense that beats it: No Threes Red recovers into the lane (a pass at the peak of the cut is picked off)',()=>{
  const G=live({seed:2});assert.equal(G.run('g.redPlan.defense'),'no-threes');step(G,114);const C=G.run('(g.scr||g.scrLast).C');
  G.run(`pass(${C})`);for(let k=0;k<120&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)step(G);assert.equal(G.run('g.possession'),1,'stolen: the screen is not a free pass');
});

test('cancel/reset: a pass ends it and no second attempt that possession; a turnover clears it; a new possession may decide again',()=>{
  const G=live();step(G,20);assert.equal(G.run('g.scr.phase'),'set');const S=G.run('g.scr.S'),turn=G.run('g.turn');G.run(`pass(${S})`);step(G);
  assert.equal(G.run('g.scr'),null);assert.equal(G.run('g.scrLast.why'),'pass');for(let k=0;k<120&&G.run('!!g.flight');k++)step(G);step(G,200);
  assert.equal(G.run('g.turn'),turn);assert.equal(G.run('g.scr'),null,'no second attempt after the catch');
  const T=live();step(T,20);T.run("liveFlip(1,3,'test')");assert.equal(T.run('g.scr??null'),null,'turnover clears');assert.notEqual(T.run('g.turn'),T.run('g.poolTurn'),'a new possession turn: the pool may decide again');});

test('a viable possession that draws something else: the pool picks "none" and nobody moves differently than with the flag off',()=>{
  const G=live({seed:1}),O=live({seed:1,on:false});for(let k=0;k<200;k++){step(G);step(O);}
  assert.equal(G.run('g.poolPick.id'),'none');assert.equal(G.run('g.scr??null'),null);assert.equal(pos(G),pos(O),'identical to flag off');});

test('flag off and other modes: no pool, no screen, no draw',()=>{
  const G=live({on:false});step(G,200);assert.equal(G.run('g.poolPick??null'),null);assert.equal(G.run('g.scr??null'),null);
  for(const search of ['','?passButtons=1']){const D=live({search});assert.equal(D.run('previewScreen()'),false);step(D,200);assert.equal(D.run('g.poolPick??null'),null,search||'default');}});

test('a new game in the same page can draw a play on its first possession',()=>{
  const G=live();
  step(G,175);
  assert.equal(G.run('g.poolTurn'),0);
  assert.equal(G.run('decCount.pool'),1);
  G.run("reset('game')");
  while(G.run('g.ready>0'))step(G);
  G.run('syncPassButtons()');
  for(const t of ['pointerdown','pointerup','click'])act(G,t);
  for(let k=0;k<120&&G.run('!!g.flight');k++)step(G);
  assert.equal(G.run('g.possession===0&&!g.flight&&!g.passFirst'),true);
  step(G,175);
  assert.equal(G.run('decCount.pool'),1,'new game must get its own opening draw');
  assert.equal(G.run('g.poolPick.turn'),0);
});

// ---- Tagged screen (spec 2026-12-12): one entry, tags Space + Cut to the Rim, both teams. -------------------------------------------
// Red ball: Red's hidden plan forced (dev override), Red's own AI runs the possession; Blue's AI defends (the human defender idle).
function redLive({seed=13,red='mixed',on=true,offense='cut',search='?passButtons=aim'}={}){const G=load(DIST,{preset:'player-roles',search,overrides:{defense:{screenPlay:on}}});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    setDecSeed(${seed});setRedPlanOverride({offense:'${offense}',defense:'balanced'});applyLineups('${red}');reset('game');lineup(1);0`);
  for(let k=0;k<600&&G.run('g.passFirst||g.ready>0||!!g.flight');k++)step(G);assert.equal(G.run('g.possession'),1,'Red ball, first pass made');return G;}
const untilScr=(G,H,n=240)=>{for(let k=0;k<n&&!G.run(`!!(${H}&&${H}.scr)`)&&G.run(`g.possession===${H==='g'?0:1}`);k++)step(G);return G.run(`!!(${H}&&${H}.scr)`);};

test('one registry entry tagged for Space and Cut to the Rim; matching a tag makes it eligible, an unrelated tag or plans off does not',()=>{
  const G=live();assert.deepEqual(G.run('JSON.stringify(Object.keys(OFFBALL_POOL))'),'["screen"]');assert.deepEqual(J(G,'OFFBALL_POOL.screen.tags'),['space','cut']);
  assert.equal(G.run("Object.isFrozen(OFFBALL_POOL.screen.tags)"),true);
  for(const [tag,ok] of [['space',true],['cut',true],['post',false]])assert.equal(G.run(`poolMatches(OFFBALL_POOL.screen,'${tag}')`),ok,tag);
  const C=live({plan:'cut'});assert.equal(C.run('OFFBALL_POOL.screen.eligible(0,g)||!!g.scr||g.poolTurn===g.turn'),true,'eligible under Cut to the Rim');
  const N=load(DIST,{preset:'player-roles',search:'?passButtons=aim',overrides:{defense:{gamePlans:false}}});N.run("reset('game');lineup(0);g.ready=0;g.passFirst=false");assert.equal(N.run('OFFBALL_POOL.screen.eligible(0,g)'),false,'plans off');});

test('the same screen reads differently: Space pops to the wing, Cut to the Rim curls toward the basket (both legal)',()=>{
  const route=plan=>{const G=live({plan});assert.ok(untilScr(G,'g'),plan+': a screen starts');const c=J(G,'g.scr');
    const legal=G.run(`(()=>{const c=g.scr,cu=g.p[c.C],P={x:c.px,y:c.py};return P.x>=BND.minX&&P.x<=BND.maxX&&P.y<=BND.maxY&&segDist({x:c.x,y:c.y},cu,P,0)>=CFG.scrBody&&!g.p.some((o,j)=>j!==c.C&&!o.off&&dist(o,P)<CFG.bodyRadius);})()`);
    return {...c,legal,rim:G.run(`dist({x:${c.px},y:${c.py}},h)`)};};
  const sp=route('space'),cu=route('cut');assert.equal(sp.tag,'space');assert.equal(cu.tag,'cut');assert.equal(sp.kind,'pop');assert.equal(cu.kind,'curl');
  assert.ok(sp.legal&&cu.legal,'both routes legal');assert.ok(cu.rim<sp.rim-40,`curl ends nearer the rim (${cu.rim.toFixed(0)} vs ${sp.rim.toFixed(0)})`);});

test('defense takes the read away: another credible angle, or a clean reset when every angle is covered',()=>{
  // at the end of the plant, the cutter's defender is put on his deny spot for the planned angle (the read is taken away)
  const takeAway=(G)=>G.run(`(()=>{const c=g.scr,P={x:c.px,y:c.py},L=dist(P,h)||1;g.p[c.d].x=P.x+(h.x-P.x)*CFG.denyGap/L;g.p[c.d].y=P.y+(h.y-P.y)*CFG.denyGap/L;})()`);
  const G=live({plan:'cut'});assert.ok(untilScr(G,'g'));for(let k=0;k<200&&G.run("g.scr&&g.scr.phase!=='plant'");k++)step(G);const first=J(G,'[g.scr.px,g.scr.py,g.scr.kind]');
  for(let k=0;k<60&&G.run("g.scr&&g.scr.phase==='plant'");k++){takeAway(G);step(G);}
  const now=J(G,'g.scr?[g.scr.px,g.scr.py,g.scr.kind,!!g.scr.alt]:null');
  if(now){assert.equal(now[3],true,'switched to an alternative');assert.ok(Math.hypot(now[0]-first[0],now[1]-first[1])>20,'a different angle');}else assert.equal(G.run('g.scrLast.why'),'covered');
  // every angle covered: all three Red defenders glued to their men's deny spots for every angle -> no alternative, clean reset
  const R=live({plan:'cut'});assert.ok(untilScr(R,'g'));for(let k=0;k<200&&R.run("g.scr&&g.scr.phase!=='plant'");k++)step(R);
  for(let k=0;k<60&&R.run('!!g.scr');k++){R.run(`for(let i=0;i<3;i++){if(i===g.carry)continue;g.p[i+3].x=g.p[i].x;g.p[i+3].y=g.p[i].y+1e-3;}`);step(R);}
  assert.equal(R.run('g.scr'),null);assert.equal(R.run('g.scrLast.why'),'covered','clean reset');assert.equal(R.run('g.control'),R.run('g.carry'));});

test('Red runs the same entry with its hidden plan; its current decisions offer the open read and skip a denied one',()=>{
  const G=redLive({seed:9,offense:'cut'});assert.ok(untilScr(G,'g.rp',360),'Red screen starts');const c=J(G,'g.rp.scr');assert.equal(c.tag,'cut');
  for(let k=0;k<200&&G.run("g.rp&&g.rp.scr&&g.rp.scr.phase!=='cut'");k++)step(G);
  // the read Red's own selector builds (decBallCands: same legality as every Red read)
  const opts=()=>J(G,`decBallCands(1,g.carry,{canPass:redCanPass()}).filter(x=>x.k==='pass').map(x=>x.i)`);
  for(let k=0;k<40&&G.run('!!(g.rp&&g.rp.scr)')&&!opts().includes(c.C);k++)step(G);assert.ok(opts().includes(c.C),'open cutter: a pass option, not a forced pass');
  G.run(`(()=>{const a=g.p[g.carry],b=g.p[${c.C}];const d=${c.C}-3;g.p[d].x=(a.x+b.x)/2;g.p[d].y=(a.y+b.y)/2;})()`);
  assert.equal(opts().includes(c.C),false,'his Blue defender in the lane: no pass option (denied read skipped)');});

test('Blue screen never passes, moves or switches for the human',()=>{
  const G=live({plan:'cut'});assert.ok(untilScr(G,'g'));const ctl=G.run('g.control'),a=J(G,'[g.p[g.carry].x,g.p[g.carry].y]');
  for(let k=0;k<180&&G.run('g.possession===0');k++){step(G);assert.equal(G.run('g.flight'),null,'no auto-pass');assert.equal(G.run('g.control'),ctl);}
  assert.deepEqual(J(G,'[g.p[g.carry].x,g.p[g.carry].y]'),a,'the human handler never moved');});

test('one draw per team and possession: no re-roll after a catch, and a fresh match draws again for both teams',()=>{
  const R=redLive({offense:'cut'});assert.ok(untilScr(R,'g.rp',360));const turn=R.run('g.turn'),n=R.run('decCount.pool');
  for(let k=0;k<600&&R.run(`g.possession===1&&g.turn===${turn}`);k++)step(R);assert.equal(R.run('decCount.pool'),n,'no Red re-roll within the possession');
  R.run("setRedPlanOverride({offense:'cut',defense:'balanced'});reset('game');lineup(1)");assert.equal(R.run('decCount.pool'),0,'fresh match');for(let k=0;k<600&&R.run('g.passFirst||g.ready>0||!!g.flight');k++)step(R);
  assert.ok(untilScr(R,'g.rp',360)||R.run('!!(g.rp&&g.rp.poolPick)'),'Red draws again in the new match');assert.equal(R.run('decCount.pool'),1);});

test('flag off: Red never screens and Red possessions match exactly',()=>{
  const A=redLive({on:false}),B=redLive({on:false});for(let k=0;k<300;k++){step(A);step(B);assert.equal(A.run('!!(g.rp&&g.rp.scr)'),false);}assert.equal(pos(A),pos(B));
  assert.equal(A.run('decCount.pool'),0,'no pool draw');});
