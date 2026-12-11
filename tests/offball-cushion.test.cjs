// Off-ball cushion (defense.offBallCushion, on in preset player-roles): both teams' AI off-ball defenders on the plain deny path sag off by ball
// distance, tighten near the rim / on in-range shooters / when the ball is deeper than their man, and close on a pass thrown to their man.
// Real loop: seeded games, Blue ball driven by the fixed stick (real pointer events) and real pick() taps; Red ball is Red's own AI.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),C={x:70,y:520};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
function game({seed=1,red='mixed',team=0,on=true,plan}={}){const G=load(DIST,{preset:'player-roles',overrides:{defense:{offBallCushion:on}}});
  G.run(`{const mk=k=>{let x=((7*1103515245+k*12345+${seed}*977)%2147483647)||1;return ()=>(x=x*48271%2147483647)/2147483647;};planRandom=mk(1);redRandom=mk(2);rebRandom=mk(3);}
    stickEl.getBoundingClientRect=()=>({left:${C.x},top:${C.y},width:0,height:0});setDecSeed(${seed});${plan?`setGamePlan(${JSON.stringify(plan)});`:''}applyLineups('${red}');reset('game');lineup(${team});0`);return G;}
const step=(G,n=1)=>{for(let k=0;k<n;k++)G.run('update(1/60)');};
// Blue ball: the human dribbles with the stick (direction changes every 40 frames) and swings the ball with real taps every 100 frames
function bluePossession(G,frames,each){G.ev('pointerdown',C.x,C.y,1);
  for(let k=0;k<frames&&G.run('g.possession===0');k++){const a=[0,4,8,12,6,10,2,14][Math.floor(k/40)%8]*Math.PI/8;G.ev('pointermove',C.x+Math.cos(a)*45,C.y+Math.sin(a)*45,1);
    if(k%100===60&&!G.run('g.flight')&&!G.run('g.ready')){const t=G.run(`[0,1,2].filter(i=>i!==g.carry)[${Math.floor(k/100)%2}]`);G.run(`pick(${t})`);step(G,15);G.run(`pick(${t})`);}
    step(G);if(each)each(k);}}
// AI off-ball defenders on the plain deny path this frame: [defender, man]
const PLAIN=`(()=>{const T=g.possession,D=1-T,a=g.p[g.carry],out=[];for(let i=0;i<3;i++){const oi=T*3+i,di=D*3+i,o=g.p[oi];if(o.off||oi===g.carry||(D===0&&i===g.control))continue;
  if(g.rh&&g.rh.helper===di||CFG.gamePlans&&planStay(o)||dist(a,h)<CFG.nailRange||g.rx&&g.rx[di]&&g.rx[di].t>0||g.flight)continue;out.push([di,oi]);}return out;})()`;

test('off by default: baseline presets keep the fixed deny gap; player-roles turns the cushion on',()=>{
  for(const preset of ['possession-rules','v0.17','mobile-input-playtest'])assert.equal(load(DIST,{preset}).run('CFG.offBallCushion'),false,preset);
  assert.equal(load(DIST,{preset:'player-roles'}).run('CFG.offBallCushion'),true);});

test('hip-hugging before, cushion after: Red off-ball defenders with the ball away from their man (matched Blue possessions)',()=>{
  const gaps=on=>{const all=[];for(const seed of [1,2,3]){const G=game({seed,on});bluePossession(G,600,()=>{for(const [d,o] of J(G,PLAIN)){const bd=J(G,`dist(g.p[${o}],g.p[g.carry])`);if(bd>170)all.push(J(G,`dist(g.p[${d}],g.p[${o}])`));}});}
    return all.reduce((s,x)=>s+x,0)/all.length;};
  const before=gaps(false),after=gaps(true),deny=load(DIST,{preset:'player-roles'}).run('CFG.denyGap');
  assert.ok(before<=deny+2,`before: hugging at about denyGap (${before.toFixed(1)} vs ${deny})`);assert.ok(after>=before+5,`after: real cushion (${before.toFixed(1)} -> ${after.toFixed(1)})`);});

test('both colors, mirrored: the same geometry gives the same cushion for a Blue AI defender and a Red defender, and mirrors left/right',()=>{
  const spot=(team,flip)=>{const G=game({team});const X=x=>flip?410-x:x;
    G.run(`g.ready=0;g.passFirst=false;g.carry=${team*3};g.control=${team===0?0:1};const P=[[${X(205)},250],[${X(60)},150],[${X(350)},140]];for(let i=0;i<3;i++){g.p[${team*3}+i].x=P[i][0];g.p[${team*3}+i].y=P[i][1];}`);
    const s=J(G,`offBallSpot(g.p[${team*3+1}],${team*3+1})`);return [flip?410-s.x:s.x,s.y,J(G,`dist(offBallSpot(g.p[${team*3+1}],${team*3+1}),g.p[${team*3+1}])`)];};
  const b=spot(0,false),r=spot(1,false),bm=spot(0,true),rm=spot(1,true);
  for(const [x,y] of [[b,bm],[r,rm]])for(let k=0;k<2;k++)assert.ok(Math.abs(x[k]-y[k])<1e-6,'mirror');
  assert.ok(b[2]>J(game(),'CFG.denyGap')+5&&r[2]>J(game(),'CFG.denyGap')+5,`cushion for both (${b[2].toFixed(1)}, ${r[2].toFixed(1)})`);});
// (Ratings differ by roster, so the two colors' gaps are each checked against denyGap rather than for equality.)

