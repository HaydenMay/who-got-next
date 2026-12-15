// The Rec bulletin board + on-court boss reveal (UI only; run rules are covered by rec-campaign.test.cjs).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
// Records created nodes (the harness DOM has no tree) so the rendered board can be inspected.
const RECORD=`
  function recordRec(el){el.nodes=[];el.attrs={};el.cls=new Set();el.dataset=el.dataset||{};let content='';
    Object.defineProperty(el,'textContent',{get(){return content+el.nodes.map(n=>n.textContent).join(' ')},set(v){content=v;el.nodes.length=0}});
    el.appendChild=x=>{el.nodes.push(x);return x;};el.setAttribute=(k,v)=>el.attrs[k]=String(v);el.getAttribute=k=>el.attrs[k];
    el.classList={add:(...c)=>c.forEach(x=>el.cls.add(x)),remove:(...c)=>c.forEach(x=>el.cls.delete(x)),toggle:(c,on)=>{on===undefined?(el.cls.has(c)?el.cls.delete(c):el.cls.add(c)):on?el.cls.add(c):el.cls.delete(c)},contains:c=>el.cls.has(c)};
    return el;}
  const oldCreateRec=document.createElement;document.createElement=(...a)=>recordRec(oldCreateRec(...a));
  recordRec(circuitBody);function recNodes(el=circuitBody){return el.nodes.flatMap(n=>[n,...recNodes(n)])}
  function recAll(){return recNodes().map(n=>(n.textContent||'')+' '+Object.values(n.attrs).join(' ')).join(' ')}
  const recBy=k=>recNodes().find(n=>n.attrs['data-challenge']===k);
  const recHas=(n,c)=>n.cls.has(c)||(' '+(n.className||'')+' ').includes(' '+c+' ');
  var __timers=[],__pg=0;const __pgo=circuitPregame;circuitPregame=function(){__pg++;return __pgo.apply(this,arguments);};`;
const game=()=>{const G=load(DIST,{preset:'player-roles',storage:{'wgn-progress':'{"v":1,"unlocked":["rec"]}'}});G.run(RECORD);return G;};
const motion=(G,reduce)=>G.run(`matchupScreen.classList.contains=()=>false;globalThis.window={matchMedia:()=>({matches:${reduce}})};globalThis.setTimeout=(f,ms)=>{__timers.push([f,ms]);return __timers.length;};globalThis.clearTimeout=()=>{};`);
function finish(G,win){G.run(`matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=${win?0:1};g.score=${win?'[6,4]':'[5,6]'};next('fixture',1);winMenu(1);winMenu(1e9)`);}
const winLocal=(G,i)=>{G.run(`recPick(${i})`);finish(G,true);G.run('CIRCUIT.keep();showCircuit("rec-pick")');};
const BOSS=/Board Room|Mason|Pike|Hinge|#34|#15|#6\b/;

test('locked boss identity is hidden everywhere before two wins; Enter The Rec goes straight to the board',()=>{
  const G=game();G.run("showScout('rec')");
  assert.equal(G.run('circuitView'),'rec-pick','no separate intro tap');assert.equal(G.run('CIRCUIT.run.active'),true);
  assert.doesNotMatch(G.run('recAll()'),BOSS);assert.equal(G.run("recBy('boss').disabled"),true);
  assert.match(G.run("recBy('boss').attrs['aria-label']"),/locked/i);assert.equal(G.run("recNodes().filter(n=>recHas(n,'rec-stage')).length"),0);
  winLocal(G,0);assert.doesNotMatch(G.run('recAll()'),BOSS,'still hidden after one win');});

