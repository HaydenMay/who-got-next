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

// ---- Acceptance follow-up (2026-12-12): curls that really get down the lane, the defended fallback, Red's own read of the cutter. ----
// Blue: the human aims the mandatory first pass with the real fixed stick (direction ad, eighths of a turn), then stands or drives.
function blue({plan,ad=null,drive=null,seed=2,on=true}){const G=load(DIST,{preset:'player-roles',search:'?passButtons=aim',overrides:{defense:{screenPlay:on}}});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    stickEl.getBoundingClientRect=()=>({left:70,top:520,width:0,height:0});setStickMode('fixed');setDecSeed(${seed});setGamePlan({offense:'${plan}',defense:'balanced'});applyLineups('mixed');reset('game');lineup(0);0`);
  while(G.run('g.ready>0'))step(G);if(ad!==null){const a=ad*Math.PI/8;G.ev('pointerdown',70,520,1);G.ev('pointermove',70+Math.cos(a)*50,520+Math.sin(a)*50,1);}G.run('syncPassButtons()');
  const cue=G.el['#passAim'].textContent;for(const t of ['pointerdown','pointerup','click'])act(G,t);if(ad!==null)G.ev('pointerup',70,520,1);
  for(let k=0;k<120&&G.run('!!g.flight');k++)step(G);assert.equal(G.run('g.possession===0&&!g.passFirst'),true,'first pass caught');G.cue=cue;
  if(drive){const a=drive[0]*Math.PI/8;G.ev('pointerdown',70,520,1);G.drive={a,F:drive[1]};}return G;}
// run the possession; returns the route summary and the cutter's path during the cut
function play(G,frames=330,{passAt=null}={}){const ev=[];let cut=-1,C=null,res=null,path=[];
  for(let k=0;k<frames&&G.run('g.possession===0&&!g.flight');k++){if(G.drive){if(k<G.drive.F)G.ev('pointermove',70+Math.cos(G.drive.a)*55,520+Math.sin(G.drive.a)*55,1);else if(k===G.drive.F)G.ev('pointerup',70,520,1);}
    step(G);const c=J(G,'g.scr?{ph:g.scr.phase,kind:g.scr.kind,w:!!g.scr.wDone,alt:!!g.scr.alt,C:g.scr.C}:null');if(c){const s=c.ph+'/'+c.kind+(c.w?'<':'')+(c.alt?'*':'');if(ev[ev.length-1]!==s)ev.push(s);
      if(c.ph==='cut'){if(cut<0){cut=k;C=c.C;}path.push(J(G,`[g.p[${C}].x,g.p[${C}].y]`));}}
    if(passAt!==null&&cut>=0&&k===cut+passAt){G.run(`pick(${C})`);step(G,15);G.run(`pick(${C})`);for(let q=0;q<120&&G.run('!!(g.flight&&g.flight.kind==="pass")');q++)step(G);
      res=G.run(`g.possession===0&&g.carry===${C}`)?'caught':G.run('g.possession===1')?'stolen':'other';break;}}
  return {ev,path,res,last:J(G,'g.scrLast?{why:g.scrLast.why,kind:g.scrLast.kind,alt:!!g.scrLast.alt,w:g.scrLast.w}:null')};}
const nearRim=(G,path)=>Math.min(...path.map(([x,y])=>G.run(`dist({x:${x},y:${y}},h)`)));

test('matched possession (ball on the left wing, handler still): Space pops; Cut curls down the lane and the curl is catchable',()=>{
  const sp=blue({plan:'space',ad:8}),cu=blue({plan:'cut',ad:8});assert.equal(sp.cue,'Pass #3');assert.equal(cu.cue,'Pass #3');
  const a=play(sp),b=play(cu);assert.ok(a.ev.includes('cut/pop')&&!a.ev.some(e=>/curl/.test(e)),'Space pops: '+a.ev.join(' '));
  assert.ok(b.ev.includes('cut/curl<')&&b.last.kind==='curl'&&!b.last.alt&&b.last.why==='done','Cut curls through: '+b.ev.join(' '));
  assert.ok(nearRim(cu,b.path)<=cu.run('CFG.scrCurlR')+8,'the cutter visibly gets down the lane');assert.ok(nearRim(sp,a.path)>cu.run('arc')-10,'the pop stays out');
  for(const o of [0,30,60]){const G=blue({plan:'cut',ad:8});assert.equal(play(G,330,{passAt:o}).res,'caught',`the human's pass during the curl (+${o} frames) is caught`);}
  const S=blue({plan:'space',ad:8});assert.equal(play(S,330,{passAt:0}).res,'stolen','(the matched pop is not yet open at that moment)');});

