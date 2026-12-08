// Hayden's 3v3 possession rules (preset 'possession-rules'): pass first after every check, only rim-hit defensive rebounds clear,
// rimless misses (airballs; future blocks) and steals are live turnovers with no clear. Make odds unchanged.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),P={preset:'possession-rules'};
const step=(G,s,dt=1/60)=>{for(let t=0;t<s;t+=dt)G.run(`update(${dt})`);};
const park=(G,pos)=>{G.run('for(let i=0;i<6;i++){g.p[i].x=i<3?30+i*12:380-(i-3)*12;g.p[i].y=372;}');for(const [i,[x,y]] of Object.entries(pos))G.run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);};
const S=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const live=(G,team)=>{G.run(`reset('game');${team?"lineup(1);":""}`);step(G,1.05);};          // through the check (tip or dead-ball lineup) to ball-in
const blueShot=(G,offset)=>G.run(`(()=>{g.shot={time:0,cls:'planted',mv:null,drift:0,pressOff:0};const q=windowFor(g.p[g.carry],'planted');g.shot.time=(q.center+${offset})*CFG.meterTime;simTS={t:null,scale:1};fire();return g.flight.make;})()`);
const redShot=G=>G.run(`(()=>{g.windup={t:0,need:0,corner:false};aiRelease();return g.flight.make;})()`);
const until=(G,cond,max=3)=>{for(let t=0;t<max;t+=1/60){if(G.run(cond))return true;G.run('update(1/60)');}return false;};

test('Blue receives the check: no dribble or shot until a teammate catches; the check toss does not count',()=>{const G=load(DIST,P);live(G,0);
  assert.equal(S(G,'[g.possession,g.ready,!!g.passFirst]').join(),'0,0,true');assert.equal(G.run('g.msg'),'Ball in · pass first');
  G.run('renderHud()');assert.equal(G.run('sb.disabled'),true);assert.equal(G.run('sb.textContent'),'Pass first');
  const before=S(G,'g.p[0]');G.ev('pointerdown',60,380);G.ev('pointermove',60,330);step(G,.5);G.ev('pointerup',0,0);assert.deepEqual(S(G,'[g.p[0].x,g.p[0].y]'),[before.x,before.y],'handler cannot dribble');
  G.run('sb.onpointerdown({pointerId:7,timeStamp:1})');assert.equal(G.run('g.shot'),null,'no shot');
  G.run('pick(1)');assert.equal(G.run('g.target'),1,'first tap aims (two-tap gesture unchanged)');assert.equal(G.run('g.flight'),null);G.run('pick(1)');assert.equal(G.run('g.flight.kind'),'pass');
  assert.ok(until(G,'!g.flight'));assert.equal(S(G,'[g.carry,!!g.passFirst,g.possession]').join(),'1,false,0');G.run('renderHud()');assert.equal(G.run('sb.disabled'),false,'shot allowed after the catch');
  const p1=S(G,'g.p[1]');G.ev('pointerdown',60,380);G.ev('pointermove',60,330);step(G,.3);G.ev('pointerup',0,0);assert.notDeepEqual(S(G,'[g.p[1].x,g.p[1].y]'),[p1.x,p1.y],'new handler can move');});
test('Red (CPU) receives the check: stands, makes the first pass, never shoots before a teammate catches',()=>{const G=load(DIST,P);live(G,1);
  assert.equal(S(G,'[g.possession,!!g.passFirst]').join(),'1,true');assert.equal(G.run('g.msg'),'Ball in · Red must pass first');const c0=S(G,'[g.carry,g.p[g.carry].x,g.p[g.carry].y]');
  let shotOrWindup=false,passed=false;for(let t=0;t<2;t+=1/60){G.run('update(1/60)');if(G.run('!!g.windup||(g.flight&&g.flight.kind==="shot")')&&G.run('!!g.passFirst'))shotOrWindup=true;if(G.run('g.flight&&g.flight.kind==="pass"')){passed=true;break;}
    if(G.run('!!g.passFirst'))assert.deepEqual(S(G,'[g.carry,g.p[g.carry].x,g.p[g.carry].y]'),c0,'Red handler does not move while gated');}
  assert.ok(passed,'Red made the first pass');assert.ok(!shotOrWindup);assert.equal(G.run('g.msg'),'Red makes the first pass');
  assert.ok(until(G,'!g.flight||g.possession===0'));if(G.run('g.possession===1'))assert.equal(G.run('!!g.passFirst'),false,'gate opens on the catch');});
test('Gate returns after every dead-ball check (make / violation), both teams; not in the 1v1 drill',()=>{const G=load(DIST,P);live(G,0);
  G.run("next('test',1)");step(G,CFG_wait(G)+1.05);assert.equal(S(G,'[g.possession,!!g.passFirst]').join(),'1,true');
  G.run("next('test',0)");step(G,CFG_wait(G)+1.05);assert.equal(S(G,'[g.possession,!!g.passFirst]').join(),'0,true');
  const D=load(DIST,P);D.run("reset('drill')");step(D,1.05);assert.equal(D.run('!!g.passFirst'),false,'drill unchanged');});
