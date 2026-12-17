// Device-local Circuit checkpoints, permanent venue clears, and explicit replacement.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),RUN='wgn-circuit-run-v1',CLEARS='wgn-circuit-clears-v1';
const game=storage=>load(DIST,{preset:'player-roles',storage});
const JSONrun=(G,js)=>JSON.parse(G.run('JSON.stringify('+js+')'));
function finish(G,won=true){G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession='+(won?'0':'1')+';g.score='+(won?'[6,4]':'[5,6]')+';next("fixture",1);winMenu(1);winMenu(1e9)');}
function tap(G,id){const element=G.el['#'+id];if(typeof element.onclick==='function'){element.onclick({detail:1});return;}const listeners=element.L.pointerup||[];assert.ok(listeners.length,`#${id} has an activation handler`);listeners.forEach(fn=>fn({pointerType:'touch'}));}
function clearPark(G){G.run("CIRCUIT.start('park')");finish(G,true);G.run('CIRCUIT.keep()');finish(G,true);G.run('CIRCUIT.keep()');finish(G,true);}
function winRec(G,id){assert.equal(G.run('CIRCUIT.choose('+id+')'),true);finish(G,true);assert.equal(G.run('CIRCUIT.canSwap()'),true);G.run('CIRCUIT.keep()');}
function clearRec(G){G.run("CIRCUIT.start('rec')");winRec(G,0);winRec(G,1);assert.equal(G.run("CIRCUIT.choose('boss')"),true);finish(G,true);}

test('the unlocked Rec location selects by touch and the shared Play action starts its attempt',()=>{
  const G=game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'});
  tap(G,'homeCircuit');assert.equal(G.run('mapScreen.classList.contains("hide")'),false);
  tap(G,'mapLocationRec');assert.equal(G.run('mapScreen.classList.contains("hide")'),false);
  assert.equal(G.el['#mapLocationRec'].getAttribute('aria-pressed'),'true');assert.equal(G.run('CIRCUIT.run.active'),false);
  tap(G,'mapPlay');assert.equal(G.run('mapScreen.classList.contains("hide")'),true);
  assert.equal(G.run('CIRCUIT.run.active'),true);assert.equal(G.run('CIRCUIT.run.where'),'rec');
});

test('leaving the Rec local board for the map or Home preserves the attempt and returns to the saved challenge',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},G=game(storage);
  G.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(G,true);
  assert.equal(G.run('CIRCUIT.canSwap()'),true,'the first local win has a pending recruit');
  assert.equal(G.run('CIRCUIT.keep()'),true,'the player can consume the offer without recruiting');
  G.run('afterOffer()');
  assert.equal(G.run('circuitView'),'rec-pick');
  assert.equal(G.run('CIRCUIT.run.wins'),1);assert.deepEqual(Array.from(G.run('CIRCUIT.run.cleared')),[0]);
  assert.equal(G.run('typeof circuitReturnToMap'),'function','the Rec board has a non-destructive route to the map');
  G.run('circuitReturnToMap()');
  assert.equal(G.run('mapScreen.classList.contains("hide")'),false);
  assert.equal(G.run('CIRCUIT.run.active'),true);assert.equal(G.run('CIRCUIT.savedRun().available'),true);
  assert.equal(JSON.parse(storage[RUN]).run.where,'rec');
  // Court Map Back returns to the Play picker, which offers Continue; Continue resumes the run directly (no map detour).
  tap(G,'mapBack');assert.equal(G.run('modeScreen.classList.contains("hide")'),false);assert.equal(G.el['#homeContinueCircuit'].classList.contains('hide'),false);
  assert.equal(G.run('CIRCUIT.savedRun().available'),true,'the picker keeps Continue available');
  tap(G,'homeContinueCircuit');assert.equal(G.run('modeScreen.classList.contains("hide")'),true);assert.equal(G.run('CIRCUIT.run.active'),true);
  assert.equal(G.run('CIRCUIT.run.where'),'rec');assert.equal(G.run('CIRCUIT.run.wins'),1);
  assert.deepEqual(Array.from(G.run('CIRCUIT.run.cleared')),[0]);assert.equal(G.run('circuitView'),'rec-pick');
});

