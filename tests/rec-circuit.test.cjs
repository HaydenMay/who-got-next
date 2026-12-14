// The Rec (review candidate): device-local unlock after a verified Park clear, a fresh Rec run on The Park's flow, roster invariants,
// and hidden bounded tendencies. Real build (player-roles); games are finished with the same rapid fixture as circuit.test.cjs.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={})=>load(DIST,{preset:'player-roles',storage});
function finish(G,blueWins){G.run(`matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=${blueWins?0:1};g.score=${blueWins?'[6,4]':'[5,6]'};next('fixture',1);winMenu(1);winMenu(1e9)`);}
const team=G=>J(G,'ROSTER.slice(0,3)'),names=G=>J(G,'ROSTER.slice(0,3).map(p=>p.name)'),reds=G=>J(G,'ROSTER.slice(3).map(p=>p.name)');
function clearPark(G){G.run("CIRCUIT.start('park')");finish(G,true);G.run('CIRCUIT.keep()');finish(G,true);G.run('CIRCUIT.keep()');finish(G,true);assert.equal(G.run('CIRCUIT.run.over'),'cleared');}

test('locked by default; a verified Park clear unlocks The Rec on this device (versioned) and it survives a reload',()=>{
  const store={},G=game(store);assert.equal(G.run("PROGRESS.unlocked('rec')"),false);assert.equal(G.run("CIRCUIT.start('rec')"),false,'cannot start while locked');
  clearPark(G);assert.equal(G.run("PROGRESS.unlocked('rec')"),true);assert.deepEqual(JSON.parse(store['wgn-progress']),{v:1,unlocked:['rec']});
  assert.equal(G.run('CIRCUIT.run.unlock'),'saved');
  const R=game(store);assert.equal(R.run("PROGRESS.unlocked('rec')"),true,'after reload');assert.equal(R.run('CIRCUIT.run.active'),false,'no active-run save');
  assert.equal(R.run("PROGRESS.unlocked('night')"),false,'Night Court stays locked');});

test('a Park loss, an abandon, Quick Game or a Rec clear never unlock anything; bad or foreign saves read as locked',()=>{
  const s1={},A=game(s1);A.run("CIRCUIT.start('park')");finish(A,true);A.run('CIRCUIT.keep()');finish(A,true);A.run('CIRCUIT.keep()');finish(A,false);
  assert.equal(A.run('CIRCUIT.run.over'),'lost');assert.equal(A.run("PROGRESS.unlocked('rec')"),false);assert.equal(s1['wgn-progress'],undefined);
  const s2={},B=game(s2);B.run("CIRCUIT.start('park')");finish(B,true);B.run('CIRCUIT.keep()');finish(B,true);B.run('CIRCUIT.quit()');assert.equal(B.run("PROGRESS.unlocked('rec')"),false);
  B.run("g.possession=0;g.score=[6,0];next('x',1)");assert.equal(B.run("PROGRESS.unlocked('rec')"),false,'quick play win');
  for(const bad of ['nope','{"v":2,"unlocked":["rec"]}','{"v":1,"unlocked":"rec"}','{"v":1,"unlocked":["night"]}'])assert.equal(game({'wgn-progress':bad}).run("PROGRESS.unlocked('rec')"),false,bad);
  const s3={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},C=game(s3);C.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(C,true);C.run('CIRCUIT.keep();CIRCUIT.choose(1)');finish(C,true);C.run("CIRCUIT.keep();CIRCUIT.choose('boss')");finish(C,true);
  assert.equal(C.run('CIRCUIT.run.over'),'cleared');assert.deepEqual(JSON.parse(s3['wgn-progress']),{v:1,unlocked:['rec']},'a Rec clear unlocks nothing new');assert.equal(C.run("PROGRESS.unlocked('night')"),false);});

test('a failed write is reported honestly; the unlock holds for this page only',()=>{
  const store={__failWrites:true},G=game(store);clearPark(G);assert.equal(G.run('CIRCUIT.run.unlock'),'failed');assert.equal(G.run("PROGRESS.unlocked('rec')"),true,'this page');
  assert.match(G.run('circuitUnlockNote()'),/couldn.t save/i);assert.equal(game({}).run("PROGRESS.unlocked('rec')"),false,'not on a reload');});

