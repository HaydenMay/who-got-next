// Match ledger (src/game/ledger.js) through the real build: real pass(), real update() frames (catch, interception, rebound,
// shot landing), real beginShot()/fire(). Red is moved out of the way unless a test needs a thief or a rebounder.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
function court(){const G=load(DIST,{preset:'player-roles'});
  G.run("reset('game');g.ready=0;g.passFirst=false;renderHud();for(const p of g.p.slice(3)){p.x=20;p.y=430;}"+
    "Object.assign(g.p[0],{x:205,y:150});Object.assign(g.p[1],{x:150,y:150});Object.assign(g.p[2],{x:260,y:150});");return G;}
// Complete a Blue pass to i on real frames (the receiver steps onto the ball so the test does not depend on pass speed).
function passTo(G,i){G.run(`pass(${i})`);for(let k=0;k<120&&G.run('!!g.flight&&g.flight.kind==="pass"');k++)G.run(`g.p[${i}].x=g.flight.x;g.p[${i}].y=g.flight.y;update(1/60)`);
  assert.equal(G.run('g.carry'),i,'caught');}
const wait=(G,s)=>{for(let k=0;k<Math.round(s*60);k++)G.run('update(1/60)');};
// A real release at the meter centre (a make by the shipped window rule), or deliberately early (a miss).
function shoot(G,make=true){G.run('beginShot()');G.run(`g.shot.time=CFG.meterTime*${make?'CFG.shotCenter':'0.02'};fire()`);}
const land=G=>{for(let k=0;k<200&&G.run('!!g.flight&&g.flight.kind==="shot"');k++)G.run('update(1/60)');};
const ev=G=>J(G,'LED.evidence()');

test('Extra Pass: two completed passes, shooter caught the last, released inside 3 s: counted only when the make lands',()=>{
  const G=court();passTo(G,1);passTo(G,2);wait(G,2.5);shoot(G);
  assert.equal(G.run('g.flight.make'),true);assert.equal(ev(G).extra,0,'not yet: decided at release, credited on the make');
  land(G);const e=ev(G);assert.equal(e.extra,1);assert.equal(e.pts[2],1);assert.equal(e.shots,1);assert.equal(e.outsideTries,0);
});

test('Extra Pass near misses: 3.1 s late, one pass, mandatory check pass, a miss, shooter not the receiver',()=>{
  const late=court();passTo(late,1);passTo(late,2);wait(late,3.1);shoot(late);land(late);assert.equal(ev(late).extra,0,'late release');assert.equal(ev(late).pts[2],1,'still a make');
  const one=court();passTo(one,1);wait(one,.5);shoot(one);land(one);assert.equal(ev(one).extra,0,'one pass');
  const check=court();check.run('g.passFirst=true');passTo(check,1);passTo(check,2);wait(check,.5);shoot(check);land(check);
  assert.equal(ev(check).extra,0,'the mandatory first pass does not count');
  const check3=court();check3.run('g.passFirst=true');passTo(check3,1);passTo(check3,2);passTo(check3,1);wait(check3,.5);shoot(check3);land(check3);
  assert.equal(ev(check3).extra,1,'two passes after the mandatory one do');
  const miss=court();passTo(miss,1);passTo(miss,2);shoot(miss,false);land(miss);assert.equal(ev(miss).extra,0,'a miss credits nothing');
  const relay=court();passTo(relay,1);passTo(relay,2);relay.run('g.carry=0;g.control=0');wait(relay,.3);shoot(relay);land(relay);
  assert.equal(ev(relay).extra,0,'the shooter must be the one who caught the last pass');
});

test('Extra Pass resets: live offensive rebound starts a new possession; an interception counts as a live turnover and breaks the chain',()=>{
  const G=court();passTo(G,1);passTo(G,2);shoot(G,false);
  // Blue rebounds its own miss (only Blue near the rim), then shoots again at once: no carried-over passes.
  G.run('for(const p of g.p.slice(0,3)){p.x=205;p.y=70;}');for(let k=0;k<400&&G.run('g.possession===0&&!(g.flight===null&&g.carry>=0&&!g.shot&&g.turn>0)');k++)G.run('update(1/60)');
  for(let k=0;k<200&&G.run('!!g.flight');k++)G.run('update(1/60)');assert.equal(G.run('g.possession'),0,'offensive board');
  shoot(G);land(G);assert.equal(ev(G).extra,0,'putback is not an Extra Pass');assert.equal(ev(G).redOreb,0);
  const S=court();passTo(S,1);S.run('Object.assign(g.p[3],{x:(g.p[1].x+g.p[2].x)/2,y:150});pass(2)');for(let k=0;k<60&&S.run('g.possession===0');k++)S.run('update(1/60)');
  assert.equal(S.run('g.possession'),1,'intercepted');assert.equal(ev(S).lostLive,1);
});

test('points by player, outside attempts, Red offensive rebounds; a new match starts a clean ledger',()=>{
  const G=court();G.run('Object.assign(g.p[0],{x:205,y:40+arc+30})');shoot(G);assert.equal(ev(G).outsideTries,1,'an attempt counts at release');land(G);
  assert.deepEqual(ev(G).pts,[2,0,0]);
  // Red misses and Red secures the board
  const R=court();R.run('g.possession=1;g.carry=3;Object.assign(g.p[3],{x:205,y:200});for(const p of g.p.slice(0,3)){p.x=20;p.y=430;}Object.assign(g.p[4],{x:205,y:70});');
  R.run('g.flight={kind:"shot",x:205,y:200,ox:205,oy:200,elapsed:0,duration:CFG.shotFlightTime,make:false,why:"",points:1};LED.release(g.flight,3)');
  for(let k=0;k<400&&R.run('!!g.flight');k++)R.run('update(1/60)');assert.equal(R.run('g.possession'),1);assert.equal(ev(R).redOreb,1);
  const id=G.run('LED.id');G.run("reset('game')");assert.notEqual(G.run('LED.id'),id);assert.deepEqual(ev(G).pts,[0,0,0]);
  // a flight this match's ledger never saw released (e.g. left over from an earlier match) is ignored
  G.run('g.ready=0;g.flight={kind:"shot",x:205,y:150,ox:205,oy:150,elapsed:0,duration:.1,make:true,points:1}');land(G);
  assert.equal(ev(G).extra,0);assert.deepEqual(ev(G).pts,[0,0,0]);
});

test('stale events: a shot released in the previous match never credits the new one; a late catch after a steal adds nothing',()=>{
  const G=court();passTo(G,1);passTo(G,2);shoot(G);G.run("const f=g.flight;reset('game');g.ready=0;g.passFirst=false;g.flight=f");land(G);
  assert.deepEqual(ev(G).pts,[0,0,0]);assert.equal(ev(G).extra,0,'old release, new ledger');
  // an intercepted pass is not a completed pass: chain after the steal and a recovery starts from zero
  const S=court();passTo(S,1);S.run('Object.assign(g.p[3],{x:(g.p[1].x+g.p[2].x)/2,y:150});pass(2)');for(let k=0;k<60&&S.run('g.possession===0');k++)S.run('update(1/60)');
  S.run('g.possession=0;g.turn++;g.carry=1;g.flight=null;for(const p of g.p.slice(3)){p.x=20;p.y=430;}');passTo(S,2);wait(S,.5);shoot(S);land(S);assert.equal(ev(S).extra,0,'one completed pass in the new possession');});
