// Off-ball screen pool entry (aim-pass preview, Blue, Space plan). Seeded games, real Aim taps, real update() frames; the human holds the ball.
// Flag off = defense.screenPlay false on the same build, same seed.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const act=(G,type)=>{for(const fn of G.el['#passAim'].L[type]??[])fn({pointerId:7,clientX:20,clientY:20,button:0,detail:1,cancelable:true,preventDefault(){}});};
const step=(G,n=1)=>{for(let k=0;k<n;k++)G.run('update(1/60)');};
// check lineup -> mandatory first pass (neutral Aim tap: nearest) -> caught; returns the game at the first live frame after the catch
function live({seed=13,red='mixed',on=true,search='?passButtons=aim'}={}){const G=load(DIST,{preset:'player-roles',search,overrides:{defense:{screenPlay:on}}});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    setDecSeed(${seed});setGamePlan({offense:'space',defense:'balanced'});applyLineups('${red}');reset('game');lineup(0);0`);
  while(G.run('g.ready>0'))step(G);if(search==='?passButtons=aim'){G.run('syncPassButtons()');for(const t of ['pointerdown','pointerup','click'])act(G,t);}else G.run('pass(1)');
  for(let k=0;k<120&&G.run('!!g.flight');k++)step(G);assert.equal(G.run('g.possession===0&&!g.flight&&!g.passFirst'),true,'first pass caught');return G;}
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
