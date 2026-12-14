// The Rec campaign experiment: a local matchup picker. Beat any TWO distinct locals in one attempt to unlock a single-game boss;
// the third local stays optional; one first-win recruit offer per local; any loss ends the attempt and clears its state; a boss
// win clears The Rec (no boss recruit, no Night Court). The Park, Quick Game and Night Court are unchanged.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const UNLOCKED='{"v":1,"unlocked":["rec"]}';
const game=(store={'wgn-progress':UNLOCKED})=>load(DIST,{preset:'player-roles',storage:store});
// Play the chosen matchup to a decided result through the real pregame Play + win flow (seeded outcome, same fixture as circuit tests).
function finish(G,blueWins){G.run(`matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=${blueWins?0:1};g.score=${blueWins?'[6,4]':'[5,6]'};next('fixture',1);winMenu(1);winMenu(1e9)`);}
const names=G=>J(G,'ROSTER.slice(0,3).map(p=>p.name)'),reds=G=>J(G,'ROSTER.slice(3).map(p=>p.name)'),state=G=>J(G,'CIRCUIT.recState()');
const locals=G=>J(G,'WGN.circuit.rec.opponents.map(o=>o.name)');
function winLocal(G,i,then='keep'){assert.equal(G.run(`CIRCUIT.choose(${i})`),true,'choose local '+i);finish(G,true);assert.equal(G.run('circuitView'),'offer');
  if(then==='keep')assert.equal(G.run('CIRCUIT.keep()'),true);}

// ---- focused acceptance (written first) ----
test('two distinct local wins unlock the boss; one win or a repeat does not',()=>{
  const G=game();assert.equal(G.run("CIRCUIT.start('rec')"),true);
  assert.equal(G.run("CIRCUIT.choose('boss')"),false,'boss locked at the start');
  winLocal(G,1);assert.equal(state(G).qualified,false);assert.equal(G.run("CIRCUIT.choose('boss')"),false,'one win is not enough');
  assert.equal(G.run('CIRCUIT.choose(1)'),false,'a cleared local cannot be replayed');
  winLocal(G,2);assert.equal(state(G).qualified,true);assert.deepEqual(state(G).cleared.sort(),[1,2]);
  assert.equal(G.run("CIRCUIT.choose('boss')"),true,'two distinct wins open the boss');
  assert.deepEqual(reds(G),J(G,'WGN.circuit.rec.boss.players.map(p=>p.name)'));});

test('a local loss ends the attempt and clears qualification, cleared locals and recruits',()=>{
  const G=game(),entry=names(G);G.run("CIRCUIT.start('rec')");
  G.run('CIRCUIT.choose(0)');finish(G,true);assert.equal(G.run('CIRCUIT.swap(0,0)'),true);assert.notDeepEqual(names(G),entry,'recruited');
  G.run('CIRCUIT.choose(2)');finish(G,false);
  assert.equal(G.run('CIRCUIT.run.over'),'lost');assert.equal(G.run('circuitView'),'lost');
  const s=state(G);assert.deepEqual(s.cleared,[]);assert.equal(s.qualified,false);assert.deepEqual(J(G,'CIRCUIT.run.team.map(p=>p.name)'),entry,'recruits cleared');
  assert.equal(G.run('CIRCUIT.choose(1)'),false,'no play after a loss until restart');});

test('a boss loss ends the attempt and clears the same state',()=>{
  const G=game(),entry=names(G);G.run("CIRCUIT.start('rec')");winLocal(G,0,'none');G.run('CIRCUIT.swap(1,1)');winLocal(G,1);
  assert.equal(G.run("CIRCUIT.choose('boss')"),true);finish(G,false);
  assert.equal(G.run('CIRCUIT.run.over'),'lost');const s=state(G);assert.deepEqual(s.cleared,[]);assert.equal(s.qualified,false);
  assert.deepEqual(J(G,'CIRCUIT.run.team.map(p=>p.name)'),entry);});

// ---- deterministic flow checks ----
test('qualification is order-independent across every pair of distinct locals',()=>{
  for(const [a,b] of [[0,1],[1,0],[0,2],[2,0],[1,2],[2,1]]){const G=game();G.run("CIRCUIT.start('rec')");winLocal(G,a);winLocal(G,b);
    assert.equal(state(G).qualified,true,a+','+b);assert.equal(G.run("CIRCUIT.choose('boss')"),true,a+','+b);}});

test('recruiting: one offer per first local win, from that actual trio, keep or swap before the next pick; never repeated',()=>{
  const G=game();G.run("CIRCUIT.start('rec')");G.run('CIRCUIT.choose(2)');finish(G,true);
  assert.deepEqual(J(G,'CIRCUIT.beaten().players.map(p=>p.name)'),J(G,'WGN.circuit.rec.opponents[2].players.map(p=>p.name)'));
  assert.equal(G.run('CIRCUIT.choose(0)'),false,'resolve the offer (keep or swap) before the next matchup');
  assert.equal(G.run('CIRCUIT.swap(2,1)'),true);assert.equal(G.run('circuitView'),'offer','pure call; the screen moves on its tap handler');
  assert.equal(G.run('CIRCUIT.canSwap()'),false,'no repeat offer');assert.equal(G.run('CIRCUIT.swap(0,0)'),false);
  const carried=names(G);G.run('CIRCUIT.choose(0)');assert.deepEqual(names(G),carried,'current trio carries into the next match');
  finish(G,true);assert.equal(G.run('CIRCUIT.keep()'),true,'keep is the other choice');assert.equal(G.run('CIRCUIT.canSwap()'),false);
  assert.deepEqual(names(G),carried);
  G.run("CIRCUIT.choose('boss')");finish(G,true);assert.equal(G.run('CIRCUIT.run.over'),'cleared');assert.equal(G.run('CIRCUIT.canSwap()'),false,'no boss recruit');});

