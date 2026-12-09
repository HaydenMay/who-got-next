// Outlet cut (rebounds.outletCut, on in preset player-roles). Real Red possession -> forced miss at release (test fixture) -> real
// rebound / loose-ball resolution (rating upsets off) -> Blue defensive board. Passes use real pick() taps spaced 0.25 s apart.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
function board({red='mixed',turn=0,kind='rim',preset='player-roles',on}={}){const G=load(DIST,{preset,overrides:{defense:{redReads:false,redPlans:false},...(on===undefined?{}:{rebounds:{outletCut:on}})}});   // scripted Red = reproducible boards (outlet with Red reads: red-reads.test.cjs)
  G.run(`applyLineups('${red}');reset('game');rebRandom=()=>0.999;lineup(1);g.turn=${turn};const _rel=aiRelease;aiRelease=()=>{_rel();g.flight.make=false;classifyMiss(g.flight,${kind==='air'});}`);
  for(let k=0;k<720&&!G.run('g.possession===0&&!g.flight');k++)G.run('update(1/60)');assert.ok(G.run('g.possession===0&&!g.flight'),'Blue board');return G;}
const step=(G,n)=>{for(let k=0;k<n;k++)G.run('update(1/60)');};
function throwTo(G,i,at,gap=.25){step(G,Math.round(at*60));G.run(`pick(${i})`);step(G,Math.round(gap*60));G.run(`pick(${i})`);
  for(let k=0;k<120&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');return G.run(`g.possession===0&&g.carry===${i}`)?'caught':G.run('g.possession===1')?'stolen':'other';}
const CASES=[['rim','mixed',0],['air','mixed',0],['rim','shooters',0],['air','bigs',1]];   // rebounder right->spot right, and left->right / right->left

test('off by default: the baseline presets never start an outlet cut',()=>{for(const preset of ['possession-rules','v0.17']){const G=board({preset});step(G,60);assert.equal(G.run('g.outlet||null'),null,preset);}});

test('a Blue defensive board starts one reachable cut; the other teammate keeps normal spacing; both directions occur',()=>{const sides=new Set();
  for(const [kind,red,turn] of CASES){const G=board({kind,red,turn});const o=J(G,'g.outlet'),reb=J(G,'g.carry');assert.ok(o,`${kind} ${red}: cut`);assert.notEqual(o.i,reb);
    assert.ok(J(G,`dist(g.p[${o.i}],g.outlet)`)<=G.run('CFG.outletSpeed*CFG.outletTime')+1,'reachable');sides.add(o.x<205?'left':'right');
    const other=J(G,`[0,1,2].find(i=>i!==${reb}&&i!==${o.i})`),b=J(G,`bases[${other}]`),d0=J(G,`dist(g.p[${other}],bases[${other}])`);step(G,20);
    assert.ok(J(G,`dist(g.p[${other}],bases[${other}])`)<=d0+1,'other mate heads to / holds his normal spot');
    assert.ok(J(G,`dist(g.p[${other}],g.p[${o.i}])`)>=G.run('CFG.outletSpacing')-1,'no converging');}
  assert.deepEqual([...sides].sort(),['left','right']);});

test('human-spaced taps: the cutter is reachable early; the window closes later; rim and airball alike',()=>{
  for(const [kind,red,turn] of CASES){const o=J(board({kind,red,turn}),'g.outlet.i');
    assert.equal(throwTo(board({kind,red,turn}),o,.25),'caught',`${kind} ${red} early`);
    assert.equal(throwTo(board({kind,red,turn}),o,2.0),'stolen',`${kind} ${red} late`);}});

test('a guard standing in the lane still steals it (no immunity)',()=>{const G=board();step(G,24);const i=J(G,'g.outlet.i');G.run(`pick(${i})`);step(G,15);
  G.run(`{const r=g.p[g.carry],c=g.p[${i}],o=[3,4,5].find(j=>j!==g.carry+3&&j!==${i}+3);g.p[o].x=(r.x+c.x)/2;g.p[o].y=(r.y+c.y)/2;}pick(${i})`);
  for(let k=0;k<90&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');assert.equal(G.run('g.possession'),1);});

test('no auto-pass; the cut ends on its own; flips and passes end it; rules unchanged',()=>{const G=board();
  let t=0;while(G.run('!!g.outlet')&&t<300){step(G,1);t++;}assert.ok(G.run('g.carry')!==undefined&&G.run('!g.flight&&g.possession===0'),'no pass was made');
  assert.ok(t/60<=G.run('CFG.outletTime+CFG.outletHold')+.05,'ended '+t/60);
  const F=board();step(F,10);F.run(`liveFlip(1,g.outlet.i+3,'x')`);assert.equal(F.run('g.outlet||null'),null);
  const P=board();P.run('pick(g.outlet.i);pick(g.outlet.i)');assert.equal(P.run('g.outlet||null'),null);
  assert.equal(board({kind:'rim'}).run('g.mustClear'),true);assert.equal(board({kind:'air'}).run('g.mustClear'),false);
  const N=load(DIST,{preset:'player-roles'});N.run("reset('game');for(let i=0;i<120;i++)update(1/60)");assert.equal(N.run('g.passFirst'),true);
  N.run('pick(1);for(let i=0;i<15;i++)update(1/60);pick(1);for(let i=0;i<120;i++)update(1/60)');assert.equal(N.run('g.outlet||null'),null,'normal possession: no cut');});

test('tappable while cutting: a touch that landed on the cutter selects him even if he ran out from under the finger; other taps unchanged',()=>{
  const G=board();step(G,9);const i=J(G,'g.outlet.i'),p0=J(G,`[g.p[${i}].x,g.p[${i}].y-CFG.tapPickYOffset]`);
  G.ev("pointerdown",p0[0],p0[1],4,G.el["#court"]);step(G,20);assert.ok(J(G,`dist(g.p[${i}],{x:${p0[0]},y:${p0[1]}+CFG.tapPickYOffset})`)>G.run('CFG.tapPickRadius'),'he moved out of the tap radius');
  G.ev('pointerup',p0[0],p0[1],4,G.el['#court']);assert.equal(G.run('g.target'),i);
  // a normal miss (no outlet running) still clears the aim, as before
  const N=board({on:false});N.run('g.target=null');const q=J(N,'[g.p[0].x+60,g.p[0].y]');N.ev('pointerdown',q[0],q[1],4,N.el['#court']);N.ev('pointerup',q[0],q[1],4,N.el['#court']);assert.equal(N.run('g.target'),null);});

// ---- touch-confirm regressions (release gate). Reproduces the reviewer's setup exactly, then the neighbouring cases.
function gate(){const G=board();const i=J(G,'g.outlet.i'),c=J(G,'g.carry'),o=J(G,`[0,1,2].find(k=>k!==${i}&&k!==${c})`);
  G.run(`g.p[${c}].x=180;g.p[${c}].y=270;g.p[${i}].x=205;g.p[${i}].y=270;Object.assign(g.outlet,{x:330,y:270,t:0,arrived:false});`);return {G,i,c,o};}
const tapDown=(G,x,y,id=4)=>G.ev('pointerdown',x,y-G.run('CFG.tapPickYOffset'),id,G.el['#court']);
const tapUp=(G,x,y,id=4)=>G.ev('pointerup',x,y-G.run('CFG.tapPickYOffset'),id,G.el['#court']);
const passOut=G=>G.run('!!(g.flight&&g.flight.kind==="pass")');

test('gate: tapping your own handler to cancel never confirms the selected cutter (reviewer repro)',()=>{const {G,i}=gate();G.run(`g.target=${i}`);
  tapDown(G,180,270);step(G,20);assert.ok(J(G,`dist(g.p[${i}],{x:180,y:270})`)>G.run('CFG.tapPickRadius'),'cutter left the radius');tapUp(G,180,270);
  assert.equal(passOut(G),false,'no pass');assert.equal(G.run('g.target'),null,'aim cleared, as on main');});

test('gate: the other teammate keeps priority when he is the one under the finger',()=>{const {G,i,o}=gate();G.run(`g.p[${o}].x=230;g.p[${o}].y=262`);   // cutter 25 px away, other mate under the finger
  tapDown(G,230,262);step(G,20);tapUp(G,230,262);assert.equal(passOut(G),false);assert.equal(G.run('g.target'),o);});

test('gate: cancel, drag, possession change and a finished cut never fire the fallback',()=>{
  {const {G,i}=gate();G.run(`g.target=${i}`);tapDown(G,205,270);step(G,20);G.ev('pointercancel',205,270-G.run('CFG.tapPickYOffset'),4,G.el['#court']);tapUp(G,205,270);assert.equal(passOut(G),false,'cancel');assert.equal(G.run('g.target'),i,'cancel leaves the aim alone');}
  {const {G,i}=gate();tapDown(G,205,270);step(G,10);G.ev('pointermove',260,270,4,G.el['#court']);step(G,10);tapUp(G,260,270);assert.equal(G.run('g.target'),null,'drag');assert.equal(passOut(G),false);}
  {const {G,i}=gate();G.run(`g.target=${i}`);tapDown(G,205,270);step(G,10);G.run(`liveFlip(1,${i}+3,'x')`);tapUp(G,205,270);assert.equal(G.run('g.possession'),1,'stale');assert.equal(passOut(G),false);}
  {const {G,i}=gate();G.run(`g.target=${i}`);tapDown(G,205,270);step(G,20);G.run('g.outlet=null');tapUp(G,205,270);assert.equal(passOut(G),false,'cut over: plain tap rules');}});

test('gate: an intended tap on the moving cutter still selects / confirms him',()=>{const {G,i,c}=gate();G.run(`g.p[${c}].x=120`);   // handler not under the finger
  tapDown(G,205,270);step(G,20);tapUp(G,205,270);assert.equal(G.run('g.target'),i,'select');
  const p=J(G,`[g.p[${i}].x,g.p[${i}].y]`);tapDown(G,p[0],p[1],5);step(G,20);tapUp(G,p[0],p[1],5);assert.equal(passOut(G),true,'confirm');});

test('real staggered pointer taps (down/hold 83 ms/up, 250 ms apart) on the cutter: early catches, late still intercepted',()=>{
  const two=(G,at)=>{step(G,Math.round(at*60));for(const id of [6,7]){const i=J(G,'g.outlet?g.outlet.i:null')??J(G,'g.target');const p=J(G,`[g.p[${i}].x,g.p[${i}].y]`);tapDown(G,p[0],p[1],id);step(G,5);tapUp(G,p[0],p[1],id);if(id===6)step(G,15);}
    for(let k=0;k<120&&passOut(G);k++)G.run('update(1/60)');return G.run('g.possession')===0?'caught':'stolen';};
  for(const [kind,red,turn] of CASES)assert.equal(two(board({kind,red,turn}),.15),'caught',`${kind} ${red}`);
  const L=board();const i=J(L,'g.outlet.i');step(L,120);const p=()=>J(L,`[g.p[${i}].x,g.p[${i}].y]`);let q=p();tapDown(L,q[0],q[1],6);step(L,5);tapUp(L,q[0],q[1],6);step(L,15);q=p();tapDown(L,q[0],q[1],7);step(L,5);tapUp(L,q[0],q[1],7);
  assert.equal(passOut(L),true,'late pass thrown');for(let k=0;k<120&&passOut(L);k++)L.run('update(1/60)');assert.equal(L.run('g.possession'),1,'late pass intercepted');});
