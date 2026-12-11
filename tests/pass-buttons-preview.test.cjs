const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {load}=require('./harness.cjs');
function game(on=true){
  const G=load(path.join(__dirname,'../dist/who-got-next.html'),{preset:'player-roles',search:on?'?passButtons=1':''});
  G.run("reset('game');g.ready=0;g.passFirst=true;renderHud()");
  return G;
}
function action(G,button,type,extra={}){
  const e={pointerId:7,clientX:20,clientY:20,button:0,detail:1,cancelable:true,preventDefault(){},...extra};
  for(const fn of G.el['#passTo'+button]?.L[type]??[])fn(e);
}
function tap(G,button){action(G,button,'pointerdown');action(G,button,'pointerup');action(G,button,'click');}
test('direct passing is opt-in and leaves two-tap aiming alone in the regular build',()=>{
  const G=game(false);
  assert.equal(G.el['#passToA']?.L.pointerdown,undefined);
  G.run('pick(1)');assert.equal(G.run('g.flight'),null);
  G.run('pick(1)');assert.equal(G.run('g.flight.to'),1);
});
test('jersey buttons omit the carrier, pass on one tap and preserve the check-ball gate until the catch',()=>{
  const G=game();assert.equal(G.el['#passToA']?.textContent,'#3');assert.equal(G.el['#passToB']?.textContent,'#11');
  tap(G,'B');assert.equal(G.run('g.flight.to'),2);assert.equal(G.run('g.passFirst'),true);
  G.run("g.p.slice(3).forEach(p=>p.off=true);g.p[2].x=g.flight.x;g.p[2].y=g.flight.y;update(1/60)");
  assert.equal(G.run('g.carry'),2);assert.equal(G.run('g.passFirst'),false);
  assert.equal(G.el['#passToA'].textContent,'#5');assert.equal(G.el['#passToB'].textContent,'#3');
  tap(G,'A');assert.equal(G.run('g.flight.to'),0);
});
test('moves, cancels, prolonged holds and stale touches do not start a pass',()=>{
  const G=game();
  action(G,'A','pointerdown');action(G,'A','pointermove',{clientX:65});action(G,'A','pointerup');
  assert.equal(G.run('g.flight'),null);
  action(G,'A','pointerdown');action(G,'A','pointercancel');action(G,'A','pointerup');
  assert.equal(G.run('g.flight'),null);
  action(G,'A','pointerdown',{timeStamp:1});action(G,'A','pointerup',{timeStamp:1001});
  assert.equal(G.run('g.flight'),null);
  action(G,'A','pointerdown');G.run("liveFlip(1,3,'red');liveFlip(0,0,'blue')");action(G,'A','pointerup');
  assert.equal(G.run('g.flight'),null);
});
test('clear status is unchanged by passing; no second pass queues during flight or during a shot',()=>{
  const G=game();G.run("g.mustClear=true;g.passFirst=false;renderHud();const oldPass=pass;globalThis.passN=0;pass=i=>{passN++;oldPass(i)}");
  action(G,'A','pointerdown');action(G,'B','pointerdown',{pointerId:8});
  action(G,'A','pointerup');action(G,'B','pointerup',{pointerId:8});
  assert.equal(G.run('passN'),1);assert.equal(G.run('g.mustClear'),true);assert.equal(G.run('g.flight.to'),1);
  G.run("g.flight=null;g.mustClear=false;g.shot={};renderHud()");
  tap(G,'B');assert.equal(G.run('passN'),1);
});
test('defensive switching and keyboard activation stay available',()=>{
  const G=game();G.run("liveFlip(1,3,'red');pick(2)");
  assert.equal(G.run('g.control'),2);tap(G,'A');assert.equal(G.run('g.flight'),null);
  G.run("liveFlip(0,0,'blue')");
  action(G,'B','click',{detail:0});assert.equal(G.run('g.flight.to'),2);
});
