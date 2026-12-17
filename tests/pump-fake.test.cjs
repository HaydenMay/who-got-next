// Prototype 5: opt-in pump fake (?pumpfake=1). Real input handlers (Shoot button pointer events, Space key) and real frames.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
function court(search){const G=load(DIST,{preset:'player-roles',search});
  G.run("reset('game');g.ready=0;g.passFirst=false;renderHud();for(const p of g.p.slice(3)){p.x=20;p.y=430;}Object.assign(g.p[0],{x:205,y:170});Object.assign(g.p[1],{x:150,y:150});Object.assign(g.p[2],{x:260,y:150});renderHud()");return G;}
const frames=(G,n)=>{for(let i=0;i<n;i++)G.run('update(1/60)');};
// Shoot button, as a finger: press, hold for ms of game time, lift.
function tapShoot(G,ms){G.run("sb.setPointerCapture=()=>{};sb.onpointerdown({pointerId:7,timeStamp:1000})");frames(G,Math.max(0,Math.round(ms/1000*60)));
  G.run(`sb.onpointerup({pointerId:7,timeStamp:${1000+ms}})`);}

test('off by default: a very short Shoot tap still shoots (and airballs) exactly as before',()=>{
  const G=court('');assert.equal(G.run('PROTO.pumpFake'),false);tapShoot(G,50);assert.equal(G.run('g.flight&&g.flight.kind'),'shot');assert.equal(G.run('!!g.faked'),false);});

test('on: a very short tap is a pump fake: no shot, no flight, no ledger shot, dribble picked up, prompt shown',()=>{
  const G=court('?pumpfake=1');tapShoot(G,50);assert.equal(G.run('g.flight'),null);assert.equal(G.run('g.shot'),null);assert.equal(G.run('g.faked'),true);
  assert.equal(J(G,'LED.evidence().shots'),0,'no shot event');assert.equal(J(G,'LED.evidence().outsideTries'),0);assert.equal(G.el['#note'].textContent,'Pump fake · pass or shoot');
  assert.equal(G.run('g.score.join()'),'0,0');});

test('a normal hold and release still shoots with the prototype on; it is a real shot event',()=>{
  const G=court('?pumpfake=1');tapShoot(G,460);assert.equal(G.run('g.flight&&g.flight.kind'),'shot');assert.equal(J(G,'LED.evidence().shots'),1);assert.equal(G.run('!!g.faked'),false);});

test('after a fake: cannot redribble (stick and keys do not move him) but can pivot, pass or shoot',()=>{
  const G=court('?pumpfake=1');tapShoot(G,40);const at=J(G,'[g.p[0].x,g.p[0].y]');
  G.run("held.add('ArrowLeft')");frames(G,40);G.run("held.clear()");assert.deepEqual(J(G,'[g.p[0].x,g.p[0].y]').map(Math.round),at.map(Math.round),'no movement');
  assert.deepEqual(J(G,'g.pivot'),{x:-1,y:0},'pivot direction recorded');assert.equal(G.run('g.faked'),true);
  // shoot after the fake: a real shot
  const S=court('?pumpfake=1');tapShoot(S,40);tapShoot(S,460);assert.equal(S.run('g.flight&&g.flight.kind'),'shot');assert.equal(S.run('!!g.faked'),false);
  // pass after the fake: the receiver catches and is free to move
  const P=court('?pumpfake=1');tapShoot(P,40);P.run('pass(1)');for(let k=0;k<120&&P.run('!!g.flight');k++)P.run('g.p[1].x=g.flight.x;g.p[1].y=g.flight.y;update(1/60)');
  assert.equal(P.run('g.carry'),1);assert.equal(P.run('!!g.faked'),false);const b=J(P,'[g.p[1].x]');P.run("held.add('ArrowLeft')");frames(P,30);assert.ok(J(P,'g.p[1].x')<b[0]-5,'fresh catch: he can dribble');});

test('a fresh possession clears the fake; another short tap after a fake fakes again; drill mode never fakes',()=>{
  const G=court('?pumpfake=1');tapShoot(G,40);G.run("liveFlip(1,3,'x')");assert.equal(G.run('!!g.faked'),false);
  const A=court('?pumpfake=1');tapShoot(A,40);tapShoot(A,40);assert.equal(A.run('g.faked'),true);assert.equal(A.run('g.flight'),null);
  const D=load(DIST,{preset:'player-roles',search:'?pumpfake=1'});D.run("reset('drill');g.ready=0;renderHud()");assert.equal(D.run('PROTO.pumpFake'),true);});

test('keyboard Space: short press fakes, long press shoots; pointer cancel never fakes',()=>{
  const G=court('?pumpfake=1');G.run("beginShot(1000)");frames(G,3);G.run('fire(1050)');assert.equal(G.run('g.faked'),true);
  const K=court('?pumpfake=1');K.run("beginShot(1000)");frames(K,28);K.run('fire(1470)');assert.equal(K.run('g.flight&&g.flight.kind'),'shot');
  const C=court('?pumpfake=1');C.run("sb.setPointerCapture=()=>{};sb.onpointerdown({pointerId:3,timeStamp:1000})");frames(C,2);C.run('sb.onpointercancel({pointerId:3})');
  assert.equal(C.run('g.shot'),null);assert.equal(C.run('!!g.faked'),false);assert.equal(C.run('g.flight'),null);});
