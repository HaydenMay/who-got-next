// Two-play branching prototype (preset 'red-decide'): Red's stalled-drive play (ball decisions) and Red's hidden Cut plan (off-ball
// decisions) share one selector: legality -> value -> ONE keyed draw among options within decBand of the best. Decision draws come from
// their own keyed stream (decSeed x possession x stream x event), so extra plan / rebound / tie-break / Math.random draws cannot move them.
// Normal starts only (reset('game'), lineup(1) check, update ticks); the human Blue (#5) plays through real fixed-stick events.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),C={x:70,y:520};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
function play(seed,{preset='red-decide',red='mixed',turn=2,human='home',plan={offense:'cut',defense:'balanced'},mode,extra=0,frames=60*16}={}){
  // offBallCushion pinned off: these are exact-timing fixtures for Red's reads (e.g. the stall read at 3.75 s); the cushion moves Blue's AI
  // defenders and so the read times (its effect on Red's shots is measured in docs/devlog/2026-12-11-offball-cushion.md).
  const G=load(DIST,{preset,overrides:{defense:{offBallCushion:false,...(mode?{decPickMode:mode}:{}),...(preset==='player-roles'?{redDecide:false}:{})}}});
  G.run(`stickEl.getBoundingClientRect=()=>({left:${C.x},top:${C.y},width:0,height:0});{const mk=k=>{let s=((7*1103515245+k*12345)%2147483647)||1;return ()=>(s=(s*48271)%2147483647)/2147483647};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    for(let i=0;i<${extra};i++){redRandom();rebRandom();planRandom();Math.random();}   // unrelated draws: must not move a decision
    if(typeof setDecSeed==='function')setDecSeed(${seed});applyLineups('${red}');setRedPlanOverride(${JSON.stringify(plan)});reset('game');setRedPlanOverride(null);g.turn=${turn};lineup(1);g.control=0;
    globalThis.PS=[];const _p=pass;pass=i=>{if(g.possession===1)PS.push({t:+(CFG.shotClock-g.clock).toFixed(2),from:g.carry,to:i,lane:+redLane(g.p[g.carry],g.p[i]).toFixed(1)});return _p(i)};
    globalThis.LOG=[];globalThis.KEEP=()=>{for(const src of [g.rr&&g.rr.dlog,g.rp&&g.rp.dlog])for(const e of src||[])if(!LOG.includes(e))LOG.push(e);};0`);
  let down=false,end=null;const catches=[];let lastC=-1;
  for(let k=0;k<frames&&!end;k++){
    if(G.run('g.possession===1&&!g.flight')){const v=J(G,`(()=>{const me=g.p[0],m=g.p[3],a=g.p[g.carry];let tx,ty;
        if('${human}'==='help'&&m!==a&&dist(a,h)<CFG.nailRange){tx=a.x+(m.x-a.x)*CFG.nailDepth;ty=a.y-CFG.nailUp;}else{const d=dist(h,m)||1;tx=m.x+(h.x-m.x)*32/d;ty=m.y+(h.y-m.y)*32/d;}return [tx-me.x,ty-me.y]})()`);
      const L=Math.hypot(...v),s=L<3?0:Math.min(60,L*4)/L;if(!down){G.ev('pointerdown',C.x+v[0]*s,C.y+v[1]*s,1);down=true;}else G.ev('pointermove',C.x+v[0]*s,C.y+v[1]*s,1);}
    else if(down){G.ev('pointerup',C.x,C.y,1);down=false;}
    G.run('update(1/60);KEEP()');const c=G.run('g.possession===1&&!g.flight?g.carry:-1');if(c>=0&&c!==lastC){catches.push(c);lastC=c;}
    if(G.run('g.possession===1&&!!(g.flight&&g.flight.kind==="shot")'))end=J(G,'{k:"shot",by:g.carry,open:g.flight.open,make:g.flight.make,clk:+g.clock.toFixed(2)}');
    else if(G.run('g.possession!==1'))end={k:'over',msg:G.run('g.msg')};}
  const log=J(G,'LOG');return {end,passes:J(G,'PS'),catches,log,ball:log.filter(e=>e.stream==='ball'),plan:log.filter(e=>e.stream==='plan'),G};}
