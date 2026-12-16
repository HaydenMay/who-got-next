// Circuit draft preview through the real build (preset player-roles): map entry, saved picks, replacement, play, recruit/keep,
// legacy saves and isolation. The preview flag is switched on per test (same effect as ?procedural=1).
// Pinned to the three-rating draft (schema 2): each test seeds a schema-2 pending draft first, so these are regression fixtures for
// saved older drafts. Fresh six-rating drafts are covered by tests/six-stat-circuit.test.cjs.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),RUN='wgn-circuit-run-v1',DRAFT='wgn-circuit-draft-v1';
const OPEN={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1'};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={},on=true)=>{const G=load(DIST,{preset:'player-roles',storage});if(on)G.run('globalThis.WGN_PROCEDURAL=true');return G;};
function finish(G,won=true){G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession='+(won?'0':'1')+';g.score='+(won?'[6,4]':'[5,6]')+';next("fixture",1);winMenu(1);winMenu(1e9)');}
const toMap=(G,zone)=>{G.el['#homeCircuit'].onclick();G.el['#mapLocation'+zone[0].toUpperCase()+zone.slice(1)].onclick();G.el['#mapPlay'].onclick();};
const sum=r=>r.three+r.defense+r.rebounding;

test('map Play opens a saved, neutral three-pick draft; picks survive reload with no reroll; the third pick starts the run',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.openDraft('park',77,2)");toMap(A,'park');assert.equal(A.run('circuitView'),'draft');assert.equal(A.run('CIRCUIT.run.active'),false);
  const d0=JSON.parse(storage[DRAFT]).drafts.park;assert.deepEqual(d0.picks,[]);assert.equal(storage[RUN],undefined);
  assert.ok(d0.offers.flat().every(p=>sum(p.ratings)===150));assert.equal(A.run('pickDraft(1)'),true);
  const B=game(storage);toMap(B,'park');assert.equal(B.run('circuitView'),'draft');
  const d1=J(B,"CIRCUIT.pendingDraft('park')");assert.deepEqual(d1.offers,d0.offers);assert.deepEqual(d1.picks,[1]);
  B.run('pickDraft(2)');B.run('pickDraft(0)');assert.equal(B.run('circuitView'),'park-board');assert.equal(storage[DRAFT],undefined);
  const raw=JSON.parse(storage[RUN]);assert.equal(raw.v,3);assert.deepEqual(raw.run.draft.picks,[1,2,0]);
  assert.deepEqual(J(B,'CIRCUIT.run.team.map(p=>p.name)'),[d0.offers[0][1],d0.offers[1][2],d0.offers[2][0]].map(p=>p.name));
});

test('Park draft -> play -> recruit the actual beaten player -> keep, preserved across reloads',()=>{
  const storage={},A=game(storage);A.run("CIRCUIT.openDraft('park',2024,2)");for(const i of [0,1,2])A.run(`CIRCUIT.draftPick('park',${i})`);
  assert.equal(A.run("CIRCUIT.finishDraft('park')"),true);const d=JSON.parse(storage[RUN]).run.draft;
  assert.deepEqual(J(A,'ROSTER.slice(3).map(p=>p.name)'),d.opponents[0].map(p=>p.name));finish(A,true);
  const B=game(storage,false);B.el['#homeContinueCircuit'].onclick();B.el['#mapPlay'].onclick();assert.equal(B.run('circuitView'),'offer');
  assert.deepEqual(J(B,'CIRCUIT.beaten().players'),d.opponents[0]);assert.equal(B.run('CIRCUIT.swap(1,2)'),true);
  assert.deepEqual(J(B,'CIRCUIT.run.team[2]'),d.opponents[0][1]);finish(B,true);assert.equal(B.run('CIRCUIT.keep()'),true);
  const C=game(storage);C.el['#homeContinueCircuit'].onclick();C.el['#mapPlay'].onclick();assert.deepEqual(J(C,'CIRCUIT.run.team'),J(B,'CIRCUIT.run.team'));
  assert.deepEqual(J(C,'ROSTER.slice(3).map(p=>p.name)'),d.opponents[2].map(p=>p.name));finish(C,true);assert.equal(C.run('CIRCUIT.run.over'),'cleared');
});

test('a confirmed replacement opens the draft but the saved run stays until the final pick',()=>{
  const storage={...OPEN},A=game(storage);A.run("CIRCUIT.start('park');CIRCUIT.markSelected()");const saved=storage[RUN];
  const B=game(storage);B.run("CIRCUIT.openDraft('rec',9,2)");toMap(B,'rec');B.el['#runReplaceYes'].onclick();assert.equal(B.run('circuitView'),'draft');
  B.run('pickDraft(0)');B.run('pickDraft(0)');assert.equal(storage[RUN],saved,'two picks in: untouched');
  B.run('circuitReturnToMap()');assert.equal(storage[RUN],saved,'leaving the draft: untouched');
  toMap(B,'rec');B.el['#runReplaceYes'].onclick();assert.deepEqual(J(B,"CIRCUIT.pendingDraft('rec').picks"),[0,0],'same draft, no reroll');
  B.run('pickDraft(1)');assert.equal(JSON.parse(storage[RUN]).run.where,'rec');assert.equal(JSON.parse(storage[RUN]).v,3);assert.equal(B.run('circuitView'),'rec-pick');
});

for(const zone of ['rec','underpass'])test(zone+': draft -> two locals with recruit and keep -> boss keeps its identity, role and plan at 150',()=>{
  const storage={...OPEN},G=game(storage);G.run(`CIRCUIT.openDraft('${zone}',31,2)`);for(const i of [2,1,0])G.run(`CIRCUIT.draftPick('${zone}',${i})`);
  assert.equal(G.run(`CIRCUIT.finishDraft('${zone}')`),true);const d=JSON.parse(storage[RUN]).run.draft;
  G.run('CIRCUIT.choose(0)');assert.deepEqual(J(G,'ROSTER.slice(3).map(p=>p.name)'),d.opponents[0].map(p=>p.name));finish(G,true);
  assert.equal(G.run('CIRCUIT.swap(0,1)'),true);assert.deepEqual(J(G,'CIRCUIT.run.team[1]'),d.opponents[0][0]);
  G.run('CIRCUIT.choose(2)');finish(G,true);assert.equal(G.run('CIRCUIT.keep()'),true);
  const authored=J(G,`WGN.circuit.${zone}.boss`);assert.equal(G.run("CIRCUIT.choose('boss')"),true);
  J(G,'ROSTER.slice(3)').forEach((p,i)=>{const {ratings,...id}=p,{ratings:_r,...a}=authored.players[i];assert.deepEqual(id,a);assert.equal(sum(ratings),150);});
  assert.deepEqual(J(G,'circuitTendency()'),authored.tendency);finish(G,true);assert.equal(G.run('CIRCUIT.run.over'),'cleared');
});

test('older authored saves continue unchanged with the preview on; Quick Game and authored boss data stay untouched',()=>{
  const storage={...OPEN},A=game(storage,false);A.run("CIRCUIT.start('park')");finish(A,true);const v1=storage[RUN];
  const B=game(storage);B.el['#homeContinueCircuit'].onclick();B.el['#mapPlay'].onclick();assert.equal(B.run('CIRCUIT.run.draft'),null);
  assert.deepEqual(J(B,'CIRCUIT.beaten().players.map(p=>p.name)'),['Pop','Flash','Tank']);assert.equal(storage[RUN],v1);B.run('CIRCUIT.keep()');assert.equal(JSON.parse(storage[RUN]).v,1);
  const s2={...OPEN},Q=game(s2),before=J(Q,'{r:ROSTER,t:matchupData.teams,c:WGN.circuit}');Q.run("CIRCUIT.openDraft('rec',5,2)");
  for(const i of [1,1,1])Q.run("CIRCUIT.draftPick('rec',"+i+")");Q.run("CIRCUIT.finishDraft('rec')");Q.run('CIRCUIT.choose(0)');finish(Q,true);Q.run('CIRCUIT.swap(0,2)');Q.run('CIRCUIT.quit()');
  assert.deepEqual(J(Q,'{r:ROSTER,t:matchupData.teams,c:WGN.circuit}'),before);
});