test('the same-zone map entry resumes a saved Rec offer instead of treating it as a replacement run',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},A=game(storage);
  A.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(A,true);
  const B=game(storage);
  tap(B,'homeCircuit');
  assert.equal(B.el['#mapLocationRec'].getAttribute('aria-pressed'),'true');assert.equal(B.el['#mapPlay'].textContent,'Continue The Rec');
  tap(B,'mapPlay');
  assert.equal(B.run('CIRCUIT.run.active'),true,'same venue resumes instead of waiting for replacement confirmation');assert.equal(B.run('CIRCUIT.run.where'),'rec');
  assert.equal(B.run('CIRCUIT.canSwap()'),true);assert.equal(B.run('circuitView'),'offer');
  assert.deepEqual(Array.from(B.run('CIRCUIT.run.cleared')),[0]);
});

test('a pending Rec recruit offer survives a non-destructive map and Home detour',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},G=game(storage);
  G.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(G,true);
  assert.equal(G.run('circuitView'),'offer');assert.equal(G.run('CIRCUIT.canSwap()'),true);
  G.run('circuitReturnToMap()');assert.equal(G.run('CIRCUIT.run.active'),true);
  tap(G,'mapBack');tap(G,'homeContinueCircuit');assert.equal(G.run('mapScreen.classList.contains("hide")'),true,'Continue goes straight back to the run');
  assert.equal(G.run('circuitView'),'offer');assert.equal(G.run('CIRCUIT.canSwap()'),true);
  assert.equal(G.run('CIRCUIT.run.offer.used'),false);assert.equal(G.run('CIRCUIT.run.wins'),1);
});

test('a selected matchup saves a pregame checkpoint and Continue restarts it with no live score or play state',()=>{
  const storage={},A=game(storage);assert.equal(A.run('CIRCUIT.start("park")'),true);assert.equal(A.run('CIRCUIT.markSelected()'),true);
  A.run('CIRCUIT.run.inGame=true;g.score=[4,2];g.p[0].x=73');
  const raw=JSON.parse(storage[RUN]);assert.equal(raw.v,1);assert.equal(raw.run.where,'park');assert.equal(raw.run.selected,true);
  assert.equal(raw.run.team.length,3);assert.ok(raw.run.team[0].ratings);assert.ok(raw.run.team[0].look);
  const B=game(storage);assert.equal(B.run('CIRCUIT.run.active'),false,'cold launch waits on Home');assert.equal(B.run('g.active'),false);
  B.el['#homeContinueCircuit'].onclick();assert.equal(B.run('mapScreen.classList.contains("hide")'),true,'no map detour');
  assert.equal(B.run('homeScreen.classList.contains("hide")'),true,'Continue dismisses Home before showing the matchup');
  assert.equal(B.run('modeScreen.classList.contains("hide")'),true);assert.equal(B.run('matchupScreen.classList.contains("hide")'),false);
  assert.equal(B.run('CIRCUIT.run.active'),true);assert.equal(B.run('CIRCUIT.run.where'),'park');
  assert.equal(B.run('CIRCUIT.run.inGame'),false);assert.equal(B.run('g.score[0]'),0);assert.notEqual(B.run('g.p[0].x'),73);
  assert.equal(B.run('matchupView'),'your');
});

test('Quick Game leaves a saved Circuit checkpoint byte-identical and does not auto-resume it',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.start('park');CIRCUIT.markSelected()");
  const before=storage[RUN],B=game(storage);assert.equal(B.run('CIRCUIT.run.active'),false);
  B.el['#homeQuick'].onclick();assert.equal(storage[RUN],before);assert.equal(B.run('CIRCUIT.run.active'),false);
  assert.equal(B.run('matchupView'),'your');
});

