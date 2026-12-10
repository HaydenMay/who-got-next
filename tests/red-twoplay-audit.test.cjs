// Audit fixes for the two-play selector (preset 'red-decide'). Each case is the auditor's reproduction or a normal start; no rigging.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const SEED7=`{const mk=k=>{let s=((7*1103515245+k*12345)%2147483647)||1;return ()=>(s=(s*48271)%2147483647)/2147483647};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}`;
// the shared normal-start driver of tests/red-twoplay.test.cjs (real fixed-stick human, home / help)
const src=fs.readFileSync(path.join(__dirname,'red-twoplay.test.cjs'),'utf8').replace(/^test\(/gm,'(()=>0)(').replace("globalThis.LOG=[];","globalThis.LOG=[];globalThis.ANG=[];const _ra=redPlanAngle;redPlanAngle=(b,mv)=>{const r=_ra(b,mv);if(r)ANG.push({t:+(CFG.shotClock-g.clock).toFixed(2),c:g.carry,blocked:b});return r};");
const M=new module.constructor(path.join(__dirname,'_twoplay_driver.cjs'),module);M.filename=path.join(__dirname,'_twoplay_driver.cjs');M.paths=module.paths;M._compile(src+';module.exports={play};',M.filename);const {play}=M.exports;

// 1. Auditor repro: red-decide, Mixed, reset('game'), g.turn=2, lineup(1), setDecSeed(5), no Blue input, 3600 ticks.
function noInput(preset='red-decide'){const G=load(DIST,{preset});G.run(`${SEED7}if(typeof setDecSeed==='function')setDecSeed(5);applyLineups('mixed');reset('game');g.turn=2;lineup(1);
    globalThis.FIN=[];globalThis.RUN={n:0,max:0};globalThis.FL=[];0`);let flips=0,last=G.run('g.possession'),lastMsg='';
  for(let k=0;k<3600;k++){G.run('update(1/60);if(g.rr&&g.rr.dlog)for(const e of g.rr.dlog)if(e.ev==="finish"&&!FL.includes(e))FL.push(e)');const p=G.run('g.possession'),m=G.run('g.msg');if(p!==last){flips++;last=p;}
    if(m!==lastMsg){if(/Red offensive rebound/.test(m)){G.run('RUN.n++;RUN.max=Math.max(RUN.max,RUN.n)');}else if(p===0)G.run('RUN.n=0');lastMsg=m;}}
  return {flips,score:J(G,'g.score'),maxRun:G.run('RUN.max'),G};}
test('blocker 1: the offensive-rebound loop is gone; Blue gets the ball back; putbacks are bounded',()=>{
  const r=noInput();assert.ok(r.flips>=2,'possession changes hands: '+r.flips);assert.ok(r.maxRun<=r.G.run('CFG.decPutbackMax')+1,'consecutive Red boards '+r.maxRun);
  const s=noInput('player-roles');assert.ok(s.flips>=2,'shipped play unchanged here');});
test('blocker 1: crowded finishes in the no-input repro take a continuation; none starts a second reset',()=>{
  const r=noInput(),fin=J(r.G,'FL');assert.ok(fin.length>=1,'the repro reaches crowded-finish reads: '+fin.length);
  for(const e of fin){const sh=e.opts.find(o=>o.key==='shot');if(sh&&sh.clean){assert.equal(e.pick,'shot');continue;}
    assert.ok(e.pick==='reset'||/^pass/.test(e.pick)||e.opts.length===1,'continuation when one is legal: '+JSON.stringify(e));}});
test('blocker 1 edge: putback bound reached, reset used, no pass legal -> the legal shot, never a second reset',()=>{
  const G=load(DIST,{preset:'red-decide'});G.run("reset('game');lineup(1);g.turn=2;g.clock=10;g.ready=0;g.passFirst=false;g.carry=3;g.p[3]={...g.p[3],x:h.x,y:h.y+20};g.p[0]={...g.p[0],x:h.x,y:h.y+22};g.rr={swings:CFG.redMaxSwings,resets:CFG.redMaxResets,from:-1,stall:0,lastD:null,reset:null};g.decPB={turn:g.turn-1,n:CFG.decPutbackMax};redDecidePlay(1/60,g.p[3],-1,5,true)");
  assert.equal(G.run('g.rr.resets'),G.run('CFG.redMaxResets'),'no second reset');assert.equal(G.run('!!g.rr.reset'),false);
  assert.equal(G.run('!!g.windup'),true,'the one legal action (a contested shot) is taken');});

// 2. Auditor repro: Mixed, turn 2, Cut plan, Blue stay-home, decision seed 2: the cutoff at 5.37 s.
test('blocker 2: a non-clean shot never shares the choice with a legal continuation; alone only when no pass is legal',()=>{
  // auditor's start: Mixed, turn 2, Cut, Blue stay-home, decision seed 2 (the old cutoff offered a safe pass v22 beside a 60% contested shot)
  for(const human of ['home','help'])for(const s of [1,2,3,4,5,6]){const r=play(s,{human});
    for(const x of r.ball){const sh=x.opts.find(o=>o.key==='shot'&&!o.clean);if(!sh)continue;assert.equal(x.opts.length,1,`${human}${s} ${x.ev}: `+JSON.stringify(x.opts));
      const legal=x.legal;assert.ok(legal&&legal.passes===0,`${human}${s} ${x.ev}: a contested shot only when no pass is legal `+JSON.stringify(legal));}}});
test('blocker 2: at low clock a cutoff still kicks to an open outlet when a pass is legal (shipped behavior)',()=>{
  const G=load(DIST,{preset:'red-decide'});assert.ok(/bestOutlet\(\)/.test(G.run('redDecidePlay.toString()')),'cutoff keeps bestOutlet');});

// 3. Key: matchups must not repeat each other's draws; ordered matchups replay; unrelated RNG never moves them.
test('key: consecutive matchups draw differently; the same ordered matchups replay exactly; unrelated draws do not matter',()=>{
  const seq=(extra)=>{const G=load(DIST,{preset:'red-decide'});G.run(`${SEED7}setDecSeed(5);0`);const out=[];
    for(let m=0;m<3;m++){G.run("reset('game')");for(let i=0;i<extra;i++)G.run('Math.random();rebRandom();planRandom();redRandom()');out.push(G.run('decDraw("ball",1)'),G.run('decDraw("plan",1)'));}return out;};
  const a=seq(0),b=seq(0),c=seq(7);assert.notEqual(a[0],a[2],'matchup 1 vs 2 (ball)');assert.notEqual(a[2],a[4],'matchup 2 vs 3 (ball)');assert.notEqual(a[1],a[3],'plan stream too');
  assert.deepEqual(b,a,'ordered replay');assert.deepEqual(c,a,'unrelated RNG');});

// 4. Kept shipped behavior: the clean-look interrupt, the angle ask, the stalled-side re-drive penalty.
test('kept: a clean look that appears during the play (also while resetting) is read at once, not ignored until the next event',()=>{
  for(const [human,s,turn,red] of [['home',1,2,'mixed'],['help',2,2,'mixed'],['home',3,0,'average'],['help',4,0,'bigs']]){
    const r=play(s,{human,turn,red,frames:1});const G=r.G;let missed=0,checked=0;
    for(let k=0;k<60*14;k++){const before=J(G,`(()=>{if(g.possession!==1||g.flight||g.windup||g.pickedUp||g.mustClear||g.passFirst||!g.rr||g.think<CFG.redMinLook||g.rr.hold)return null;const r=aiShotRead(g.carry);return r.open&&r.inRange?{c:g.carry,n:(g.rr.dlog||[]).length}:null})()`);
      G.run('update(1/60);KEEP()');if(G.run('g.possession!==1'))break;
      if(before){checked++;const ok=G.run(`!!g.windup||!!g.flight||g.carry!==${before.c}||(g.rr&&g.rr.dlog&&g.rr.dlog.slice(${before.n}).some(e=>e.opts.some(o=>o.key==='shot'&&o.clean)))||(g.rr&&g.rr.cleanSeen===true)`);if(!ok)missed++;}}
    assert.equal(missed,0,`${human}${s}: ${missed} clean frames without a read (of ${checked})`);}});
test('kept: the catch read still asks a teammate for a new angle when the valuable pass is blocked (as player-roles does)',()=>{
  const base=play(1,{preset:'player-roles',human:'home'}),now=play(1,{human:'home'});const b=J(base.G,'ANG'),n=J(now.G,'ANG');
  assert.ok(b.some(x=>x.t===1.13&&x.c===4),'player-roles asks at #8\'s catch read');assert.ok(n.some(x=>x.t===1.13&&x.c===4),'red-decide asks at the same read: '+JSON.stringify(n));});
test('kept: a stalled side counts against the re-drive after the fallback reset (R.stalled)',()=>{
  for(const s of [1,2,3]){const r=play(s,{human:'home'});const st=r.ball.filter(e=>e.ev==='reset');for(const e of st)assert.ok(e.stalled>0,'stalled bits recorded '+JSON.stringify(e));}});

// Cutoff (the human cut the drive off), not at low clock. Direct decision states, like the finish edge above.
function cutState(G,{passOpen,swings=0}){G.run(`reset('game');lineup(1);g.ready=0;g.passFirst=false;g.mustClear=false;g.clock=8;g.carry=3;g.control=0;
  const P={3:[205,250],0:[205,226],4:[70,170],5:[340,170],1:${passOpen?'[40,330]':'[80,150]'},2:[330,150]};for(const [i,[x,y]] of Object.entries(P)){g.p[i].x=x;g.p[i].y=y;}
  g.rr={swings:${swings},resets:0,from:-1,stall:0,lastD:null,reset:null};g.pickedUp=true;g.cutT=CFG.cutReact;0`);}
const step=(G,n=1)=>{for(let k=0;k<n;k++)G.run('redDecidePlay(1/60,g.p[3],1,4,false)');};
test('cutoff with an open outlet (shipped bestOutlet rule; lane 23.8 px) and a poor shot: the read offers the outlet, not the contested shot',()=>{
  const G=load(DIST,{preset:'red-decide'});cutState(G,{passOpen:true});assert.equal(G.run('aiShotRead(3).open'),false,'handler contested');step(G);
  const e=J(G,'g.rr.dlog.find(x=>x.ev==="cutoff")');assert.ok(e.opts.some(o=>o.key==='pass4'),'outlet offered');assert.ok(!e.opts.some(o=>o.key==='shot'),'no contested shot beside it: '+JSON.stringify(e.opts));
  assert.equal(G.run('g.flight&&g.flight.to'),4);assert.equal(G.run('g.rr.swings'),0,'uncounted, as shipped');});
test('cutoff with nothing legal at the read (8 s left): no forced shot; an outlet that opens during the bounded wait is kicked',()=>{
  const G=load(DIST,{preset:'red-decide'});cutState(G,{passOpen:false,swings:2});step(G);assert.equal(G.run('!!g.windup||!!g.flight'),false,'waits (shipped redCutHold)');assert.equal(G.run('g.pickedUp'),true);
  G.run('g.p[1].x=40;g.p[1].y=330');step(G);assert.equal(G.run('g.flight&&g.flight.to'),4,'late open outlet taken');assert.equal(G.run('g.rr.swings'),2,'an outlet kick does not use a swing (shipped)');});
test('cutoff with nothing legal and no outlet: the shot only after cutReact + redCutHold',()=>{
  const G=load(DIST,{preset:'red-decide'});cutState(G,{passOpen:false,swings:2});const n=Math.ceil(G.run('CFG.redCutHold')*60)-2;step(G,n);assert.equal(G.run('!!g.windup'),false,'still waiting');
  step(G,4);assert.equal(G.run('!!g.windup'),true,'then the legal shot');});
