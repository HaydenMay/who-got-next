// Pregame game plan (src/game/plan.js; defense.gamePlans on in player-roles). Paired cases: the same court with only the plan changed.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load:loadAny}=require('./harness.cjs');
// Pinned: Red's hidden plan (redPlans, random No Threes / plan reads) is not under test here; Red keeps the baseline rules.
const load=(f,o={})=>loadAny(f,{...o,overrides:{...(o.overrides||{}),defense:{redPlans:false,...((o.overrides||{}).defense||{})}}});
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const deny=p=>{const d=Math.hypot(205-p[0],65-p[1]);return [p[0]+(205-p[0])*32/d,p[1]+(65-p[1])*32/d];};
function place(G,P,mirror){for(const [i,[x,y]] of Object.entries(P))G.run(`g.p[${i}].x=${mirror?410-x:x};g.p[${i}].y=${y}`);}
function start(plan,preset='player-roles'){const G=load(DIST,{preset});G.run(`setGamePlan(${JSON.stringify(plan)});applyLineups('average');reset('game');globalThis.NP=0;const _p=pass;pass=i=>{NP++;_p(i)};0`);return G;}
const live=(G,o)=>G.run(`g.ready=0;g.wait=0;g.passFirst=false;g.possession=${o.poss??0};g.carry=${o.carry??1};g.control=${o.control??1};g.clock=12;g.mustClear=false;g.cv={x:0,y:0};g.obsV={x:0,y:0}`);
// Beaten drive: Blue 1 drives from the left wing past Red 4; Red help commits from the top (Red 3).
function drive(offense,mirror,wait){const G=start({offense});live(G,{});place(G,{0:[205,285],1:[80,185],2:[348,175],3:deny([205,285]),4:[70,215],5:deny([348,175])},mirror);G.run('ptr={id:1,dead:false,dt:g.deadTurn,ctrl:g.control}');
  let t=null;for(let k=0;k<150;k++){if(G.run('dist(g.p[g.carry],h)')>58)G.run('{const a=g.p[g.carry],d=dist(a,h);g.stick={dx:(h.x-a.x)/d*60,dy:(h.y-a.y)/d*60};}');else G.run('g.stick=null');G.run('update(1/60)');
    if(t===null&&G.run('!!(g.rh&&g.rh.helper>=0)'))t=k;if(t!==null&&k-t>=wait*60)break;}G.run('g.stick=null;ptr=null');return G;}