function CFG_wait(G){return G.run('CFG.deadBallPause');}
test('Intercepted first pass = live turnover: no stuck gate, no clear, no new check (both teams)',()=>{
  const G=load(DIST,P);live(G,0);park(G,{0:[205,285],1:[80,170],3:[150,230]});G.run('pick(1);pick(1)');G.run('g.p[3].x=150;g.p[3].y=230');
  assert.ok(until(G,'g.possession===1'));assert.equal(S(G,'[!!g.passFirst,g.mustClear,g.wait,g.ready,g.carry]').join(),'false,false,0,0,3');
  const R=load(DIST,P);live(R,1);park(R,{3:[205,285],4:[80,170],0:[150,230]});R.run('g.think=CFG.passFirstAiDelay;g.control=1');R.run('pass(4)');
  assert.ok(until(R,'g.possession===0'));assert.equal(S(R,'[!!R0(),g.mustClear,g.wait,g.ready,g.carry]'.replace('R0()','g.passFirst')).join(),'false,false,0,0,0');});
test('Rim-hit miss: defensive board inside the arc must clear (both teams); offensive board does not',()=>{
  const run=(shooter,pos,shot)=>{const G=load(DIST,P);live(G,shooter);G.run('g.passFirst=false');park(G,pos);const make=shot(G);assert.equal(make,false);assert.equal(G.run('g.flight.miss'),'rim');
    assert.ok(until(G,'!g.flight||g.flight.kind==="reb"'));assert.ok(until(G,'!g.flight'));return S(G,'[g.possession,g.mustClear,g.carry]');};
  // Blue misses (late, inside rim range) from 115u: short board lands 40u off the rim
  assert.deepEqual(run(0,{0:[205,180],3:[205,118]},G=>blueShot(G,.25)),[1,true,3],'Red DReb inside arc: clear');
  assert.deepEqual(run(0,{0:[205,180],1:[205,118]},G=>blueShot(G,.25)),[0,false,1],'Blue OReb: no clear');
  // Red misses contested from 115u
  assert.deepEqual(run(1,{3:[205,180],0:[205,118],1:[215,160]},redShot),[0,true,0],'Blue DReb inside arc: clear');
  assert.deepEqual(run(1,{3:[205,180],4:[205,118],1:[215,160]},redShot),[1,false,4],'Red OReb: no clear');});
test('Already cleared: a defensive rim board caught beyond the arc needs no clear (both teams)',()=>{
  // shot from 330u straight up: long miss lands 130u past... toward the shooter side (y = 65+130); the only nearby defender stands at 180u, outside the arc
  const G=load(DIST,P);live(G,0);G.run('g.passFirst=false');park(G,{0:[205,395],3:[205,245]});G.run('g.p[0].y=376');blueShot(G,.25);assert.equal(G.run('g.flight.miss'),'rim');
  assert.ok(until(G,'!g.flight||g.flight.kind==="reb"'));assert.equal(G.run('g.flight.to'),3);assert.ok(until(G,'!g.flight'));
  assert.deepEqual(S(G,'[g.possession,g.mustClear,Math.round(Math.hypot(g.p[3].x-h.x,g.p[3].y-h.y))>174]'),[1,false,true]);
  const R=load(DIST,P);live(R,1);R.run('g.passFirst=false');park(R,{3:[205,295],0:[205,245],1:[260,250]});redShot(R);assert.equal(R.run('g.flight.miss'),'rim');
  assert.ok(until(R,'!g.flight||g.flight.kind==="reb"'));assert.equal(R.run('g.flight.to'),0);assert.ok(until(R,'!g.flight'));assert.deepEqual(S(R,'[g.possession,g.mustClear]'),[0,false]);});
