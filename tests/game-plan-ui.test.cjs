const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),Module=require('module');
const {load}=require('./harness.cjs');const DIST=path.join(__dirname,'../dist/who-got-next.html');
function withFlag(){return load(DIST,{preset:'player-roles'});}
test('game-plan controls are disabled until gameplay integration opts in',()=>{const G=load(DIST,{preset:'v0.17'});G.run("matchupView='faceoff';renderMatchup()");assert.equal(G.el['#gamePlan'].hidden,true);assert.equal(G.run('JSON.stringify(getGamePlan())'),'{"offense":"space","defense":"balanced"}');});
test('enabled controls retain choices through navigation without changing simulation',()=>{const G=withFlag();G.run("matchupView='faceoff';renderMatchup()");assert.equal(G.el['#gamePlan'].hidden,false);const before=G.run('JSON.stringify({score:g.score,carry:g.carry,clock:g.clock,roster:ROSTER})');G.el['#offenseNext'].onclick();G.el['#defensePrev'].onclick();assert.equal(G.run('JSON.stringify(getGamePlan())'),'{"offense":"cut","defense":"no-threes"}');assert.equal(G.el['#offenseValue'].textContent,'Cut to the Rim');G.run("matchupView='your';renderMatchup()");assert.equal(G.el['#gamePlan'].hidden,true);G.run("matchupView='faceoff';renderMatchup()");assert.equal(G.el['#gamePlan'].hidden,false);assert.equal(G.run('JSON.stringify(getGamePlan())'),'{"offense":"cut","defense":"no-threes"}');assert.equal(G.run('JSON.stringify({score:g.score,carry:g.carry,clock:g.clock,roster:ROSTER})'),before);G.el['#offensePrev'].onclick();G.el['#defenseNext'].onclick();assert.equal(G.run('JSON.stringify(getGamePlan())'),'{"offense":"space","defense":"balanced"}');});
test('picker choices latch at Quick Play and later circuit Play without midgame leakage',()=>{
  const G=withFlag();G.el['#offenseNext'].onclick();G.el['#defenseNext'].onclick();G.run('matchupPlay.onclick()');
  assert.equal(G.run('JSON.stringify(g.plan)'),'{"offense":"cut","defense":"no-threes"}');assert.equal(G.run('Object.isFrozen(g.plan)'),true);
  G.run("setGamePlan({offense:'space',defense:'balanced'})");assert.equal(G.run('JSON.stringify(g.plan)'),'{"offense":"cut","defense":"no-threes"}');
  const C=withFlag();C.run('CIRCUIT.start()');C.el['#offenseNext'].onclick();C.el['#defenseNext'].onclick();C.run('matchupPlay.onclick()');
  assert.equal(C.run('JSON.stringify(g.plan)'),'{"offense":"cut","defense":"no-threes"}');
  C.run("g.possession=0;g.score=[6,4];next('fixture',1);winMenu(1);winMenu(1e9);CIRCUIT.keep()");
  C.el['#offenseNext'].onclick();C.run('matchupPlay.onclick()');assert.equal(C.run('JSON.stringify([CIRCUIT.run.game,g.plan])'),'[1,{"offense":"space","defense":"no-threes"}]');
});
