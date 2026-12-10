// Red's hidden game plan (defense.redPlans, on in player-roles with gamePlans): roster-weighted latch, the same action definitions as
// Blue's (cut / show / lift, No Threes), and the Red handler's plan reads. Small deterministic cases; every random draw is seeded.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
// player-roles now runs the selector in standard play; these tests guard the SHIPPED Red play, so it is pinned off here.
const SHIP={preset:'player-roles',overrides:{defense:{redDecide:false}}};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const seed=(G,a,b)=>G.run(`{let s=(${a}*1103515245+12345)%2147483647;planRandom=()=>(s=(s*48271)%2147483647)/2147483647;let r=(${b}*69069+7)%2147483647;redRandom=()=>(r=(r*48271)%2147483647)/2147483647;let q=${b}*16807%2147483647||1;rebRandom=()=>(q=(q*16807)%2147483647)/2147483647;}0`);

test('off by default: baseline presets never draw a Red plan; the UI never names it',()=>{
  for(const preset of ['possession-rules','v0.17']){const G=load(DIST,{preset});G.run("reset('game')");assert.equal(G.run('CFG.redPlans'),false);assert.equal(G.run('g.redPlan===undefined'),true,preset);}
  const fs=require('fs');for(const f of fs.readdirSync(path.join(__dirname,'../src/ui')))assert.ok(!/redPlan/.test(fs.readFileSync(path.join(__dirname,'../src/ui',f),'utf8')),f);});

test('latch: once per matchup (reset game), frozen through checks, possessions and picker changes; a new matchup redraws',()=>{
  const G=load(DIST,SHIP);seed(G,3,1);G.run("applyLineups('mixed');reset('game')");const p=J(G,'g.redPlan');
  assert.ok(['space','cut'].includes(p.offense)&&['balanced','no-threes'].includes(p.defense));assert.equal(G.run('Object.isFrozen(g.redPlan)'),true);
  G.run("setGamePlan({offense:'cut',defense:'no-threes'});lineup(1);for(let i=0;i<300;i++)update(1/60);lineup(0)");assert.deepEqual(J(G,'g.redPlan'),p);
  const seen=new Set();for(let k=0;k<12;k++){G.run("reset('game')");seen.add(J(G,'g.redPlan.offense+"/"+g.redPlan.defense'));}assert.ok(seen.size>=3,'redraws vary: '+[...seen]);
  G.run("setRedPlanOverride({offense:'cut',defense:'no-threes'});reset('game')");assert.deepEqual(J(G,'g.redPlan'),{offense:'cut',defense:'no-threes'});G.run('setRedPlanOverride(null)');});

test('roster weighting: shooters lean Space, bigs lean Cut, stoppers lean Balanced; every option stays possible',()=>{
  const share=(red,side,id)=>{const G=load(DIST,SHIP);seed(G,5,1);G.run(`applyLineups('${red}')`);return G.run(`(()=>{let n=0;for(let k=0;k<400;k++)if(pickRedPlan().${side}==='${id}')n++;return n/400})()`);};
  const sh=share('shooters','offense','space'),bg=share('bigs','offense','space'),st=share('stoppers','defense','balanced'),sd=share('shooters','defense','balanced');
  assert.ok(sh>.7&&bg<.5,`space: shooters ${sh} bigs ${bg}`);assert.ok(st>.6&&sd<.45,`balanced: stoppers ${st} shooters ${sd}`);assert.ok(sh<1&&bg>0,'variation kept');});

// ---- the v2-video gate: Quick Play, Blue Cut / Balanced, check pass right to #11, Shoot held 600 ms (contested miss), Red clears.
function gate(redPlan,{stay=0,def='balanced'}={}){const G=load(DIST,SHIP);seed(G,7,7);
  G.run(`applyLineups('mixed');setGamePlan({offense:'cut',defense:'${def}'});setRedPlanOverride(${JSON.stringify(redPlan)});reset('game');setRedPlanOverride(null);0`);
  const step=n=>{for(let k=0;k<n;k++){G.clock.now+=1000/60;G.run(`update(1/60);simTS={t:${G.clock.now},scale:1}`);}};
  for(let k=0;k<400&&!G.run('live()');k++)step(1);step(10);G.run('pick(2)');step(6);G.run('pick(2)');
  for(let k=0;k<200&&(G.run('!!g.flight')||G.run('g.carry')!==2);k++)step(1);
  step(20);G.clock.now+=1;G.run(`sb.onpointerdown({pointerId:7,timeStamp:${G.clock.now}})`);step(36);G.clock.now+=1;G.run(`sb.onpointerup({pointerId:7,timeStamp:${G.clock.now}})`);
  G.run(`globalThis.PASSES=[];globalThis.DRIVES=[];const _p=pass;pass=i=>{if(g.possession===1)PASSES.push({to:i,lane:redLane(g.p[g.carry],g.p[i]),clk:g.clock});return _p(i)};
    const _o=redOffense;redOffense=(dt,a,l,wi,beat)=>{const R=g.rr;if(R&&!R.reset&&!R.hold){const s=R.side||l;if(!DRIVES.length||DRIVES[DRIVES.length-1].s!==s||DRIVES[DRIVES.length-1].c!==g.carry||DRIVES[DRIVES.length-1].r!==R.resets)DRIVES.push({s,c:g.carry,r:R.resets});}return _o(dt,a,l,wi,beat)};0`);
  let end=null;const human0=J(G,'[g.p[2].x,g.p[2].y]');
  for(let k=0;k<60*20&&!end;k++){if(stay&&G.run('g.possession===1&&!g.flight'))G.run(`(()=>{const me=g.p[2],m=g.p[5],d=dist(h,m)||1;stepTo(me,m.x+(h.x-m.x)*${stay}/d,m.y+(h.y-m.y)*${stay}/d,130/60);})()`);step(1);
    if(G.run('g.possession===1&&!!(g.flight&&g.flight.kind==="shot")'))end=J(G,'({by:g.carry,open:g.flight.open,clk:g.clock})');else if(G.run('g.possession===0&&g.carry!==2&&g.wait>0'))end={dead:G.run('g.msg')};}
  return {G,end,passes:J(G,'PASSES'),drives:J(G,'DRIVES'),human0,human1:J(G,'[g.p[2].x,g.p[2].y]')};}