test('defended fallback: ball on the right wing, handler still: the curl never gets down the lane; it re-reads to a pop or resets',()=>{
  const G=blue({plan:'cut'});const r=play(G);assert.ok(r.ev.includes('plant/curl'),'a curl was planned: '+r.ev.join(' '));
  assert.ok(!r.ev.some(e=>/curl</.test(e)),'never reached the lane');assert.ok(r.last.why==='covered'||r.last.alt&&r.last.kind==='pop','defended: '+JSON.stringify(r.last));});

test('second genuine shape: ball on the right wing, the handler drives left for 0.67 s and lets go: the curl completes',()=>{
  const G=blue({plan:'cut',drive:[8,40]});const r=play(G);assert.ok(r.ev.includes('cut/curl<'),r.ev.join(' '));assert.equal(r.last.kind,'curl');assert.equal(r.last.why,'done');
  assert.ok(nearRim(G,r.path)<=G.run('CFG.scrCurlR')+8);});

test('Seed 13 repro: no curl is planned to a catch at the rim (a set on-ball defender takes every rim entry); catches are on the ring',()=>{
  const G=live({plan:'cut'});const curls=J(G,'scrSpots(g.p[1]).filter(p=>p.kind==="curl").map(p=>dist(p,h))');assert.ok(curls.length>0);
  for(const d of curls)assert.ok(d>=G.run('arc'),'catch on the ring: '+d.toFixed(0));assert.notEqual(J(G,'screenPlan(0,g)').kind,'curl','seed 13 from the right wing: the pop');});

// Red: the hidden plan forced, Red's own AI decides; nothing is placed or passed for it.
test('Red AI reads the open cutter on its own: an unforced pass, chosen among options by an existing read, reaches him',()=>{
  const G=redLive({seed:3,red:'average',offense:'cut'});let C=null,thrown=null;
  G.run('globalThis.__ar=null;const _log=decLog;decLog=(dst,stream,ev,c,res,idx,extra)=>{if(stream==="ball")__ar={ev,pick:res.pick&&res.pick.key,opts:res.opts.map(o=>o.key)};return _log(dst,stream,ev,c,res,idx,extra);}');
  for(let k=0;k<600&&G.run('g.possession===1');k++){const before=G.run('g.flight&&g.flight.kind==="pass"?g.flight.to:-1');step(G);if(G.run('!!(g.rp&&g.rp.scr)'))C=G.run('g.rp.scr.C');
    const now=G.run('g.flight&&g.flight.kind==="pass"?g.flight.to:-1');if(now>=0&&before<0&&now===C){thrown={read:J(G,'__ar'),inCut:G.run("!!(g.rp&&g.rp.scrLast&&g.rp.scrLast.phase==='cut')")};break;}}
  assert.ok(thrown,'Red threw to the screen cutter');assert.equal(thrown.inCut,true,'during the cut');assert.equal(thrown.read.pick,'pass'+C,"Red's own "+thrown.read.ev+' read');
  assert.ok(thrown.read.opts.length>=2,'chosen among options: '+thrown.read.opts.join(' '));
  for(let k=0;k<120&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)step(G);assert.equal(G.run(`g.possession===1&&g.carry===${C}`),true,'caught');});

test('Red: a clearly better immediate choice outranks the cutter in its own selector (and a denied lane drops him)',()=>{
  const G=redLive({seed:3,red:'average',offense:'cut'});let C=null;const offered=()=>C!==null&&G.run(`!!(g.rp&&g.rp.scr&&g.rp.scr.phase==='cut')&&decBallCands(1,g.carry,{canPass:redCanPass()}).some(x=>x.key==='pass'+${C})`);
  for(let k=0;k<600&&G.run('g.possession===1')&&!offered();k++){step(G);if(G.run('!!(g.rp&&g.rp.scr)'))C=G.run('g.rp.scr.C');}assert.ok(offered(),"during the cut, Red's selector offers the cutter");
  const top=()=>J(G,`(()=>{const c=decBallCands(1,g.carry,{canPass:redCanPass(),shotAlways:true});return c.reduce((b,x)=>x.v>b.v?x:b).key;})()`);
  G.run('g.p[g.carry-3].x=h.x;g.p[g.carry-3].y=h.y-200');   // his own man far off: a clean look
  assert.notEqual(top(),'pass'+C,'the better immediate choice is ranked first: '+top());});
