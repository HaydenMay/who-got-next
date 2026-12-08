// Circuit run (src/ui/circuit.js + src/config/circuit.js) through the real build, preset player-roles.
// Deterministic rapid fixture (tests only): a game is "played" by tapping the real pregame Play, then scoring the last
// bucket through next() and letting the real winMenu hand the finished game to the circuit.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=()=>load(DIST,{preset:'player-roles'});
// finish one circuit game: blueWins -> 7-4, else 5-7
function finish(G,blueWins){G.run(`matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=${blueWins?0:1};g.score=${blueWins?'[6,4]':'[5,6]'};next('fixture',1);winMenu(1);winMenu(1e9)`);}
const team=G=>J(G,'ROSTER.slice(0,3)'),reds=G=>J(G,'ROSTER.slice(3).map(p=>p.name)');

test('quick play is untouched: entering and leaving a run restores roster and pregame names',()=>{const G=game();
  const before=J(G,'{r:ROSTER,t:matchupData.teams}');G.run('CIRCUIT.start()');assert.deepEqual(reds(G),['Pop','Flash','Tank']);
  assert.equal(G.run('matchupData.teams[1].name'),'Rec Center Regulars');
  finish(G,true);G.run('CIRCUIT.swap(0,1)');G.run('CIRCUIT.quit()');
  assert.deepEqual(J(G,'{r:ROSTER,t:matchupData.teams}'),before);assert.equal(G.run('CIRCUIT.run.active'),false);});

test('a finished game counts only once, and only if it was started from the circuit pregame',()=>{const G=game();G.run('CIRCUIT.start()');
  G.run("g.possession=0;g.score=[6,0];next('x',1)");assert.equal(G.run('circuitAfterGame()'),false);assert.equal(G.run('CIRCUIT.run.wins'),0);
  finish(G,true);assert.equal(G.run('CIRCUIT.run.wins'),1);assert.equal(G.run('circuitAfterGame()'),false);assert.equal(G.run('CIRCUIT.run.wins'),1);});

test('a loss ends the run: no swap, no keep, team unchanged',()=>{const G=game();G.run('CIRCUIT.start()');const t0=team(G);
  finish(G,true);G.run('CIRCUIT.keep()');finish(G,false);
  assert.deepEqual(J(G,'{over:CIRCUIT.run.over,wins:CIRCUIT.run.wins,can:CIRCUIT.canSwap()}'),{over:'lost',wins:1,can:false});
  assert.equal(G.run('circuitView'),'lost');assert.equal(G.run('CIRCUIT.swap(0,1)'),false);assert.equal(G.run('CIRCUIT.keep()'),false);assert.deepEqual(team(G),t0);});

test('Keep My Team: one call advances, a double tap does nothing more',()=>{const G=game();G.run('CIRCUIT.start()');const t0=team(G);
  finish(G,true);assert.equal(G.run('circuitView'),'offer');assert.equal(G.run('CIRCUIT.keep()'),true);assert.equal(G.run('CIRCUIT.keep()'),false);
  assert.equal(G.run('CIRCUIT.swap(0,1)'),false);assert.equal(G.run('CIRCUIT.run.game'),1);assert.deepEqual(team(G),t0);assert.deepEqual(reds(G),['Glue','Wall','Jet']);});

test('swap: only from the team just beaten; bad input and double confirm do not mutate',()=>{const G=game();G.run('CIRCUIT.start()');const t0=team(G);
  finish(G,true);
  for(const bad of ['CIRCUIT.swap(0,3)','CIRCUIT.swap(0,-1)','CIRCUIT.swap(5,1)']){assert.equal(G.run(bad),false,bad);assert.deepEqual(team(G),t0);}
  assert.equal(G.run('CIRCUIT.swap(0,1)'),true);assert.equal(G.run('CIRCUIT.swap(1,2)'),false);assert.equal(G.run('CIRCUIT.keep()'),false);
  const t=team(G);assert.equal(t.length,3);assert.deepEqual(t[0],t0[0]);assert.deepEqual(t[2],t0[2]);
  assert.deepEqual({n:t[1].displayName,j:t[1].jersey,s:t[1].skin,l:t[1].look,r:t[1].role,ra:t[1].ratings},{n:'#22 Pop',j:22,s:1,l:'bald',r:'stretch',ra:{three:70,defense:50,rebounding:84}});
  assert.deepEqual(reds(G),['Glue','Wall','Jet']);});