test('a Rec attempt: original trio, picked local games, same rules, recruit or keep after a local win, a loss ends it',()=>{
  const G=game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'}),base=names(G);assert.equal(G.run("CIRCUIT.start('rec')"),true);
  assert.deepEqual(names(G),base,'original trio');const rec=J(G,'WGN.circuit.rec.opponents.map(o=>o.players.map(p=>p.name))');assert.equal(rec.length,3);
  assert.equal(G.run('CIRCUIT.choose(0)'),true);assert.deepEqual(reds(G),rec[0]);
  assert.equal(G.run('matchupData.teams[1].name'),J(G,'WGN.circuit.rec.opponents[0].name'));
  G.run('matchupPlay.onclick();for(let i=0;i<3;i++)update(1/60)');assert.equal(G.run('g.possession'),0,'Blue starts');assert.equal(G.run('CFG.winScore'),7);assert.equal(G.run('CFG.winBy'),2);
  G.run(`g.possession=0;g.score=[6,4];next('fixture',1);winMenu(1);winMenu(1e9)`);assert.equal(G.run('circuitView'),'offer');assert.deepEqual(J(G,'CIRCUIT.beaten().players.map(p=>p.name)'),rec[0]);
  assert.equal(G.run('CIRCUIT.swap(1,2)'),true);G.run('CIRCUIT.choose(1)');assert.deepEqual(reds(G),rec[1]);finish(G,false);assert.equal(G.run('CIRCUIT.run.over'),'lost');assert.equal(G.run('circuitView'),'lost');});

test('no roster leakage: a Rec recruit never reaches the next run, The Park or Quick Game',()=>{
  const G=game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'}),quick=J(G,'{r:ROSTER,t:matchupData.teams}'),base=team(G);
  G.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(G,true);G.run('CIRCUIT.swap(0,0)');assert.notDeepEqual(team(G),base);G.run('CIRCUIT.choose(1)');finish(G,false);
  G.run("CIRCUIT.start(CIRCUIT.run.where)");assert.deepEqual(team(G),base,'New Run: original trio');G.run('CIRCUIT.quit()');assert.deepEqual(J(G,'{r:ROSTER,t:matchupData.teams}'),quick,'Quick Game restored');
  G.run("CIRCUIT.start('park')");assert.deepEqual(team(G),base,'Park starts clean');assert.deepEqual(reds(G),['Pop','Flash','Tank']);});

test('no duplicate stable identity on your team: a swap that would add a name already there is refused',()=>{
  const G=game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'});G.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");finish(G,true);const b=J(G,'CIRCUIT.beaten().players[0].name');
  G.run(`CIRCUIT.run.team[2]=CIRCUIT.clone(CIRCUIT.beaten().players[0])`);const t0=team(G);   // (test setup: the same man already on the team)
  assert.equal(G.run('CIRCUIT.swap(0,0)'),false,'duplicate refused');assert.equal(G.run('CIRCUIT.canSwap()'),true,'the offer is still open');
  assert.equal(G.run('CIRCUIT.swap(0,2)'),true,'replacing that same slot is fine');assert.equal(new Set(J(G,'CIRCUIT.run.team.map(p=>p.name)')).size,3);});

test('Rec tendencies are hidden, bounded multipliers; ratings stay within The Park band (no inflation)',()=>{
  const G=game({'wgn-progress':'{"v":1,"unlocked":["rec"]}'});const park=J(G,'WGN.circuit.opponents'),rec=J(G,'WGN.circuit.rec.opponents'),K=['three','defense','rebounding'];
  const mean=t=>t.players.reduce((s,p)=>s+K.reduce((a,k)=>a+p.ratings[k],0),0)/(t.players.length*K.length),pm=park.map(mean);
  for(const t of rec){assert.ok(mean(t)>=Math.min(...pm)&&mean(t)<=Math.max(...pm),t.name+' mean '+mean(t).toFixed(1));assert.ok(t.tendency,t.name+' has a tendency');
    for(const k of ['offense','defense','pool'])for(const v of Object.values(t.tendency[k]||{}))assert.ok(v>=G.run('CFG.recLeanMin')&&v<=G.run('CFG.recLeanMax'),t.name+' '+k);}
  const names=[...park,...rec].flatMap(t=>t.players.map(p=>p.name));assert.equal(new Set(names).size,names.length,'unique stable identities');
  G.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");G.run('matchupPlay.onclick()');const w=J(G,"redPlanWeights('offense')"),q=load(DIST,{preset:'player-roles'});const w0=J(q,"redPlanWeights('offense')");
  assert.notDeepEqual(w,w0,'the Rec opponent leans');const tq=J(q,'circuitTendency()');assert.equal(tq,null,'Quick Game: no tendency');
  assert.equal(G.run("matchupScreen.textContent.includes('tendency')"),false,'never shown');});
