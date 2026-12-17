const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./harness.cjs');const file=path.join(__dirname,'../dist/who-got-next.html');
const RUN='wgn-circuit-run-v1';
function game(storage={}){const G=load(file,{preset:'player-roles',storage});G.el['#runReplaceConfirm'].classList.add('hide');return G;}
function tap(G,id){const el=G.el['#'+id];assert.equal(typeof el.onclick,'function',`#${id} is a native click/keyboard action`);el.onclick();return el;}
function openMap(G){tap(G,'homeCircuit');assert.equal(G.run('mapScreen.classList.contains("hide")'),false);}
function finish(G,won=true){G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession='+ (won?'0':'1')+';g.score='+(won?'[6,4]':'[5,6]')+';next("fixture",1);winMenu(1);winMenu(1e9)');}
function recOffer(storage){const G=game(storage);G.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(G,true);assert.equal(G.run('CIRCUIT.canSwap()'),true);return storage[RUN];}

test('Home Circuit opens the map; court names select only, and shared Play enters the chosen board',()=>{
  const G=game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'});openMap(G);
  assert.equal(G.run('CIRCUIT.run.active'),false,'opening the map does not start a run');
  assert.equal(G.el['#mapLocationPark'].getAttribute('aria-pressed'),'true','Park is the no-save default');
  const rec=G.el['#mapLocationRec'];tap(G,'mapLocationRec');
  assert.equal(rec.getAttribute('aria-pressed'),'true');assert.equal(G.el['#mapLocationPark'].getAttribute('aria-pressed'),'false');
  assert.equal(G.run('mapScreen.classList.contains("hide")'),false,'selecting a venue stays on the map');
  assert.equal(G.run('CIRCUIT.run.active'),false,'selecting a venue does not create an attempt');
  assert.equal(G.run('document.getElementById("runReplaceConfirm").classList.contains("hide")'),true,'selection cannot replace a saved run');
  assert.equal(G.el['#mapPlay'].textContent,'Play');
  tap(G,'mapPlay');
  assert.equal(G.run('mapScreen.classList.contains("hide")'),true);assert.equal(G.run('CIRCUIT.run.where'),'rec');
  assert.equal(G.run('circuitView'),'rec-pick','Play enters the existing flyer board');assert.equal(G.run('g.active'),false,'it does not bypass the board into gameplay');
});

test('locked locations are inert; cleared locations expose their saved state',()=>{
  const blank=game();openMap(blank);
  assert.equal(blank.el['#mapLocationUnderpass'].disabled,true);tap(blank,'mapLocationUnderpass');
  assert.equal(blank.el['#mapLocationPark'].getAttribute('aria-pressed'),'true');assert.equal(blank.run('CIRCUIT.run.active'),false);
  assert.equal(blank.el['#mapPlay'].textContent,'Play');tap(blank,'mapPlay');assert.equal(blank.run('CIRCUIT.run.where'),'park');
  const storage={},G=game(storage);G.run("CIRCUIT.start('park')");
  for(let i=0;i<3;i++){finish(G,true);if(i<2)G.run('CIRCUIT.keep()');}
  G.run('showHomeMap("map")');
  assert.equal(G.el['#mapParkState'].textContent,'Cleared');assert.equal(G.el['#mapLocationPark'].getAttribute('data-state'),'cleared');
});

test('Play > Continue resumes the saved venue directly (pending offer intact); the Court Map still routes to it',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'};const saved=recOffer(storage);const G=game(storage);
  tap(G,'homePlay');assert.equal(G.run('modeScreen.classList.contains("hide")'),false);
  assert.equal(G.el['#homeContinueLabel'].textContent,'Continue The Rec');assert.equal(G.el['#homeContinueDetail'].textContent,'Recruit offer waiting');
  assert.equal(G.run('CIRCUIT.run.active'),false,'opening the picker restores nothing');assert.equal(storage[RUN],saved);
  tap(G,'homeContinueCircuit');assert.equal(G.run('mapScreen.classList.contains("hide")'),true,'no map detour');
  assert.equal(G.run('CIRCUIT.run.active'),true);assert.equal(G.run('CIRCUIT.canSwap()'),true);assert.equal(G.run('circuitView'),'offer');
  const M=game(storage);tap(M,'homeCircuit');assert.equal(M.el['#mapLocationRec'].getAttribute('aria-pressed'),'true');assert.equal(M.el['#mapPlay'].textContent,'Continue The Rec');
  tap(M,'mapPlay');assert.equal(M.run('circuitView'),'offer');
});