test('danger tightens: near the rim, an in-range shooter beyond the arc, or the ball deeper than his man -> back toward denyGap',()=>{
  const G=game({team:0});G.run(`g.ready=0;g.passFirst=false;g.carry=0;g.p[0].x=205;g.p[0].y=260;`);const deny=G.run('CFG.denyGap');
  const gap=(x,y,bx=205,by=260)=>{G.run(`g.p[0].x=${bx};g.p[0].y=${by};g.p[1].x=${x};g.p[1].y=${y};`);return J(G,'dist(offBallSpot(g.p[1],1),g.p[1])');};
  const wing=gap(70,150),rim=gap(150,110),deep=gap(70,150,205,120),shooter=gap(40,175);   // #3 (Blue 1) is the Shooter: in range out to the corner
  assert.ok(wing>deny+15,'inside the arc, ball up top: cushion '+wing.toFixed(1));assert.ok(rim<deny+1,'man near the rim: deny '+rim.toFixed(1));
  assert.ok(deep<deny+1,'ball deeper than his man: deny the kick-out '+deep.toFixed(1));assert.ok(G.run('aiShotRead(1).inRange')&&shooter<wing-10,'in-range shooter beyond the arc: tighter '+shooter.toFixed(1));});

// Players hold while the ball is in the air; the close-out happens on the catch, by the normal on-ball defense. Matched swing to Blue #11 (Stopper).
test('closeout on the catch: more room at the catch with the cushion, closed back to the same contest within 0.5 s, at on-ball speed',()=>{
  const run=on=>{const G=game({seed:1,team:0,on});step(G,120);const g0=J(G,'dist(g.p[5],g.p[2])');G.run('pick(2)');step(G,15);G.run('pick(2)');
    for(let k=0;k<90&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)step(G);assert.equal(G.run('g.carry'),2,'caught');const c=[G.run('contestOf(g.p[2])')];
    let prev=J(G,'[g.p[5].x,g.p[5].y]'),fast=0;const cap=G.run('CFG.onBallSpeed*defSpeed(5)/60')+1e-6;
    for(let k=1;k<=30;k++){step(G);const p=J(G,'[g.p[5].x,g.p[5].y]');fast=Math.max(fast,Math.hypot(p[0]-prev[0],p[1]-prev[1])-cap);prev=p;if(k===15||k===30)c.push(G.run('contestOf(g.p[2])'));}
    return {g0,c,fast};};
  const a=run(false),b=run(true),deny=load(DIST,{preset:'player-roles'}).run('CFG.denyGap');
  assert.ok(a.g0<=deny+2&&b.g0>deny+10,`gap before the pass: hug ${a.g0.toFixed(1)} vs cushion ${b.g0.toFixed(1)}`);
  assert.ok(b.c[0]<a.c[0],`the catch has more room with the cushion (${b.c[0].toFixed(2)} vs ${a.c[0].toFixed(2)})`);
  assert.ok(b.c[2]>=a.c[2]-.05,`closed out by 0.5 s (${b.c[2].toFixed(2)} vs ${a.c[2].toFixed(2)})`);assert.ok(b.fast<=0&&a.fast<=0,'never faster than on-ball speed');});

test('on-ball pressure and the human are untouched: the first live frame is identical with the cushion on or off',()=>{
  for(const team of [0,1]){const A=game({team,on:false}),B=game({team,on:true});for(const G of [A,B])G.run('g.ready=0;g.passFirst=false');step(A);step(B);
    const on=team===0?3:0,ctl=A.run('g.control');for(const i of [on,ctl])assert.deepEqual(J(B,`[g.p[${i}].x,g.p[${i}].y]`),J(A,`[g.p[${i}].x,g.p[${i}].y]`),`team ${team} player ${i}`);}});

test('no constant jitter: off-ball Red defenders rarely flip direction within 0.2 s (matched Blue possessions, on vs off)',()=>{
  const flips=on=>{let n=0;for(const seed of [1,2,3]){const G=game({seed,on});const pv={},vv={},last={};let f=0;bluePossession(G,600,()=>{f++;for(const d of [3,4,5]){if(d===G.run('g.carry')+3)continue;const p=J(G,`[g.p[${d}].x,g.p[${d}].y]`);
      if(pv[d]){const v=[p[0]-pv[d][0],p[1]-pv[d][1]],w=vv[d];if(w&&Math.hypot(...v)>.3&&Math.hypot(...w)>.3&&(v[0]*w[0]+v[1]*w[1])/(Math.hypot(...v)*Math.hypot(...w))<-.5){if(last[d]!=null&&f-last[d]<12)n++;last[d]=f;}vv[d]=v;}pv[d]=p;}});}return n;};
  const off=flips(false),on=flips(true);assert.ok(on<=off+3,`rapid flips on ${on} vs off ${off}`);});

test('No Threes keeps its stay-home on perimeter shooters (planNoThreeGap), unchanged by the cushion',()=>{
  const stay=on=>{const G=game({seed:2,red:'shooters',team:1,on,plan:{offense:'space',defense:'no-threes'}});const g=[];
    for(let k=0;k<600&&G.run('g.possession===1');k++){step(G);for(const i of [0,1,2]){if(i===G.run('g.control')||i===G.run('g.carry')-3)continue;if(G.run(`planStay(g.p[${i+3}])`))g.push(J(G,`dist(g.p[${i}],g.p[${i+3}])`));}}return g;};
  const a=stay(false),b=stay(true),avg=x=>x.reduce((s,y)=>s+y,0)/x.length;assert.ok(a.length>30&&b.length>30,'stay-home frames happen');
  assert.ok(Math.abs(avg(a)-avg(b))<4,`stay-home gap ${avg(a).toFixed(1)} vs ${avg(b).toFixed(1)}`);assert.ok(avg(b)<J(load(DIST,{preset:'player-roles'}),'CFG.denyGap'),'tighter than the plain deny');});
