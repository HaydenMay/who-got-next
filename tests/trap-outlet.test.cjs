// Trap outlet (rebounds.trapOutlet, on in preset player-roles). Everything runs through the real loop: a real Red possession -> forced miss at
// release (test fixture, as outlet-cut.test.cjs) -> real rebound -> Blue defensive board -> the human holds the fixed stick (real pointer events)
// until Red cuts him off. Passes use real pick() taps 0.25 s apart. Before/after = the same seeded run with trapOutlet off/on.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),C={x:70,y:520};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const LANE=i=>`Math.min(...[3,4,5].filter(j=>!g.p[j].off).map(j=>segDist(g.p[j],g.p[g.carry],g.p[${i}],CFG.passSpeed*CFG.stealGrace)))`;
function board({seed=1,red='mixed',turn=0,preset='player-roles',trap}={}){
  const G=load(DIST,{preset,overrides:trap===undefined?undefined:{rebounds:{trapOutlet:trap}}});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);}
    stickEl.getBoundingClientRect=()=>({left:${C.x},top:${C.y},width:0,height:0});setDecSeed(${seed});applyLineups('${red}');reset('game');rebRandom=()=>0.999;lineup(1);g.turn=${turn};
    const _rel=aiRelease;aiRelease=()=>{_rel();g.flight.make=false;classifyMiss(g.flight,false);}`);
  for(let k=0;k<900&&!G.run('g.possession===0&&!g.flight');k++)G.run('update(1/60)');assert.ok(G.run('g.possession===0&&!g.flight'),'Blue board');return G;}
// The human waits `wait` frames, then holds the stick toward d/32 of a turn until Red picks him up, then lets go. Returns the pickup frame.
function cutOff(G,d,wait=0){for(let q=0;q<wait;q++)G.run('update(1/60)');const a=d*Math.PI/16;G.ev('pointerdown',C.x,C.y,1);
  for(let k=0;k<240;k++){G.ev('pointermove',C.x+Math.cos(a)*60,C.y+Math.sin(a)*60,1);G.run('update(1/60)');if(G.run('g.pickedUp')){G.ev('pointerup',C.x,C.y,1);return k;}}
  assert.fail('no pickup');}
const step=(G,n=1)=>{for(let k=0;k<n;k++)G.run('update(1/60)');};
function throwTo(G,i){G.run(`pick(${i})`);step(G,15);G.run(`pick(${i})`);for(let k=0;k<120&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)step(G);
  return G.run(`g.possession===0&&g.carry===${i}`)?'caught':G.run('g.possession===1')?'stolen':'other';}
// frames until any teammate's lane is >= outletLaneMin (the planner's own clear line), or -1
function untilOpen(G,max=300){for(let k=0;k<max;k++){if(J(G,`[0,1,2].some(i=>i!==g.carry&&!g.p[i].off&&${LANE('i')}>=CFG.outletLaneMin)`))return k;if(G.run('g.possession!==0'))return -1;step(G);}return -1;}

test('off by default: baseline presets and drills never start a trap show',()=>{
  for(const preset of ['possession-rules','v0.17'])assert.equal(load(DIST,{preset}).run('CFG.trapOutlet'),false,preset);
  assert.equal(load(DIST,{preset:'player-roles'}).run('CFG.trapOutlet'),true);
  const G=load(DIST,{preset:'player-roles'});G.run("reset('drill')");step(G,240);assert.equal(G.run('g.trap||null'),null,'drill');});

// Repro: seed 1, Shooters, turn 0, the rebounder waits 0.75 s then holds the stick down-left (d27/32). Red cuts him off at once.
test('trapped rebound: before = no lane opens for 5 s; after = one teammate shows to a reachable angle, the other keeps spacing, the outlet is caught',()=>{
  const B=board({seed:1,red:'shooters',trap:false});cutOff(B,27,45);assert.equal(untilOpen(B),-1,'before: no safe outlet at all');
  const G=board({seed:1,red:'shooters'});const reb=G.run('g.carry');cutOff(G,27,45);
  for(let k=0;k<60&&!G.run('!!(g.trap&&g.trap.show)');k++)step(G);const S=J(G,'g.trap.show'),other=[0,1,2].find(i=>i!==reb&&i!==S.i);
  assert.ok(S&&S.i!==reb&&G.run('g.control')===reb,'one AI teammate shows; the human still controls the rebounder');
  assert.ok(J(G,`dist(g.p[${S.i}],g.trap.show)`)<=G.run('CFG.outletSpeed*CFG.outletTime')+1,'reachable');
  const o0=J(G,`[g.p[${other}].x,g.p[${other}].y]`),rb0=J(G,`[g.p[${reb}].x,g.p[${reb}].y]`);
  const k=untilOpen(G,90);assert.ok(k>=0,'a safe lane appears during the show');
  assert.equal(J(G,'g.trap.show.i'),S.i,'same mate the whole show (no role switching)');
  assert.ok(J(G,`dist(g.p[${other}],g.trap.show)`)>=G.run('CFG.outletSpacing')-1,'the other mate stays spaced away from the show spot');
  assert.ok(J(G,`dist(g.p[${other}],{x:${o0[0]},y:${o0[1]}})`)<J(G,`dist(g.p[${S.i}],{x:${S.x},y:${S.y}})`)+60,'the other mate is not chasing the angle');
  assert.deepEqual(J(G,`[g.p[${reb}].x,g.p[${reb}].y]`),rb0,'the human rebounder is never moved');
  assert.equal(G.run('g.flight'),null,'no auto-pass');
  assert.equal(throwTo(G,S.i),'caught','the human throws it and it is caught');assert.equal(G.run('g.trap'),null,'a pass ends the trap');});

// Seed 4, Mixed, turn 0, d12/32 at once: the first angle (mate 0) closes, a follow-up angle (mate 2) comes after the cooldown. Two at most.
test('follow-up: deliberate second angle after the cooldown, never more than trapMaxShows, no per-frame switching',()=>{
  const G=board({seed:4,red:'mixed'});cutOff(G,12);const ev=[];let last=null,switches=0;
  for(let k=0;k<420&&G.run('g.possession===0');k++){step(G);const s=G.run('g.trap&&g.trap.show?g.trap.show.i:-1');if(s!==last){ev.push([s,k]);last=s;switches++;}}
  const shows=ev.filter(e=>e[0]>=0);assert.equal(shows.length,G.run('CFG.trapMaxShows'),'exactly the allowance: '+JSON.stringify(ev));
  assert.notEqual(shows[0][0],shows[1][0],'the follow-up is a different angle (the other teammate here)');
  const end1=ev.find(e=>e[0]<0&&e[1]>shows[0][1]);assert.ok((shows[1][1]-end1[1])/60>=G.run('CFG.trapCooldown')-.02,'waits the cooldown');
  assert.ok(switches<=6,'a handful of state changes over 7 s, not constant movement');assert.equal(G.run('g.trap.n'),2);});

test('defense can cover it: a throw into the first angle as its lane closes is stolen; a fully covered trap moves nobody',()=>{
  const G=board({seed:4,red:'mixed'});cutOff(G,12);assert.ok(untilOpen(G)>=0);assert.equal(throwTo(G,0),'stolen','the guard recovers: steals unchanged');
  // seed 1, Shooters, d13/32 at once: every reachable angle stays covered -> no show, every player where the baseline has him
  const A=board({seed:1,red:'shooters',trap:false}),B=board({seed:1,red:'shooters'});cutOff(A,13);cutOff(B,13);
  for(let k=0;k<240;k++){step(A);step(B);assert.equal(B.run('!!(g.trap&&g.trap.show)'),false);}
  assert.deepEqual(J(B,'g.p.map(p=>[p.x,p.y])'),J(A,'g.p.map(p=>[p.x,p.y])'),'identical to trapOutlet off');assert.equal(untilOpen(B),-1,'still covered');});

test('normal dribbling (no pickup) never moves anyone differently: identical to trapOutlet off, frame by frame',()=>{
  const run=trap=>{const G=board({seed:1,red:'shooters',trap});G.ev('pointerdown',C.x,C.y,1);const out=[];
    for(let k=0;k<300;k++){const a=[8,6,10,8,4,12][Math.floor(k/50)]*Math.PI/16;G.ev('pointermove',C.x+Math.cos(a)*60,C.y+Math.sin(a)*60,1);step(G);
      assert.equal(G.run('g.pickedUp'),false,'never cut off on this path');if(trap)assert.equal(G.run('!!(g.trap&&g.trap.show)'),false);out.push(G.run('g.p.map(p=>p.x.toFixed(3)+","+p.y.toFixed(3)).join(" ")'));}return out;};
  assert.deepEqual(run(true),run(false));});

test('a new possession resets it: a flip clears the trap; the next Blue board starts a fresh allowance',()=>{
  const G=board({seed:4,red:'mixed'});cutOff(G,12);step(G,420);assert.equal(G.run('g.trap&&g.trap.n'),2,'allowance used');
  G.run("liveFlip(1,3,'test')");assert.equal(G.run('g.trap'),null,'possession change clears it');
  for(let k=0;k<900&&!G.run('g.possession===0&&!g.flight');k++)step(G);assert.ok(G.run('g.possession===0'),'next Blue board (real Red possession, forced miss)');
  assert.deepEqual(J(G,'[g.trap.reb===g.carry,g.trap.n,g.trap.show]'),[true,0,null],'fresh trap state for the new rebounder');});