test('choosing another unlocked venue does not replace a saved run until shared Play is confirmed',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'};const saved=recOffer(storage);const G=game(storage);
  openMap(G);assert.equal(G.el['#mapLocationRec'].getAttribute('aria-pressed'),'true');
  tap(G,'mapLocationPark');assert.equal(G.run('CIRCUIT.run.active'),false);assert.equal(storage[RUN],saved);
  assert.equal(G.el['#mapPlay'].textContent,'Play');tap(G,'mapPlay');
  assert.equal(G.run('document.getElementById("runReplaceConfirm").classList.contains("hide")'),false,'cross-venue replacement is still confirmed at Play');
  tap(G,'runReplaceCancel');assert.equal(storage[RUN],saved);assert.equal(G.run('mapScreen.classList.contains("hide")'),false);
});

test('the map has one shared action, with native court buttons instead of separate launch controls',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(html,/<button[^>]*id=mapLocationPark\b/);assert.match(html,/<button[^>]*id=mapLocationRec\b/);assert.match(html,/<button[^>]*id=mapLocationUnderpass\b/);
  assert.match(html,/<button[^>]*id=mapPlay\b/);assert.doesNotMatch(html,/id=enter(?:Park|Rec|Underpass)\b/);
});

test('keyboard activation still works immediately after touch on the same map control',()=>{
  const G=game(),park=G.el['#mapLocationPark'];
  G.run('globalThis.mapKeyboardHits=0;bindTap(document.getElementById("mapLocationPark"),()=>globalThis.mapKeyboardHits++)');
  park.L.pointerup.forEach(fn=>fn({pointerType:'touch'}));
  const afterTouch=G.run('globalThis.mapKeyboardHits');assert.equal(afterTouch,1);
  park.onclick({detail:1});assert.equal(G.run('globalThis.mapKeyboardHits'),afterTouch,'the synthesized mouse click remains suppressed');
  park.onclick({detail:0});assert.equal(G.run('globalThis.mapKeyboardHits'),afterTouch+1,'keyboard clicks are not mistaken for touch ghosts');
});

test('navigation waits for the native click so a touch cannot activate the screen revealed underneath',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},saved=recOffer(storage),G=game(storage),home=G.el['#homeCircuit'];
  (home.L.pointerup||[]).forEach(fn=>fn({pointerType:'touch'}));
  assert.equal(G.run('mapScreen.classList.contains("hide")'),true,'pointerup alone does not transition screens');
  home.onclick({detail:0});assert.equal(G.run('mapScreen.classList.contains("hide")'),false,'the native keyboard/click event opens the map');
  tap(G,'mapLocationPark');const play=G.el['#mapPlay'];
  (play.L.pointerup||[]).forEach(fn=>fn({pointerType:'touch'}));
  assert.equal(G.run('document.getElementById("runReplaceConfirm").classList.contains("hide")'),true,'pointerup alone does not trigger the replacement dialog');
  assert.equal(storage[RUN],saved);assert.equal(G.run('CIRCUIT.run.active'),false);
  play.onclick({detail:0});assert.equal(G.run('document.getElementById("runReplaceConfirm").classList.contains("hide")'),false,'the shared Play click triggers the existing confirmation');
  assert.equal(storage[RUN],saved);
});