test('one win stamps that flyer and fills one progress mark; two wins reveal the boss on court with the remaining local optional',()=>{
  const G=game();G.run("showScout('rec')");winLocal(G,1);
  assert.equal(G.run("recBy('1').disabled"),true);assert.match(G.run("recBy('1').attrs['aria-label']"),/beaten/i);
  assert.equal(G.run("recNodes().filter(n=>recHas(n,'rec-stamp')).length"),1);
  assert.equal(G.run("recNodes().filter(n=>recHas(n,'rec-mark-done')).length"),1);assert.equal(G.run("recNodes().filter(n=>recHas(n,'rec-mark')).length"),2);
  winLocal(G,2);const text=G.run('recAll()');
  assert.match(text,/The Board Room/);for(const n of ['Mason','Pike','Hinge'])assert.match(text,new RegExp(n));
  assert.equal(G.run("recNodes().filter(n=>recHas(n,'rec-stage')).length"),1);
  assert.equal(G.run("recBy('boss').disabled"),false);assert.match(G.run("recBy('boss').textContent"),/play boss game/i);
  assert.equal(G.run("recBy('0').disabled"),false,'remaining local stays optional');assert.equal(G.run("recHas(recBy('0'),'rec-flyer-quiet')"),true);
  assert.equal(G.run("Boolean(recBy('1'))"),false,'beaten locals leave the board after qualification');});

test("a flyer tap opens the matching matchup preview with that team's single scouting line",()=>{
  for(const i of [0,1,2]){const G=game();G.run("showScout('rec')");G.run(`recPick(${i})`);
    const o=J(G,`WGN.circuit.rec.opponents[${i}]`);
    assert.equal(G.run('circuitView'),null);assert.equal(G.run('__pg'),1);assert.equal(G.run('CIRCUIT.run.pick'),i);
    assert.equal(G.run("document.getElementById('matchupScout').textContent"),o.scout);assert.ok(o.scout&&o.scout.length<60,'one short line');
    assert.deepEqual(J(G,'ROSTER.slice(3).map(p=>p.name)'),o.players.map(p=>p.name));assert.equal(G.run('matchupData.teams[1].name'),o.name);}
  const G=game();assert.deepEqual(J(G,'WGN.circuit.rec.opponents.map(o=>o.scout)'),['Cuts hard off back screens','Spreads the floor for threes','Packs the paint, dares you to shoot']);});

test('one eased transition per tap: quick repeat taps cannot launch twice; Back returns to the board',()=>{
  const G=game();motion(G,false);G.run("showScout('rec')");
  G.run('recPick(0);recPick(0);recPick(1)');assert.equal(G.run('__timers.length'),1);assert.equal(G.run('__pg'),0);
  const ms=G.run('__timers[0][1]');assert.ok(ms>=350&&ms<=500,'under half a second, got '+ms);
  G.run('__timers[0][0]()');assert.equal(G.run('__pg'),1);assert.equal(G.run('CIRCUIT.run.pick'),0);
  G.run('__timers[0][0]()');assert.equal(G.run('__pg'),1,'a stale timer cannot launch again');
  G.run("document.getElementById('matchupBack').onclick()");assert.equal(G.run('circuitView'),'rec-pick','Back returns to the board');
  G.run('recPick(2)');assert.equal(G.run('__timers.filter(t=>t[1]===WGN.circuit.rec.flyerMs).length'),2,'the board is usable again after Back');});

test('Reduce Motion snaps straight to the correct preview with no timer',()=>{
  const G=game();motion(G,true);G.run("showScout('rec')");G.run('recPick(2)');
  assert.equal(G.run('__timers.length'),0);assert.equal(G.run('__pg'),1);assert.equal(G.run('CIRCUIT.run.pick'),2);
  assert.equal(G.run("document.getElementById('matchupScout').textContent"),J(G,'WGN.circuit.rec.opponents[2].scout'));});