test('a win and pending recruit offer survive reload; consuming it once advances the saved checkpoint',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.start('park')");finish(A,true);
  assert.equal(A.run('CIRCUIT.canSwap()'),true);assert.equal(JSON.parse(storage[RUN]).run.offer.used,false);
  const B=game(storage);B.el['#homeContinueCircuit'].onclick();B.el['#mapPlay'].onclick();assert.equal(B.run('CIRCUIT.canSwap()'),true);
  assert.equal(B.run('CIRCUIT.swap(0,0)'),true);assert.equal(B.run('CIRCUIT.swap(1,1)'),false);
  assert.equal(B.run('CIRCUIT.run.game'),1);assert.equal(JSON.parse(storage[RUN]).run.offer.used,true);
  const C=game(storage);C.el['#homeContinueCircuit'].onclick();C.el['#mapPlay'].onclick();assert.equal(C.run('CIRCUIT.canSwap()'),false);
  assert.equal(C.run('CIRCUIT.run.game'),1);assert.equal(C.run('CIRCUIT.run.team[0].name'),JSON.parse(storage[RUN]).run.team[0].name);
});

test('a recorded loss removes Continue and a restart cannot recover the lost attempt',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.start('park')");finish(A,false);
  assert.equal(A.run('CIRCUIT.run.over'),'lost');assert.equal(storage[RUN],undefined);
  const B=game(storage);assert.equal(B.run('CIRCUIT.savedRun().available'),false);
  assert.equal(B.run('CIRCUIT.start("park")'),true);assert.equal(B.run('CIRCUIT.run.wins'),0);
});