const sig=r=>JSON.stringify([r.log.map(e=>[e.stream,e.ev,e.c,e.pick,e.opts.map(o=>[o.key,o.p])]),r.passes,r.end]);

test('the shipped baseline (player-roles, selector pinned off) is untouched: no decision stream, no keyed draws',()=>{const G=load(DIST,{preset:'player-roles',overrides:{defense:{redDecide:false}}});assert.equal(G.run('CFG.redDecide'),false);
  const r=play(1,{preset:'player-roles'});assert.equal(r.log.length,0);});

test('isolated draws: unrelated plan / rebound / tie-break / Math.random draws before the possession do not move any decision',()=>{
  for(const human of ['home','help'])for(const s of [1,5]){const a=play(s,{human});assert.ok(a.log.length>0,'decisions logged');for(const extra of [1,2,6,9])assert.equal(sig(play(s,{human,extra})),sig(a),`${human} seed ${s} +${extra} draws`);}});

test('every decision is logged with its stream, candidates, probabilities and one draw only when there is a real choice',()=>{
  for(const human of ['home','help']){const r=play(3,{human});assert.ok(r.plan.length>=1&&r.ball.length>=1,human+' both plays decide');
    for(const e of r.log){assert.ok(e.opts.some(o=>o.key===e.pick));assert.ok(Math.abs(e.opts.reduce((t,o)=>t+o.p,0)-1)<1e-6);assert.equal(e.draw!==null,e.opts.length>1&&e.mode==='weighted');}}});

test('Cut plan through the selector: a stay-home human leaves no cut (shows are chosen); a helping human leaves his man and a cut is chosen',()=>{
  const home=play(2,{human:'home'}),help=play(2,{human:'help'});
  assert.ok(home.plan.length&&home.plan.every(e=>e.ev==='show'),'covered: shows only '+JSON.stringify(home.plan.map(e=>e.ev)));
  const cut=help.plan.find(e=>e.ev==='cut');assert.ok(cut,'available: a cut read '+JSON.stringify(help.plan.map(e=>e.ev)));
  assert.ok(cut.opts.every(o=>/^cut/.test(o.key)),'cut if available: shows are not mixed in');});

test('deterministic best vs near-best seeded choice at the same matched read',()=>{
  const first=(r,ev)=>r.log.find(e=>e.ev===ev&&e.opts.length>1);
  // help: the shipped angle ask at #8's catch now runs first, so the matched read for both inputs is the stall at 3.75 s
  for(const [human,ev] of [['home','stall'],['help','stall']]){const best=[1,2,3,4,5,6,7,8].map(s=>first(play(s,{human,mode:'best'}),ev)),w=Array.from({length:16},(_,k)=>k+1).map(s=>first(play(s,{human}),ev));
    assert.ok(best.every(e=>e)&&w.every(e=>e),human+' read exists');
    assert.equal(new Set(best.map(e=>JSON.stringify(e.opts.map(o=>o.key)))).size,1,'matched candidates');assert.equal(new Set(best.map(e=>e.pick)).size,1,'best: one answer');
    const top=best[0].opts.reduce((a,b)=>b.v>a.v?b:a).key;assert.equal(best[0].pick,top);assert.ok(new Set(w.map(e=>e.pick)).size>=2,human+' weighted: seeds differ '+w.map(e=>e.pick));}
  // Cut plan read (human helping): in these normal starts only #12 is ever a legal mover, so both modes agree and nothing is drawn
  const cb=play(3,{human:'help',mode:'best'}).plan.find(e=>e.ev==='cut'),cw=play(3,{human:'help'}).plan.find(e=>e.ev==='cut');
  assert.deepEqual([cb.pick,cw.pick,cw.opts.length,cw.draw],['cut3','cut3',1,null]);});

test('bounded and legal: safe lanes only, at most one fallback reset, no pass ping-pong, every possession ends',()=>{
  for(const human of ['home','help'])for(const s of [1,2,3,4,5,6]){const r=play(s,{human}),safe=r.G.run('CFG.redLaneSafe');
    for(const p of r.passes.slice(1))assert.ok(p.lane>=safe,`${human}${s} lane ${p.lane}`);assert.ok(r.ball.filter(e=>e.pick==='reset').length<=1);
    assert.ok(r.passes.length<=1+r.G.run('CFG.redMaxSwings')+2,'bounded passes');assert.ok(r.end,'ends');}});