test('gate (original geometry, both Red plans): no pass through a blocked lane, not the same drive twice, the corner man gets it safely',()=>{
  for(const offense of ['space','cut']){const r=gate({offense,defense:'balanced'}),safe=r.G.run('CFG.redLaneSafe');
    assert.ok(r.passes.every(p=>p.lane>=safe),offense+': every Red pass on a safe lane '+JSON.stringify(r.passes));
    const d4=r.drives.filter(d=>d.c===4);assert.ok(d4.length>=2&&d4[0].s!==d4[d4.length-1].s,offense+': the re-drive takes the other side '+JSON.stringify(d4));
    assert.ok(r.passes.some(p=>p.to===5&&p.clk>9-3),offense+': #24 gets the ball with time to use it');
    assert.ok(r.end&&r.end.clk>3,offense+': a shot well before the clock '+JSON.stringify(r.end));
    assert.deepEqual(r.human1,r.human0,'the idle human is never moved');}});

test('gate with the human staying home on #24: kick-out denied, a valid contested end, no steal or violation',()=>{
  for(const offense of ['space','cut']){const r=gate({offense,defense:'balanced'},{stay:16});
    assert.ok(!r.passes.some(p=>p.to===5),offense+': no pass to the covered corner');assert.ok(r.end&&r.end.by!==undefined&&r.end.open===false,offense+': contested shot '+JSON.stringify(r.end));
    assert.ok(r.passes.every(p=>p.lane>=r.G.run('CFG.redLaneSafe')));}});

test('same actions as Blue: a Red off-ball man whose Blue is not home cuts; a home defender gets a show instead (Cut plan)',()=>{
  const court=(home)=>{const G=load(DIST,SHIP);seed(G,1,1);G.run("applyLineups('average');setRedPlanOverride({offense:'cut',defense:'balanced'});reset('game');setRedPlanOverride(null);liveFlip(1,4,'t');g.ready=0;g.wait=0;g.mustClear=false;g.passFirst=false;g.clock=12;g.control=0;0");
    const P={4:[205,250],3:[70,170],0:home?[88,150]:[60,240],5:[340,170],2:[322,150],1:[205,222]};for(const [i,[x,y]] of Object.entries(P))G.run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);
    for(let k=0;k<6;k++)G.run('g.p[4].x=205;g.p[4].y=250;update(1/60)');return J(G,'(g.rp&&g.rp.pc&&{i:g.rp.pc.i,kind:g.rp.pc.kind})||null');};
  assert.deepEqual(court(false),{i:3,kind:'cut'},'Blue #5 (the human) trailing: Red #12 cuts');
  const h=court(true);assert.ok(!(h&&h.kind==='cut'&&h.i===3),'home: no cut for #12 '+JSON.stringify(h));});

test('Red No Threes: a Red defender on a perimeter Blue stays home (tight gap) and is never the helper',()=>{
  const G=load(DIST,SHIP);seed(G,1,1);G.run("applyLineups('average');setRedPlanOverride({offense:'space',defense:'no-threes'});reset('game');setRedPlanOverride(null);liveFlip(0,0,'t');g.ready=0;g.wait=0;g.mustClear=false;g.passFirst=false;g.clock=12;0");
  const P={0:[205,140],1:[60,210],2:[350,200],3:[205,115],4:[80,190],5:[330,180]};for(const [i,[x,y]] of Object.entries(P))G.run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);
  for(let k=0;k<90;k++)G.run('g.p[0].x=205;g.p[0].y=140;update(1/60)');   // Blue's handler parked inside: help would come
  for(const i of [1,2]){const gap=G.run(`dist(g.p[${i}],g.p[${i+3}])`);assert.ok(Math.abs(gap-G.run('CFG.planNoThreeGap'))<2,'stays home at the tight gap: '+gap.toFixed(1));}
  assert.ok(!(G.run('g.rh&&g.rh.helper>=0')),'no helper off a shooter');});

test('same seed, same possession; another seed or lineup plays a different sequence (no one fixed script)',()=>{
  const run=(red,a,b)=>{const G=load(DIST,SHIP);seed(G,a,b);G.run(`applyLineups('${red}');reset('game');lineup(1);g.control=0;0`);const out=[];let last='';
    for(let k=0;k<60*16;k++){G.run('update(1/60)');const s=G.run('g.msg+"|"+(g.rp&&g.rp.pc?g.rp.pc.kind+g.rp.pc.i:"")+(g.rp&&g.rp.ps?"lift"+g.rp.ps.i:"")+"|"+g.carry');if(s!==last){out.push(s);last=s;}if(G.run('g.possession!==1||(g.flight&&g.flight.kind==="shot")'))break;}return out.join(' > ');};
  assert.equal(run('bigs',2,3),run('bigs',2,3));const all=new Set([run('bigs',2,3),run('bigs',4,9),run('shooters',2,3),run('shooters',6,1),run('mixed',3,5)]);assert.ok(all.size>=4,'distinct: '+all.size);});