test('Park, Rec, and Underpass clears and venue unlocks survive a fresh boot; legacy unlocks imply earlier clears',()=>{
  const storage={},P=game(storage);clearPark(P);
  assert.equal(P.run('PROGRESS.cleared("park")'),true);assert.equal(P.run('PROGRESS.unlocked("rec")'),true);
  assert.deepEqual(JSON.parse(storage['wgn-progress']),{v:1,unlocked:['rec']});
  let R=game(storage);assert.equal(R.run('PROGRESS.cleared("park")'),true);assert.equal(R.run('PROGRESS.unlocked("rec")'),true);
  clearRec(R);assert.equal(R.run('PROGRESS.cleared("rec")'),true);assert.equal(R.run('PROGRESS.unlocked("underpass")'),true);
  const U=game(storage);assert.equal(U.run('PROGRESS.cleared("rec")'),true);assert.equal(U.run('PROGRESS.unlocked("underpass")'),true);
  U.run("CIRCUIT.start('underpass')");winRec(U,0);winRec(U,1);assert.equal(U.run("CIRCUIT.choose('boss')"),true);finish(U,true);
  const V=game(storage);assert.equal(V.run('PROGRESS.cleared("underpass")'),true);
  V.run('showHomeMap("map")');assert.equal(V.el['#mapParkState'].textContent,'Cleared');
  assert.equal(V.el['#mapRecState'].textContent,'Cleared');assert.equal(V.el['#mapUnderpassState'].textContent,'Cleared');
  assert.equal(game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'}).run('PROGRESS.cleared("park")'),true);
  const old={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1'};
  const L=game(old);assert.equal(L.run('PROGRESS.cleared("rec")'),true);assert.equal(L.run('PROGRESS.cleared("underpass")'),false);
});

test('corrupt and unknown future checkpoints are ignored without auto-resume',()=>{
  for(const value of ['not-json','{"v":2,"run":{}}','{"v":1,"run":{"where":"moon"}}']){
    const storage={[RUN]:value},G=game(storage);assert.equal(G.run('CIRCUIT.savedRun().available'),false,value);
    assert.equal(G.run('CIRCUIT.resume()'),false,value);assert.equal(G.run('CIRCUIT.run.active'),false);
  }
});

test('a blocked checkpoint write leaves play available and reports that it was not saved',()=>{
  const storage={__failWrites:true},G=game(storage);assert.equal(G.run("CIRCUIT.start('park')"),true);
  assert.equal(G.run('CIRCUIT.run.active'),true);assert.equal(G.run('CIRCUIT.saveStatus()'),'failed');
  assert.match(G.run('CIRCUIT.saveMessage()'),/couldn't save/i);assert.equal(storage[RUN],undefined);
  const reload=game(storage);assert.equal(reload.run('CIRCUIT.savedRun().available'),false);
});

test('blocked writes keep an already-earned result playable in this session without claiming it was saved',()=>{
  const storage={},G=game(storage);G.run("CIRCUIT.start('park')");finish(G,true);
  const savedOffer=JSON.parse(storage[RUN]);storage.__failWrites=true;
  assert.equal(G.run('CIRCUIT.keep()'),true);assert.equal(G.run('CIRCUIT.run.game'),1);
  assert.equal(G.run('CIRCUIT.run.offer.used'),true);assert.match(G.run('CIRCUIT.saveMessage()'),/couldn't save/i);
  assert.equal(JSON.parse(storage[RUN]).revision,savedOffer.revision,'the old checkpoint was not partially changed');
});

test('a stale tab cannot overwrite a newer checkpoint or delete it after a stale result',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.start('park');CIRCUIT.markSelected();CIRCUIT.run.inGame=true");
  const B=game(storage);assert.equal(B.run('CIRCUIT.resume()'),true);B.run('CIRCUIT.run.inGame=true');B.run('CIRCUIT.gameOver([7,0])');
  const current=storage[RUN],revision=JSON.parse(current).revision;
  A.run('CIRCUIT.gameOver([0,7])');assert.equal(storage[RUN],current);assert.equal(A.run('CIRCUIT.saveStatus()'),'conflict');
  assert.equal(JSON.parse(storage[RUN]).revision,revision);assert.equal(JSON.parse(storage[RUN]).run.offer.used,false);
});

test('New Run requires confirmation; Cancel keeps the old save and confirmation replaces only the attempt',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},A=game(storage);A.run("CIRCUIT.start('park');CIRCUIT.markSelected()");
  const previous=storage[RUN],B=game(storage);tap(B,'homeCircuit');tap(B,'mapLocationRec');tap(B,'mapPlay');
  assert.equal(storage[RUN],previous);assert.equal(B.run('CIRCUIT.run.active'),false);
  B.el['#runReplaceCancel'].onclick();assert.equal(storage[RUN],previous);
  tap(B,'mapPlay');B.el['#runReplaceYes'].onclick();
  assert.notEqual(storage[RUN],previous);assert.equal(B.run('CIRCUIT.run.active'),true);
  assert.equal(B.run('CIRCUIT.run.where'),'rec');assert.equal(B.run('CIRCUIT.run.wins'),0);
});

test('Quit Run asks first, Cancel preserves the checkpoint, and confirmation restores the Quick Game roster',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.start('park');CIRCUIT.markSelected()");const before=storage[RUN];
  A.run('leaveCircuit()');assert.equal(storage[RUN],before);assert.equal(A.run('CIRCUIT.run.active'),true);
  A.el['#runReplaceCancel'].onclick();assert.equal(storage[RUN],before);
  A.run('leaveCircuit()');A.el['#runReplaceYes'].onclick();
  assert.equal(storage[RUN],undefined);assert.equal(A.run('CIRCUIT.run.active'),false);
  assert.equal(A.run('ROSTER[0].jersey'),5);assert.equal(A.run('matchupData.teams[1].name'),'Red');
});

test('a failure to clear after a loss is reported instead of claiming the attempt was erased',()=>{
  const storage={},G=game(storage);G.run("CIRCUIT.start('park')");storage.__failRemovals=true;finish(G,false);
  assert.equal(G.run('CIRCUIT.saveStatus()'),'lossClearFailed');assert.match(G.run('CIRCUIT.saveMessage()'),/may return|could not clear/i);
  assert.ok(storage[RUN]);assert.equal(G.run('CIRCUIT.run.over'),'lost');
});
