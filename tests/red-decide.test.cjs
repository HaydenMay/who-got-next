// One-play decision prototype (defense.redDecide; preset 'red-decide' = player-roles + redDecide). Red's stalled-drive play reads at its
// decision events (catch, corner opening, teammate action arriving, stalled drive / cutoff, end of the reset), weights the legal options
// (each safe pass, the drive, a shot) and draws ONCE per event from redRandom. Normal starts only: Quick Play roster, reset('game'),
// lineup(1) check, update(1/60) ticks; the human Blue (#5, slot 0) plays through real fixed-stick pointer events. No mid-possession rigging.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),C={x:70,y:520};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
// human policy: 'home' = his man's deny spot (32 px goal side); 'help' = when the ball is within nailRange, the nail spot toward the ball
// seed: decision stream (setDecSeed) and Red tie-break / rebound draws; planSeed: the hidden plan draw (held fixed for matched reads)
function play(seed,{preset='red-decide',red='mixed',turn=2,human='home',ctl=0,frames=60*16,planSeed=1,mode}={}){const G=load(DIST,{preset,overrides:{defense:{...(mode?{decPickMode:mode}:{}),...(preset==='player-roles'?{redDecide:false}:{})}}});
  G.run(`stickEl.getBoundingClientRect=()=>({left:${C.x},top:${C.y},width:0,height:0});{const mk=k=>{let s=((${seed}*1103515245+k*12345)%2147483647)||1;return ()=>(s=(s*48271)%2147483647)/2147483647};redRandom=mk(2);rebRandom=mk(3);}{let s=((${planSeed}*1103515245+12345)%2147483647)||1;planRandom=()=>(s=(s*48271)%2147483647)/2147483647;}
    if(typeof setDecSeed==='function')setDecSeed(${seed});applyLineups('${red}');reset('game');g.turn=${turn};lineup(1);g.control=${ctl};globalThis.NR=0;const _r=redRandom;redRandom=()=>{NR++;return _r()};
    globalThis.PS=[];globalThis.PM=null;const _rp=redPass;redPass=(i,msg,c)=>{PM=msg;return _rp(i,msg,c)};const _p=pass;pass=i=>{if(g.possession===1)PS.push({t:+(CFG.shotClock-g.clock).toFixed(2),from:g.carry,to:i,lane:+redLane(g.p[g.carry],g.p[i]).toFixed(1),own:PM===TEXT.msg.redKick||PM===TEXT.msg.redOutlet});PM=null;return _p(i)};0`);
  let down=false,end=null;const catches=[];let lastC=G.run('g.carry');
  for(let k=0;k<frames&&!end;k++){
    if(G.run('g.possession===1&&!g.flight')){const v=J(G,`(()=>{const me=g.p[${ctl}],m=g.p[${ctl}+3],a=g.p[g.carry];let tx,ty;
        if('${human}'==='help'&&m!==a&&dist(a,h)<CFG.nailRange){tx=a.x+(m.x-a.x)*CFG.nailDepth;ty=a.y-CFG.nailUp;}else{const d=dist(h,m)||1;tx=m.x+(h.x-m.x)*32/d;ty=m.y+(h.y-m.y)*32/d;}return [tx-me.x,ty-me.y]})()`);
      const L=Math.hypot(...v),s=L<3?0:Math.min(60,L*4)/L;if(!down){G.ev('pointerdown',C.x+v[0]*s,C.y+v[1]*s,1);down=true;}else G.ev('pointermove',C.x+v[0]*s,C.y+v[1]*s,1);}
    else if(down){G.ev('pointerup',C.x,C.y,1);down=false;}
    G.run('update(1/60)');const c=G.run('g.possession===1&&!g.flight?g.carry:-1');if(c>=0&&c!==lastC){catches.push(c);lastC=c;}
    if(G.run('g.possession===1&&!!(g.flight&&g.flight.kind==="shot")'))end=J(G,'{k:"shot",by:g.carry,open:g.flight.open,make:g.flight.make,clk:+g.clock.toFixed(2)}');
    else if(G.run('g.possession!==1'))end={k:'over',msg:G.run('g.msg')};}
  return {end,passes:J(G,'PS'),catches,log:J(G,'g.rr&&g.rr.dlog||[]'),draws:G.run('NR'),G};}