test('Play Boss Game swaps straight into the boss game with the real boss roster, once; graceful fallback without 3D',()=>{
  const G=game();G.run("showScout('rec')");winLocal(G,0);winLocal(G,1);
  assert.equal(G.run("recNodes().filter(n=>recHas(n,'rec-stage-static')).length"),1,'no WebGL here: static fallback');
  G.run('recBossPlay();recBossPlay()');assert.equal(G.run('CIRCUIT.run.pick'),'boss');assert.equal(G.run('CIRCUIT.run.inGame'),true);
  assert.deepEqual(J(G,'ROSTER.slice(3).map(p=>p.name)'),J(G,'WGN.circuit.rec.boss.players.map(p=>p.name)'));
  assert.equal(G.run('circuitView'),null);assert.equal(G.run('matchupData.teams[1].name'),'The Board Room');});

test('The Park board keeps its fixed order and carries wins across the flyers',()=>{
  const G=game();G.run("showScout('park')");
  const flyer=i=>'recBy("park-'+i+'")',team=()=>G.run('CIRCUIT.opp().name');
  assert.equal(G.run('circuitView'),'park-board');
  assert.equal(G.run('CIRCUIT.run.active'),false,'entry is not a run until selected');
  assert.equal(G.run(flyer(0)+'.disabled'),false);
  assert.equal(G.run(flyer(1)+'.disabled'),true);
  assert.equal(G.run(flyer(2)+'.disabled'),true);
  assert.equal(G.run('parkPick(1)'),false);
  assert.equal(G.run('parkPick(0)'),true);
  assert.equal(team(),'Rec Center Regulars');
  assert.equal(G.run("document.getElementById('matchupScout').textContent"),G.run('CIRCUIT.opp().scout'));
  finish(G,true);G.run('CIRCUIT.keep();afterOffer()');
  assert.equal(G.run(flyer(0)+'.disabled'),true);
  assert.match(G.run(flyer(0)+".attrs['aria-label']"),/beaten/);
  assert.equal(G.run(flyer(1)+'.disabled'),false);
  assert.equal(G.run('parkPick(1)'),true);assert.equal(team(),'Southside Lockdown');
  finish(G,true);G.run('CIRCUIT.keep();afterOffer()');
  assert.equal(G.run('parkPick(2)'),true);assert.equal(team(),'The Kings');
  finish(G,true);
  assert.equal(G.run("PROGRESS.unlocked('rec')"),true);
  assert.equal(G.run("PROGRESS.unlocked('underpass')"),false);
});

test('the ghost-click guard starts after slow screen rendering, not before it',()=>{
  const G=game();
  G.run(`let fakeNow=1000;Date.now=()=>fakeNow;
    const originalRender=renderCircuit;renderCircuit=()=>{originalRender();fakeNow+=CFG.ghostClickMs+100;};
    showScout('rec');`);
  assert.equal(G.run('Date.now()-circuitSwitchAt'),0,
    'a synthetic click must still be guarded when the reveal first becomes visible');
});

test('motion lifts only the selected flyer; the board never gets zoomed',()=>{
  const G=game();motion(G,false);G.run("showScout('park')");
  G.run(`let lifts=0;liftFlyer=flyer=>{if(flyer===recBy('park-0'))lifts++;};
    circuitBody.querySelector=s=>s.includes('park-0')?recBy('park-0'):null;
    parkPick(0);parkPick(0);`);
  assert.equal(G.run('lifts'),1);
  assert.doesNotMatch(require('node:fs').readFileSync(path.join(__dirname,'../src/styles.css'),'utf8'),/\\.rec-zoom/);
  G.run('__timers[0][0]()');
  assert.equal(G.run('CIRCUIT.opp().name'),'Rec Center Regulars');
});

test('the flyer has a physical release and exits the screen instead of fading',()=>{
  const css=require('node:fs').readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
  assert.match(css,/flyer-lift-source \.rec-tape\{visibility:visible\}/);
  const tear=css.split('@keyframes flyer-tear {')[1].split('/*')[0];
  assert.match(tear,/perspective\(/);
  assert.match(tear,/clip-path:polygon/);
  assert.match(tear,/var\(--tear-away-y\)/);
  assert.doesNotMatch(tear,/opacity:/);
});