test('Rimless miss (airball): never at the rim; other team = live turnover (no clear, no rating/box-out); same team keeps it + shot clock',()=>{
  // Blue airball (very early release) from 150u: Red 3 nearest to where it comes down
  const G=load(DIST,P);live(G,0);G.run('g.passFirst=false;rebLog=null;g.clock=9');park(G,{0:[205,215],3:[205,100],1:[205,150]});G.run('g.p[1].x=300');
  assert.equal(blueShot(G,-.6),false);assert.equal(S(G,'[g.flight.miss,/^Airball/.test(g.flight.why)]').join(),'airball,true');
  let minRim=1e9;for(let t=0;t<1;t+=1/60){if(!(g_isShot(G)))break;minRim=Math.min(minRim,G.run('Math.hypot(g.flight.x-h.x,g.flight.y-h.y)'));G.run('update(1/60)');}
  assert.ok(minRim>11+5.7,'2D: ball never overlaps the rim circle (min '+minRim.toFixed(1)+')');
  assert.ok(until(G,'!g.flight'));assert.deepEqual(S(G,'[g.possession,g.carry,g.mustClear,rebLog,g.clock]'),[1,3,false,null,14],'turnover, no clear, no rebound rating, new possession clock');
  // same-team recovery: Blue 1 nearest -> Blue keeps it, no clear, shot clock keeps running
  const B=load(DIST,P);live(B,0);B.run('g.passFirst=false;g.clock=9');park(B,{0:[205,215],1:[205,100]});blueShot(B,-.6);assert.ok(until(B,'!g.flight'));
  const k=S(B,'[g.possession,g.carry,g.mustClear,g.clock]');assert.deepEqual(k.slice(0,3),[0,1,false]);assert.ok(k[3]<9,'clock not reset');
  // Red airball (far beyond his range) -> Blue recovers, no clear
  const R=load(DIST,P);live(R,1);R.run('g.passFirst=false');park(R,{3:[205,65+300],0:[205,120]});assert.equal(redShot(R),false);assert.equal(R.run('g.flight.miss'),'airball');
  assert.ok(until(R,'!g.flight'));assert.deepEqual(S(R,'[g.possession,g.carry,g.mustClear]'),[0,0,false]);});
test('Airball path clears the rim from every angle and range (2D sim path)',()=>{const G=load(DIST,P);let worst=1e9;
  for(let a=0;a<=180;a+=15)for(const r of [60,120,180,240,300]){G.run(`reset('game');update(.5);update(.6);g.passFirst=false;for(let i=1;i<6;i++){g.p[i].x=395;g.p[i].y=385;}`);
    const x=205+Math.cos(a*Math.PI/180)*r,y=65+Math.sin(a*Math.PI/180)*r;if(x<19||x>391||y>376)continue;G.run(`g.p[0].x=${x};g.p[0].y=${y}`);blueShot(G,-.6);
    for(let t=0;t<1&&g_isShot(G);t+=1/60){worst=Math.min(worst,G.run('Math.hypot(g.flight.x-h.x,g.flight.y-h.y)'));G.run('update(1/60)');}}
  assert.ok(worst>11+5.7,'closest approach '+worst.toFixed(1));});
function g_isShot(G){return G.run('!!g.flight&&g.flight.kind==="shot"');}
test('Ordinary live steals need no clear (both teams)',()=>{
  const G=load(DIST,P);live(G,0);G.run('g.passFirst=false');park(G,{0:[205,285],1:[80,170],3:[150,230]});G.run('pass(1)');G.run('g.p[3].x=150;g.p[3].y=230');assert.ok(until(G,'g.possession===1'));assert.equal(G.run('g.mustClear'),false);
  const R=load(DIST,P);live(R,1);R.run('g.passFirst=false');park(R,{3:[205,285],4:[80,170],0:[150,230]});R.run('pass(4)');assert.ok(until(R,'g.possession===0'));assert.equal(R.run('g.mustClear'),false);
  const V=load(DIST,{preset:'v0.17'});V.run("reset('game');update(.5);update(.6)");park(V,{0:[205,285],1:[80,170],3:[150,230]});V.run('pass(1)');assert.ok(until(V,'g.possession===1'));assert.equal(V.run('g.mustClear'),true,'v0.17 preset unchanged: steals inside the arc clear');});
test('Make odds unchanged: same make/miss for every release and spot, Blue and Red, rules on vs off',()=>{const A=load(DIST,{preset:'v0.17'}),B=load(DIST,P);let n=0;
  for(const G of [A,B]){G.run("reset('game');update(.5);update(.6);g.passFirst=false");}
  for(let x=40;x<=370;x+=55)for(let y=80;y<=360;y+=40)for(const off of [-.6,-.3,-.12,-.05,0,.04,.09,.2,.4])for(const d of [null,30]){
    const setup=`for(let i=1;i<6;i++){g.p[i].x=395;g.p[i].y=385;}g.possession=0;g.carry=0;g.p[0].x=${x};g.p[0].y=${y};${d?`g.p[3].x=${x};g.p[3].y=${y-d};`:''}g.flight=null;`;
    const a=A.run(setup+'0')||blueShot(A,off),b=B.run(setup+'0')||blueShot(B,off);assert.equal(b,a,`blue ${x},${y},${off}`);
    const ra=A.run(setup.replace('g.possession=0;g.carry=0;','g.possession=1;g.carry=3;').replace(/g\.p\[0\]/g,'g.p[3]').replace(/g\.p\[3\]\.x=(\d+);g\.p\[3\]\.y=(\d+)-?\d*;/, '')+'0')||redShot(A);
    const rb=B.run(setup.replace('g.possession=0;g.carry=0;','g.possession=1;g.carry=3;').replace(/g\.p\[0\]/g,'g.p[3]').replace(/g\.p\[3\]\.x=(\d+);g\.p\[3\]\.y=(\d+)-?\d*;/, '')+'0')||redShot(B);assert.equal(rb,ra);n++;}
  assert.ok(n>300);});
