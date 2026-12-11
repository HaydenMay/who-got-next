const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {load}=require('./harness.cjs');
function game(on=true){
  const G=load(path.join(__dirname,'../dist/who-got-next.html'),{preset:'player-roles',search:on==='aim'?'?passButtons=aim':on?'?passButtons=1':''});
  G.run("reset('game');g.ready=0;g.passFirst=true;renderHud()");
  return G;
}
function action(G,button,type,extra={}){
  const e={pointerId:7,clientX:20,clientY:20,button:0,detail:1,cancelable:true,preventDefault(){},...extra};
  for(const fn of G.el[button==='Aim'?'#passAim':'#passTo'+button]?.L[type]??[])fn(e);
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

const aimCourt=()=>{
  const G=game('aim');
  G.run("g.p[0].x=205;g.p[0].y=300;g.p[1].x=110;g.p[1].y=300;g.p[2].x=300;g.p[2].y=300;syncPassButtons()");
  return G;
};
const aimIn=(G,dx,dy)=>G.run(`ptr={dead:false};g.stick={dx:${dx},dy:${dy}};syncPassButtons()`);
test('one button: positive aim wins over distance; neutral or no one in the cone falls back to the nearest; never auto-passes',()=>{
  const G=aimCourt();   // #3 (slot 1) and #11 (slot 2) are both 95 px from the carrier
  assert.equal(G.el['#passAim']?.textContent,'Pass #3','neutral: nearest, tie -> lower roster slot');assert.equal(G.el['#passAim'].disabled,false);
  aimIn(G,0,-48);assert.equal(G.el['#passAim'].textContent,'Pass #3','nobody in the cone: nearest');
  G.run('g.p[2].x=380;syncPassButtons()');aimIn(G,50,3);assert.equal(G.el['#passAim'].textContent,'Pass #11','aimed at the farther man: aim wins');
  tap(G,'Aim');assert.equal(G.run('g.flight.to'),2);assert.equal(G.run('g.passFirst'),true,'check-ball gate unchanged');
  const N=aimCourt();N.run('g.p[1].x=60;syncPassButtons()');assert.equal(N.el['#passAim'].textContent,'Pass #11','neutral: the nearer man (#11 at 95 px vs #3 at 145)');
  tap(N,'Aim');assert.equal(N.run('g.flight.to'),2,'the tap passes to the cued man');
  const W=aimCourt();for(let k=0;k<30;k++)W.run('update(1/60);syncPassButtons()');assert.equal(W.run('g.flight'),null,'a cue alone never passes');
});
test('a trapped ball handler can use raw stick aim without moving; neutral or no receiver in the cone falls back to the nearest eligible',()=>{
  const G=aimCourt();G.run("g.passFirst=false;g.pickedUp=true;g.drv=null;g.p[2].off=true");
  aimIn(G,40,0);assert.equal(G.el['#passAim']?.textContent,'Pass #3','#11 is off: nobody aimed, nearest eligible');
  aimIn(G,0,0);assert.equal(G.el['#passAim']?.textContent,'Pass #3','neutral while trapped');
  const x=G.run('g.p[0].x');tap(G,'Aim');assert.equal(G.run('g.flight.to'),1);assert.equal(G.run('g.p[0].x'),x,'no movement while trapped');
});
test('the right-thumb tap keeps the target visible at press, not a new target after aim release',()=>{
  const G=aimCourt();aimIn(G,-46,0);
  action(G,'Aim','pointerdown');
  aimIn(G,0,0);
  action(G,'Aim','pointerup');
  assert.equal(G.run('g.flight.to'),1);
});

function catchAtPassOrigin(G){
  G.run("g.p.slice(3).forEach(p=>p.off=true);g.p[g.flight.to].x=g.flight.x;g.p[g.flight.to].y=g.flight.y;update(1/60)");
}
function holdLeft(G){
  // A real touch, with the fake court and fixed-stick center from the harness.
  G.run("stickEl.getBoundingClientRect=()=>({left:75,top:550});setStickMode('fixed')");
  G.ev('pointerdown',75,550,1);G.ev('pointermove',25,550,1);G.run('syncPassButtons()');
}
test('a held stick transfers to the receiver and moves them without a fresh touch',()=>{
  const G=aimCourt();holdLeft(G);
  assert.equal(G.el['#passAim'].textContent,'Pass #3');
  tap(G,'Aim');assert.equal(G.run('g.flight.to'),1);
  catchAtPassOrigin(G);
  assert.equal(G.run('g.control'),1);
  assert.equal(G.run('ptr.dead'),false);
  assert.equal(G.run('ptr.ctrl'),1);
  assert.equal(G.run('g.stick.dx'),-50);
  const x=G.run('g.p[1].x');G.run('update(1/60)');
  assert.ok(G.run('g.p[1].x')<x);
  G.run('pass(2)');catchAtPassOrigin(G);
  assert.equal(G.run('ptr.ctrl'),2);assert.equal(G.run('g.stick.dx'),-50);
  G.ev('pointerup',25,550,1);
  assert.equal(G.run('g.stick'),null);
});
test('a released, stale, or stolen possession does not hand off stick input',()=>{
  const released=aimCourt();holdLeft(released);tap(released,'Aim');
  released.ev('pointerup',25,550,1);catchAtPassOrigin(released);
  assert.equal(released.run('g.stick'),null);
  const stolen=aimCourt();holdLeft(stolen);tap(stolen,'Aim');
  stolen.run("g.p[3].x=g.flight.x;g.p[3].y=g.flight.y;g.flight.elapsed=CFG.stealGrace;update(1/60)");
  assert.equal(stolen.run('g.possession'),1);
  assert.equal(stolen.run('g.control'),0);
  assert.equal(stolen.run('ptr.ctrl'),0);
  const stale=aimCourt();holdLeft(stale);tap(stale,'Aim');stale.run('g.deadTurn++');catchAtPassOrigin(stale);
  assert.equal(stale.run('g.stick'),null);
});
test('normal game and two-button comparison keep their original stick reset',()=>{
  for(const preview of [true,false]){
    const G=game(preview);holdLeft(G);G.run('pass(1)');catchAtPassOrigin(G);
    assert.equal(G.run('g.stick'),null);
  }
});
test('neutral fallback: snapshot on button-down, stale touches never pass, other modes unchanged',()=>{
  const G=aimCourt();action(G,'Aim','pointerdown');G.run('g.p[2].x=230;syncPassButtons()');   // #11 becomes nearer after the press
  assert.equal(G.el['#passAim'].textContent,'Pass #3','the cue keeps the pressed target');action(G,'Aim','pointerup');assert.equal(G.run('g.flight.to'),1,'passes to the snapshot, not the new nearest');
  const S=aimCourt();action(S,'Aim','pointerdown');S.run('g.deadTurn++');action(S,'Aim','pointerup');assert.equal(S.run('g.flight'),null,'stale touch');
  const T=aimCourt();action(T,'Aim','pointerdown');T.run('g.turn++');action(T,'Aim','pointerup');assert.equal(T.run('g.flight'),null,'new possession turn');
  const two=game(true);assert.equal(two.el['#passAim'].hidden,true);assert.equal(two.el['#passToA'].textContent,'#3');
  const def=game(false);def.run('pick(2)');assert.equal(def.run('g.flight'),null,'default: first tap only selects');
});