test('off by default: player-roles, possession-rules and v0.17 keep the shipped play',()=>{
  for(const p of ['possession-rules','v0.17'])assert.equal(load(DIST,{preset:p}).run('CFG.redDecide'),false,p);
  for(const p of ['player-roles','red-decide'])assert.equal(load(DIST,{preset:p}).run('CFG.redDecide'),true,p);
  const D=load(DIST,{preset:'player-roles'});D.run("reset('drill')");assert.equal(D.run('decOn()'),false,'drills keep the shipped Red offense');D.run("reset('game')");assert.equal(D.run('decOn()'),true);});

test('before-case (shipped play, selector pinned off): Mixed turn 2, #24 stalls left and pulls up contested while #8 is a safe open pass',()=>{
  const r=play(1,{preset:'player-roles'});assert.deepEqual(r.passes.map(p=>p.from+'>'+p.to),['3>4','4>5']);
  assert.deepEqual([r.end.k,r.end.by,r.end.open],['shot',5,false]);});

test('same seed, same possession: decisions, draws, passes, end',()=>{
  for(const human of ['home','help']){const a=play(4,{human}),b=play(4,{human});assert.deepEqual([a.log,a.draws,a.passes,a.end],[b.log,b.draws,b.passes,b.end],human);}});

test('one draw per decision event, never per frame; every event lists its candidates and the pick',()=>{
  for(const human of ['home','help'])for(const s of [1,2,3]){const r=play(s,{human});assert.ok(r.log.length>=1,'decided');
    for(const e of r.log)assert.equal(e.draw!==null,e.opts.length>1,'one keyed draw for a real choice, none for a single option');
    for(const e of r.log){assert.ok(e.opts.some(o=>o.key===e.pick),'pick is a candidate');const tot=e.opts.reduce((t,o)=>t+o.p,0);assert.ok(Math.abs(tot-1)<1e-6,'probabilities sum to 1');}}});

test('matched reads: the first multi-option event is the same state across seeds, and seeds pick different legal options',()=>{
  for(const human of ['home','help']){const firsts=Array.from({length:16},(_,k)=>k+1).map(s=>{const r=play(s,{human});return r.log.find(e=>e.opts.length>1);});
    const keys=new Set(firsts.map(e=>JSON.stringify([e.ev,e.c,e.opts.map(o=>[o.key,o.p])])));assert.equal(keys.size,1,human+': matched state');
    assert.ok(new Set(firsts.map(e=>e.pick)).size>=2,human+': different picks '+firsts.map(e=>e.pick));}});

test('passes: only into lanes that were safe at the throw; each completes or is a legal in-flight interception; possessions end',()=>{
  for(const human of ['home','help'])for(const s of [1,2,3,4,5,6]){const r=play(s,{human}),safe=r.G.run('CFG.redLaneSafe');
    for(const p of r.passes.slice(1))assert.ok(p.lane>=(p.own?r.G.run('CFG.laneClearDist'):safe),`${human}${s}: lane ${p.lane} at ${p.t}`);   // the first is the rule check pass; kicks / outlets keep their own (shipped) 18 px rule
    assert.ok(r.end,'finite: '+JSON.stringify(r.end));assert.ok(r.log.filter(e=>e.pick==='reset').length<=1,'at most one fallback reset');}});

test('before-case resolved: same start, best mode (follows the shipped route to the 8.97 s stall); #8 (safe, open) is weighed and actually catches it',()=>{
  const r=play(1,{mode:'best'}),e=r.log.find(x=>x.ev==='stall'&&x.c===5&&x.t>8.5);assert.ok(e,'the matched stall '+JSON.stringify(r.log));
  const p8=e.opts.find(o=>o.key==='pass4');assert.ok(p8&&p8.p>.9,'pass to #8 is the strong option: '+JSON.stringify(e.opts));
  assert.equal(e.pick,'pass4');const ps=r.passes.find(p=>p.from===5&&p.to===4&&p.t>8.5);assert.ok(ps&&ps.lane>=r.G.run('CFG.redLaneSafe'),'safe lane');
  assert.ok(r.catches.lastIndexOf(4)>r.catches.indexOf(5),'#8 caught it');assert.equal(r.end.k,'shot');});