test('the recruit plays as Blue in the next game with his own ratings and role; label follows',()=>{const G=game();G.run('CIRCUIT.start()');finish(G,true);G.run('CIRCUIT.swap(0,1)');
  G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60)');
  assert.deepEqual(J(G,"[roleOf(1),PR(1,'three'),PR(1,'defense'),rebRating(1),roleOf(4),PR(4,'defense'),g.mode,g.score]"),['stretch',70,50,84,'stopper',94,'game',[0,0]]);
  assert.equal(G.run('rosterLabel(matchupRoster[1])'),'#22 Pop');});

test('three wins clear the run; no swap after game 3; a new run resets everything',()=>{const G=game();G.run('CIRCUIT.start()');const t0=team(G);
  finish(G,true);G.run('CIRCUIT.swap(1,2)');finish(G,true);G.run('CIRCUIT.swap(2,1)');assert.deepEqual(reds(G),['Ice','Tower','Lock']);
  finish(G,true);assert.deepEqual(J(G,'{over:CIRCUIT.run.over,wins:CIRCUIT.run.wins,can:CIRCUIT.canSwap(),offer:CIRCUIT.run.offer}'),{over:'cleared',wins:3,can:false,offer:null});
  assert.equal(G.run('circuitView'),'cleared');assert.deepEqual(team(G).map(p=>p.jersey),[5,2,9]);
  G.run('CIRCUIT.start()');assert.deepEqual(team(G),t0);assert.deepEqual(J(G,'[CIRCUIT.run.game,CIRCUIT.run.wins,CIRCUIT.run.over]'),[0,0,null]);assert.deepEqual(reds(G),['Pop','Flash','Tank']);});

test('recruit data retains sidegrades and the known Glue-versus-Average upgrade',()=>{const G=game();
  const D=J(G,'WGN.circuit'),base=J(G,'ROSTER.slice(0,3)'),K=['three','defense','rebounding'];
  const dom=(a,b)=>K.every(k=>a.ratings[k]>=b.ratings[k])&&K.some(k=>a.ratings[k]>b.ratings[k]);
  let holders=base.slice(),upgrades=[];
  D.opponents.slice(0,-1).forEach((o,n)=>{
    for(const c of o.players)for(const h of holders)if(dom(c,h))upgrades.push([c.name,h.jersey]);
    assert.ok(o.players.some(c=>holders.some(h=>K.some(k=>c.ratings[k]>h.ratings[k]))),`opponent ${n+1} offers a sidegrade`);
    holders=holders.concat(o.players);});
  assert.deepEqual(upgrades,[['Glue',5]]);for(const o of D.opponents)assert.equal(o.players.length,3);});
test('swap comparison presents actual values and recruit-minus-current tradeoffs',()=>{const G=game();G.run('CIRCUIT.start()');finish(G,true);const rows=J(G,'comparisonRows(CIRCUIT.run.team[1],CIRCUIT.beaten().players[0])');assert.deepEqual(rows,[{name:'Shooting',old:90,incoming:70,delta:-20},{name:'Defense',old:45,incoming:50,delta:5},{name:'Rebounding',old:45,incoming:84,delta:39}]);});

test('slot zero can be replaced and begins the next game controlled with recruit data',()=>{const G=game();G.run('CIRCUIT.start()');finish(G,true);const before=team(G);assert.equal(G.run('CIRCUIT.swap(0,0)'),true);assert.equal(G.run('CIRCUIT.swap(1,0)'),false);const t=team(G);assert.deepEqual(t.slice(1),before.slice(1));assert.deepEqual({name:t[0].displayName,jersey:t[0].jersey,skin:t[0].skin,look:t[0].look,role:t[0].role,ratings:t[0].ratings},{name:'#22 Pop',jersey:22,skin:1,look:'bald',role:'stretch',ratings:{three:70,defense:50,rebounding:84}});G.run('matchupPlay.onclick();for(let i=0;i<70;i++)update(1/60)');assert.deepEqual(J(G,"[g.carry,g.control,roleOf(0),PR(0,'three'),PR(0,'defense'),rebRating(0)]"),[0,0,'stretch',70,50,84]);});