test('the third local stays optional before the boss, with real risk; three wins still allow the boss',()=>{
  const A=game();A.run("CIRCUIT.start('rec')");winLocal(A,0);winLocal(A,1);
  const s=state(A);assert.equal(s.qualified,true);assert.deepEqual(s.choices.map(c=>c.available),[false,false,true]);assert.equal(s.boss.available,true);
  winLocal(A,2);assert.deepEqual(state(A).choices.map(c=>c.available),[false,false,false]);assert.equal(A.run("CIRCUIT.choose('boss')"),true);
  const B=game();B.run("CIRCUIT.start('rec')");winLocal(B,0);winLocal(B,1);B.run('CIRCUIT.choose(2)');finish(B,false);
  assert.equal(B.run('CIRCUIT.run.over'),'lost','an optional local loss still ends the attempt');assert.equal(state(B).qualified,false);});

test('restart is a new Rec attempt from the entry trio: not a boss replay, Rec stays unlocked, not sent back to The Park',()=>{
  const store={'wgn-progress':UNLOCKED},G=game(store),entry=names(G);G.run("CIRCUIT.start('rec')");winLocal(G,0,'none');G.run('CIRCUIT.swap(0,0)');
  winLocal(G,1);G.run("CIRCUIT.choose('boss')");finish(G,false);
  G.run("CIRCUIT.start(CIRCUIT.run.where)");assert.equal(G.run('CIRCUIT.run.where'),'rec');assert.deepEqual(names(G),entry);
  const s=state(G);assert.deepEqual(s.cleared,[]);assert.equal(s.qualified,false);assert.equal(G.run("CIRCUIT.choose('boss')"),false,'boss locked again');
  assert.equal(G.run("PROGRESS.unlocked('rec')"),true);assert.equal(store['wgn-progress'],UNLOCKED);});

test('a boss win clears The Rec: no recruit, no new unlock, Night Court stays inert; Quick Game restored on leaving',()=>{
  const store={'wgn-progress':UNLOCKED},G=game(store),quick=J(G,'{r:ROSTER,t:matchupData.teams}');G.run("CIRCUIT.start('rec')");winLocal(G,0);winLocal(G,1);
  G.run("CIRCUIT.choose('boss')");finish(G,true);assert.equal(G.run('CIRCUIT.run.over'),'cleared');assert.equal(G.run('circuitView'),'cleared');
  assert.equal(G.run('CIRCUIT.run.offer'),null);assert.equal(store['wgn-progress'],UNLOCKED);assert.equal(G.run("PROGRESS.unlocked('night')"),false);
  G.run('CIRCUIT.quit()');assert.deepEqual(J(G,'{r:ROSTER,t:matchupData.teams}'),quick);});

test('boss: authored Rec identity (size, screens, boards) from ratings and plan weights, inside The Park rating band',()=>{
  const G=game(),B=J(G,'WGN.circuit.rec.boss'),park=J(G,'WGN.circuit.opponents'),K=['three','defense','rebounding'];
  const mean=t=>t.players.reduce((s,p)=>s+K.reduce((a,k)=>a+p.ratings[k],0),0)/(t.players.length*K.length),pm=park.map(mean);
  assert.ok(mean(B)>=Math.min(...pm)&&mean(B)<=Math.max(...pm),'mean '+mean(B).toFixed(1));
  const boards=t=>t.players.reduce((s,p)=>s+p.ratings.rebounding,0)/3;assert.ok(boards(B)>=Math.max(...[...park,...J(G,'WGN.circuit.rec.opponents')].map(boards)),'best boards');
  assert.ok(B.tendency.pool.screen>1&&B.tendency.pool.screen<=G.run('CFG.recLeanMax'),'leans on screens');
  for(const k of ['offense','defense','pool'])for(const v of Object.values(B.tendency[k]))assert.ok(v>=G.run('CFG.recLeanMin')&&v<=G.run('CFG.recLeanMax'));
  G.run("CIRCUIT.start('rec')");winLocal(G,0);winLocal(G,1);G.run("CIRCUIT.choose('boss')");assert.deepEqual(J(G,'circuitTendency()'),B.tendency,'boss plays through its hidden plan weights');});

test('The Park keeps its three-game flow and unlock; Quick Game has no tendency; Night Court is not a place',()=>{
  const store={},G=game(store);G.run("CIRCUIT.start('park')");
  for(let k=0;k<3;k++){finish(G,true);if(k<2)assert.equal(G.run('CIRCUIT.keep()'),true);}
  assert.equal(G.run('CIRCUIT.run.over'),'cleared');assert.equal(G.run('CIRCUIT.run.unlock'),'saved');assert.equal(G.run("CIRCUIT.choose(0)"),false,'no picker in The Park');
  assert.equal(load(DIST,{preset:'player-roles'}).run('circuitTendency()'),null);assert.equal(G.run("CIRCUIT.start('night')"),false);});
