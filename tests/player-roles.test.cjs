// EXPERIMENTAL player roles (preset 'player-roles'). Small deterministic cases through the real build. Blue: 0 Average (three 60),
// 1 Shooter (90), 2 Stopper (35). Red lineup chosen per case (Mixed = Shooter / Stretch big / Stopper). 'current' = the shipped rules.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load:loadAny}=require('./harness.cjs');
// Pinned: Red's hidden plan (redPlans, random No Threes / plan reads) is not under test here; Red keeps the baseline rules.
const load=(f,o={})=>loadAny(f,{...o,overrides:{...(o.overrides||{}),defense:{redPlans:false,...((o.overrides||{}).defense||{})}}});
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const game=(preset='player-roles',red,overrides)=>{const G=load(DIST,{preset,overrides});if(red)G.run(`applyLineups('${red}')`);G.run("reset('game');for(let i=0;i<70;i++)update(1/60);g.passFirst=false;g.clock=99");return G;};
const park=(G,pos)=>{G.run('for(let i=0;i<6;i++){g.p[i].x=i<3?30+i*12:380-(i-3)*12;g.p[i].y=372;}');for(const [i,[x,y]] of Object.entries(pos))G.run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);};
// Blue shot by player i from (205, 65+range), optional Red defender 25u in front (defense 55); release at center + offset ms
function shot(G,i,range,contested,offMs){G.run(`g.possession=0;g.carry=${i};g.control=${i};g.flight=null;g.shot=null;g.pickedUp=false;ROSTER[3].ratings&&(ROSTER[3].ratings.defense=55)`);
  park(G,{[i]:[205,65+range],...(contested?{3:[205,65+range-25]}:{})});
  return JSON.parse(G.run(`(()=>{const q=windowFor(g.p[${i}],'planted');g.shot={time:q.center*CFG.meterTime+${offMs}/1000,cls:'planted',mv:null,drift:0,pressOff:0};simTS={t:null,scale:1};fire();return JSON.stringify({ms:+(2*q.width*CFG.meterTime*1000).toFixed(1),make:g.flight.make});})()`));}
const OFFS=[0,40,60,90];
function row(G,i,range,contested){const r=OFFS.map(o=>shot(G,i,range,contested,o));return {ms:r[0].ms,makes:r.map(x=>x.make?'✓':'·').join('')};}
const T={};
test('matched shots: same spot, same release timing; specialist gets approved open trim, average and poor tighter, contests hurt more',()=>{
  const cur=game('possession-rules'),R=game();
  for(const range of [130,225])for(const con of [false,true]){const k=`${range}u ${con?'contested':'open'}`;
    T[k]={current:row(cur,0,range,con),specialist:row(R,1,range,con),average:row(R,0,range,con),poor:row(R,2,range,con)};}
  console.log('\n  release offsets from green center (ms): '+OFFS.join(' / ')+'  (✓ make, · miss) — window = total green ms');
  for(const [k,v] of Object.entries(T))console.log('  '+k.padEnd(15)+Object.entries(v).map(([n,r])=>`${n} ${r.ms}ms ${r.makes}`).join(' | '));
  for(const range of [130,225]){const o=T[`${range}u open`],c=T[`${range}u contested`];
    assert.ok(Math.abs(o.specialist.ms-o.current.ms*(1-R.run('CFG.openJumperTrim')))<0.6,'specialist open reflects approved trim');
    assert.ok(o.average.ms<o.specialist.ms*0.75&&o.poor.ms<o.average.ms*0.75,'average and poor noticeably tighter');
    assert.ok(c.specialist.ms/o.specialist.ms<c.current.ms/o.current.ms,'contest costs more than today');
    for(const r of [o.current,o.specialist,o.average,o.poor,c.current,c.specialist,c.average,c.poor])assert.equal(r.makes[0],'✓','a centered release always goes in (no coin flip)');}
  assert.deepEqual(row(R,0,225,true),T['225u contested'].average,'deterministic');});
test('Red shooter punishes open looks; average and stopper cannot from the same deep spot; a closeout takes it away',()=>{
  const read=(red,i,pos)=>{const G=game('player-roles',red);G.run('g.possession=1;g.carry='+i+';g.flight=null');park(G,{[i]:[205,65+230],...pos});return JSON.parse(G.run(`(()=>{g.windup={t:0,need:0,corner:false};aiRelease();return JSON.stringify({make:g.flight.make,miss:g.flight.miss||null});})()`));};
  const open={0:[380,100]};
  assert.equal(read('mixed',3,open).make,true,'shooter open at 230u: makes');
  assert.equal(read('average',3,open).make,false,'average open at 230u: out of range');
  assert.equal(read('mixed',5,open).make,false,'stopper open at 230u: misses');
  assert.equal(read('mixed',3,{0:[205,65+230-30]}).make,false,'closeout to 30u: shooter misses');});
test('shooter relocates to space; stretch big pulls his defender out; stopper with the ball kicks it to a shooter',()=>{
  const G=game('player-roles','mixed');G.run('liveFlip(1,3,"t");g.mustClear=false;g.think=0;g.pressureDone=true');
  const near=i=>G.run(`Math.min(...[0,1,2].map(j=>dist(g.p[j],g.p[${i}])))`);   // Red 4 (index 4) is the stretch big, index 3 has the ball
  G.run('ROSTER[4].role="shooter"');const before=(G.run('g.p[1].x=g.p[4].x;g.p[1].y=g.p[4].y+5'),near(4));for(let k=0;k<90;k++)G.run('g.think=0;update(1/60)');const after=near(4);
  assert.ok(after>before+25,`shooter found space: nearest Blue ${before.toFixed(0)} -> ${after.toFixed(0)}`);
  const def=red=>{const H=game('player-roles',red);H.run('liveFlip(1,3,"t");g.mustClear=false;g.pressureDone=true');for(let k=0;k<150;k++)H.run('g.think=0;g.p[3].x=205;g.p[3].y=290;update(1/60)');return H.run('dist(g.p[1],h)');};   // handler held at the top: defenders play their men
  const pulled=def('bigs'),base=def('average');assert.ok(pulled>base+15,`Blue defender on the stretch big ${pulled.toFixed(0)}u from the rim vs ${base.toFixed(0)}u on an average wing`);
  const S=game('player-roles','mixed',{defense:{redReads:false}});S.run('liveFlip(1,5,"t");g.mustClear=false;g.pressureDone=true');park(S,{5:[205,300],0:[205,265],1:[120,170],2:[300,170],3:[60,160],4:[350,175]});
  S.run('g.think=CFG.aiShotTime+0.01;window_passes=[];');S.run('(()=>{const p=pass;pass=i=>{window_passes.push(i);p(i);};})()');S.run('update(1/60)');
  assert.deepEqual(S.run('JSON.stringify([window_passes,!!g.windup])'),'[[3],false]','stopper passes to the shooter (index 3) instead of pulling up');});
test('stopper covers more of the driving lane: same drive and start, he cuts it off, an average defender does not',()=>{
  const drive=(red,dx,dy)=>{const G=game('player-roles',red);park(G,{0:[205,290],3:[205+dx,290-dy]});G.run('g.possession=0;g.carry=0;g.control=0;held.add("ArrowUp")');
    for(let k=0;k<150;k++){G.run('update(1/60)');if(G.run('g.pickedUp'))return k;}return null;};
  for(const [dx,dy] of [[-40,30],[40,30]]){assert.notEqual(drive('stoppers',dx,dy),null,'stopper cuts it off');assert.equal(drive('average',dx,dy),null,'average defender is beaten');}});