function kick(G,to){G.run(`pick(${to})`);for(let k=0;k<15;k++)G.run('update(1/60)');G.run(`pick(${to})`);for(let k=0;k<90&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');
  return G.run(`g.possession===0&&g.carry===${to}`)?'caught':G.run('g.possession===1')?'stolen':'other';}
// Blue 1 holds the ball on the left wing; Blue 0 at the top with his defender at r0.
function wing(offense,r0,perFrame=''){const G=start({offense});live(G,{});place(G,{0:[205,285],1:[80,185],2:[348,175],3:r0,4:[95,160],5:[335,145]});G.run(`globalThis.PF=()=>{${perFrame}};0`);return G;}
const tick=(G,n)=>{for(let k=0;k<n;k++)G.run('PF();update(1/60)');};

test('contract: defaults, sanitizing, copies; latched only at match start; unchanged by check balls, midgame picks and possession changes',()=>{
  const G=load(DIST,{preset:'player-roles'});assert.deepEqual(J(G,'getGamePlan()'),{offense:'space',defense:'balanced'});
  assert.deepEqual(J(G,"setGamePlan({offense:'zone',defense:'no-threes',extra:1})"),{offense:'space',defense:'no-threes'});assert.deepEqual(J(G,"sanitizeGamePlan(null)"),{offense:'space',defense:'balanced'});
  G.run("(()=>{const c=getGamePlan();c.offense='cut';})()");assert.equal(G.run('getGamePlan().offense'),'space','getGamePlan returns a copy');
  G.run("setGamePlan({offense:'cut'});reset('game')");assert.deepEqual(J(G,'g.plan'),{offense:'cut',defense:'no-threes'});
  G.run("setGamePlan({offense:'space',defense:'balanced'});g.plan.offense='space'");assert.equal(G.run('g.plan.offense'),'cut','frozen and not re-read midgame');
  G.run("next('x',1);g.wait=0;lineup(1);liveFlip(0,0,'t');lineup(0)");assert.equal(G.run('g.plan.offense'),'cut','check balls / flips keep the latched plan');
  G.run("reset('game')");assert.deepEqual(J(G,'g.plan'),{offense:'space',defense:'balanced'},'the next match uses the current picks');});

test('circuit: every matchup\'s Play latches the picks current at that moment',()=>{const G=load(DIST,{preset:'player-roles'});
  G.run("setGamePlan({offense:'cut'});CIRCUIT.start();matchupPlay.onclick()");assert.equal(G.run('g.plan.offense'),'cut');
  G.run("g.possession=0;g.score=[6,4];next('fixture',1);winMenu(1);winMenu(1e9);CIRCUIT.keep();setGamePlan({offense:'space',defense:'no-threes'});matchupPlay.onclick()");
  assert.deepEqual(J(G,'[CIRCUIT.run.game,g.plan]'),[1,{offense:'space',defense:'no-threes'}]);});

test('baseline presets: no plan latched, no plan effects',()=>{for(const preset of ['possession-rules','v0.17']){const G=start({offense:'cut',defense:'no-threes'},preset);assert.equal(G.run('g.plan||null'),null,preset);}});

test('Space: drawing help lifts one teammate into a usable kick-out lane (both mirrors); Cut on the same drive does not',()=>{
  for(const mirror of [false,true]){const S=drive('space',mirror,.15),C=drive('cut',mirror,.15);
    assert.ok(S.run('!!g.ps'),'one relocation');assert.equal(S.run('g.ps.i'),0);assert.equal(C.run('g.ps||null'),null);
    assert.ok(S.run('dist(g.p[0],h)')>=S.run('arc'),'he stays outside the arc (no crowding)');
    assert.equal(S.run('Math.round(g.p[2].x)'),C.run('Math.round(g.p[2].x)'),'the other teammate keeps his spot');
    assert.equal(kick(S,0),'caught',`space kick (${mirror})`);assert.equal(kick(C,0),'stolen',`same kick without the lift (${mirror})`);
    assert.equal(kick(drive('space',mirror,.15),2),'stolen','the other teammate is not made open');}});

test('Space keeps the rebound outlet: the same defensive board gives the same outlet cut with or without the plan',()=>{
  const board=preset=>{const G=load(DIST,{preset:'player-roles',overrides:{defense:{redReads:false,gamePlans:preset}}});G.run(`setGamePlan({offense:'space'});applyLineups('mixed');reset('game');rebRandom=()=>0.999;lineup(1);g.turn=0;const _r=aiRelease;aiRelease=()=>{_r();g.flight.make=false;classifyMiss(g.flight,false);};0`);
    for(let k=0;k<720&&!G.run('g.possession===0&&!g.flight');k++)G.run('update(1/60)');const o=J(G,'g.outlet');for(let k=0;k<30;k++)G.run('update(1/60)');return [o,J(G,'g.p.slice(0,3).map(p=>[Math.round(p.x),Math.round(p.y)])')];};
  assert.deepEqual(board(true),board(false));});

test('Cut: the read is a trailing/helping defender plus a clear lane; a pass to the cutter can arrive; a closing lane ends the cut; Space never cuts',()=>{
  const home=wing('cut',[205,253]);tick(home,45);assert.ok(home.run("!g.pc||g.pc.kind!=='cut'"),'defender home: no direct cut');assert.ok(home.run('dist(g.p[0],h)')>=home.run('arc'),'(a show may start, but stays outside the arc)');
  const S=wing('space',[205,310]);tick(S,45);assert.ok(S.run('dist(g.p[0],h)')>200,'Space: no cut');
  const C=wing('cut',[205,310]);tick(C,30);assert.equal(C.run('g.pc.i'),0);assert.ok(C.run('dist(g.p[0],h)')<170,'cutting (from 209)');assert.equal(kick(C,0),'caught');assert.ok(C.run('dist(g.p[0],h)')<160&&C.run('contestOf(g.p[0])')<0.1,'open near the rim');
  const X=wing('cut',[205,310],'if(g.think>=0.25){g.p[3].x=222;g.p[3].y=180;}');tick(X,40);assert.ok(X.run('!g.pc||g.pc.i!==0'),'lane closed: cut over');assert.ok(X.run('g.pcCool[0]')>0,'cool-down, no instant re-cut');
  tick(X,40);assert.ok(X.run('dist(g.p[0],h)')>190,'back to spacing');});

test('No Threes: the defender on a perimeter shooter stays home instead of helping; mirrored; Balanced unchanged',()=>{
  const run=(defense,mirror)=>{const G=start({defense});const mx=x=>mirror?410-x:x;G.run(`rebRandom=()=>0.999;liveFlip(1,3,'t');g.ready=0;g.wait=0;g.passFirst=false;g.mustClear=false;g.clock=12;g.control=0;g.turn=${mirror?1:0};g.think=0;g.kicked=false`);
    const W=mirror?[5,2,4,1]:[4,1,5,2],P={3:[mx(175),150],0:[mx(185),185]};P[W[0]]=[mx(30),95];P[W[1]]=[mx(52),112];P[W[2]]=[mx(330),200];P[W[3]]=[mx(312),176];for(const [i,[x,y]] of Object.entries(P))G.run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);
    for(let k=0;k<30&&!G.run('!!g.windup||!!g.flight');k++)G.run(`g.p[0].x=${mx(185)};g.p[0].y=185;update(1/60)`);return {away:G.run(`dist(g.p[${W[1]}],g.p[${W[0]}])`),open:G.run(`aiShotRead(${W[0]}).open`),np:G.run('NP')};};
  for(const mirror of [false,true]){const b=run('balanced',mirror),n=run('no-threes',mirror);assert.ok(b.away>60&&b.open,'balanced helps, corner open');assert.ok(n.away<30&&!n.open,'no threes stays, corner covered');}});

test('the human player is never moved, and no pass or shot is made for him, under any plan',()=>{
  for(const offense of ['space','cut']){const G=drive(offense,false,.6);const p=J(G,'[g.p[1].x,g.p[1].y]');for(let k=0;k<60;k++)G.run('update(1/60)');
    assert.deepEqual(J(G,'[g.p[1].x,g.p[1].y]'),p,'handler not moved');assert.equal(G.run('NP'),0);assert.equal(G.run('!!g.shot||!!(g.flight&&g.flight.kind==="shot")'),false);
    const W=wing(offense,[205,310]);tick(W,60);assert.deepEqual(J(W,'[g.p[1].x,g.p[1].y]'),[80,185]);assert.equal(W.run('NP'),0);}
  const D=start({defense:'no-threes'});D.run("liveFlip(1,3,'t');g.ready=0;g.wait=0;g.passFirst=false;g.control=1;g.p[1].x=100;g.p[1].y=300");for(let k=0;k<60;k++)D.run('g.p[3].x=205;g.p[3].y=250;update(1/60)');
  assert.deepEqual(J(D,'[g.p[1].x,g.p[1].y]'),[100,300],'human defender not moved');});
