// Aim-pass preview only: AI off-ball defenders (both teams) give a modest visible cushion: previewDenyGap base, previewShooterCut, and
// previewNoThreeGap for No Threes stay-home. "Before" = the same aim build with the three values set to the old ones (denyGap, cushionShooterCut,
// planNoThreeGap). Seeded games, real update() frames, real Aim taps for Blue; Red passes are Red's own AI.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const OLD={defense:{previewDenyGap:32,previewShooterCut:.7,previewNoThreeGap:16}};
function game({seed=1,red='shooters',team=0,def='balanced',search='?passButtons=aim',old=false}={}){
  const G=load(DIST,{preset:'player-roles',search,overrides:old?OLD:undefined});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    setDecSeed(${seed});setGamePlan({offense:'space',defense:'${def}'});applyLineups('${red}');reset('game');lineup(${team});0`);return G;}
const step=(G,n=1)=>{for(let k=0;k<n;k++)G.run('update(1/60)');};
const act=(G,type)=>{for(const fn of G.el['#passAim'].L[type]??[])fn({pointerId:7,clientX:20,clientY:20,button:0,detail:1,cancelable:true,preventDefault(){}});};
const tap=G=>{act(G,'pointerdown');act(G,'pointerup');act(G,'click');};
const gap=(G,r)=>G.run(`dist(g.p[${r}],g.p[${r<3?r+3:r-3}])`);
// [throw, catch, +250 ms, +500 ms] for the pass now in the air; also the largest per-frame step of the receiver's defender after the catch
function follow(G,r,team){const t=gap(G,r);for(let k=0;k<120&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)step(G);assert.equal(G.run(`g.possession===${team}&&g.carry===${r}`),true,'caught');
  const d=r<3?r+3:r-3,out=[t,gap(G,r)];let fast=0,prev=[G.run(`g.p[${d}].x`),G.run(`g.p[${d}].y`)];
  for(let k=1;k<=30;k++){step(G);const p=[G.run(`g.p[${d}].x`),G.run(`g.p[${d}].y`)];fast=Math.max(fast,Math.hypot(p[0]-prev[0],p[1]-prev[1])*60);prev=p;if(k===15||k===30)out.push(gap(G,r));}return {g:out,fast};}
function blueFirst(o){const G=game(o);while(G.run('g.ready>0'))step(G);step(G,45);G.run('syncPassButtons()');const r=G.run('aimedPassTarget()');tap(G);return {G,r,...follow(G,r,0)};}

test('only in the aim preview: default and two-button comparison keep the old off-ball spacing',()=>{
  for(const search of ['','?passButtons=1']){const G=game({search});assert.equal(G.run('previewOffBall()'),false,search||'default');}
  assert.equal(game().run('previewOffBall()'),true);
  const a=game({search:''}),b=game({search:'',old:true});step(a,200);step(b,200);assert.equal(a.run('JSON.stringify(g.p)'),b.run('JSON.stringify(g.p)'),'preview values never read outside the preview');});

test('Blue mandatory first pass from the check lineup: the receiver is no longer crowded; closed back to on-ball by 250 ms',()=>{
  const before=blueFirst({old:true}),after=blueFirst({});assert.equal(before.r,after.r,'same receiver');assert.equal(after.G.run('JSON.stringify(g.redPlan.defense)'),'"no-threes"','Red is in No Threes here');
  assert.ok(before.g[0]<20&&after.g[0]>=before.g[0]+6,`gap at the throw ${before.g[0].toFixed(1)} -> ${after.g[0].toFixed(1)}`);
  for(const r of [before,after]){assert.ok(Math.abs(r.g[2]-r.G.run('CFG.onBallGap'))<3,'on-ball gap by 250 ms: '+r.g[2].toFixed(1));assert.ok(r.fast<=r.G.run('CFG.onBallSpeed')*1.5+1,'no teleport: '+r.fast.toFixed(0)+' px/s');}
  assert.equal(after.G.run(`aiShotRead(${after.r}).open`),false,'not an open look after the closeout');});

test('Blue live possession: a stationary weak-side receiver gets more room vs Balanced and No Threes Red; closed out by 500 ms',()=>{
  const run=(red,old)=>{const G=game({seed:1,red,old});step(G,200);while(G.run('g.ready>0'))step(G);G.run('syncPassButtons()');const r=G.run('aimedPassTarget()');tap(G);follow(G,r,0);
    const far=G.run('[0,1,2].filter(i=>i!==g.carry).sort((a,b)=>dist(g.p[b],g.p[g.carry])-dist(g.p[a],g.p[g.carry]))[0]');G.run(`pass(${far})`);return {plan:G.run('g.redPlan.defense'),...follow(G,far,0)};};
  for(const [red,plan,gain] of [['mixed','balanced',8],['shooters','no-threes',3]]){const b=run(red,true),a=run(red,false);assert.equal(a.plan,plan);
    assert.ok(a.g[0]>=b.g[0]+gain,`${plan}: weak side at the throw ${b.g[0].toFixed(1)} -> ${a.g[0].toFixed(1)}`);assert.ok(a.g[3]<=b.g[3]+1,`${plan}: closed out by 500 ms (${a.g[3].toFixed(1)})`);}});

test('Red ball: Blue AI defenders cushion the first receiver too, then close; the human defender is never moved',()=>{
  const run=old=>{const G=game({team:1,red:'mixed',old});const ctl=G.run('g.control'),c0=G.run(`[g.p[${ctl}].x,g.p[${ctl}].y]+''`);
    for(let k=0;k<600&&!G.run('!!(g.flight&&g.flight.kind==="pass")');k++)step(G);const r=G.run('g.flight.to');assert.notEqual(r-3,ctl);
    return {ctl,c0,G,...follow(G,r,1)};};
  const b=run(true),a=run(false);assert.ok(a.g[0]>=b.g[0]+5,`gap at the throw ${b.g[0].toFixed(1)} -> ${a.g[0].toFixed(1)}`);assert.ok(a.g[2]<a.g[0]-10,'closing on the catch');
  assert.equal(a.G.run(`[g.p[${a.ctl}].x,g.p[${a.ctl}].y]+''`),a.c0,'the human Blue defender (no input) stays put');});

test('paint and help coverage: near the rim or with the ball inside, still the plain deny gap; No Threes stays tighter than Balanced',()=>{
  const G=game({team:0});G.run('g.ready=0;g.passFirst=false;g.carry=0;g.p[0].x=205;g.p[0].y=260');const deny=G.run('CFG.denyGap');
  const sp=(x,y,bx=205,by=260)=>{G.run(`g.p[0].x=${bx};g.p[0].y=${by};g.p[2].x=${x};g.p[2].y=${y}`);return G.run('dist(offBallSpot(g.p[2],2),g.p[2])');};
  assert.ok(Math.abs(sp(150,110)-deny)<1,'near the rim');assert.ok(Math.abs(sp(70,150,205,120)-deny)<1,'ball deeper than his man');
  const wing=sp(70,150);assert.ok(wing>=G.run('CFG.previewDenyGap'),'wing inside the arc: at least the preview base '+wing.toFixed(1));
  assert.ok(G.run('CFG.previewNoThreeGap')<G.run('CFG.previewDenyGap'),'No Threes stay-home is tighter than the Balanced base');});
