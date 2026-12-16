// Speed + IQ draft through the real build on the DEFAULT preset (possession-rules: CFG.playerRatings false): a fresh opt-in draft is
// schema 4 (at The Park it starts the crew run, checkpoint v6; a classic draft finished through the API saves as checkpoint v5); its ratings are live in the real loop for that run only; cards and recruit comparisons show the
// label and all six ratings; the recruit is the actual beaten player; older pending drafts and runs, Quick Game and the default flow
// are untouched. Gameplay distinctions are pinned in tests/speed-iq-play.test.cjs; save formats in the circuit tests.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),RUN='wgn-circuit-run-v1',DRAFT='wgn-circuit-draft-v1';
const OPEN={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1'};
const SIX=['three','finishing','defense','rebounding','speed','iq'],NAMES=['Jump Shooting','Finishing','Defense','Rebounding','Speed','IQ'];
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={})=>load(DIST,{storage,search:'?procedural=1'});   // default preset, the opt-in draft flag
function finish(G,won=true){G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession='+(won?'0':'1')+';g.score='+(won?'[6,4]':'[5,6]')+';next("fixture",1);winMenu(1);winMenu(1e9)');}

test('default preset: a fresh draft is Speed + IQ, starts the crew run (v6), and plays by its ratings for that run only',()=>{
  const storage={...OPEN},A=game(storage);assert.equal(A.run('CFG.playerRatings'),false);assert.equal(A.run('prOn()'),false);
  A.el['#homeCircuit'].onclick();A.el['#mapLocationPark'].onclick();A.el['#mapPlay'].onclick();assert.equal(A.run('circuitView'),'draft');
  const d=JSON.parse(storage[DRAFT]).drafts.park;assert.equal(d.v,4);
  for(const p of [...d.offers.flat(),...d.opponents.flat()]){assert.deepEqual(Object.keys(p.ratings),SIX);assert.equal(SIX.reduce((s,k)=>s+p.ratings[k],0),300);}
  A.run('pickDraft(0)');A.run('pickDraft(1)');A.run('pickDraft(2)');const raw=JSON.parse(storage[RUN]);assert.equal(raw.v,6);assert.equal(raw.run.draft.v,4);
  assert.deepEqual(raw.run.team.map(p=>p.ratings),[d.offers[0][0],d.offers[1][1],d.offers[2][2]].map(p=>p.ratings));
  assert.equal(A.run('prOn()'),true);assert.deepEqual(J(A,'[0,1,2].map(iqOn)'),[true,true,true]);assert.deepEqual(J(A,'[0,1,2].map(sixOn)'),[false,false,false]);
  const B=game(storage);assert.equal(B.run('CIRCUIT.resume()'),true);assert.equal(B.run('iqOn(0)'),true);assert.equal(JSON.parse(storage[RUN]).v,6,'no conversion');
  assert.deepEqual(J(B,'CIRCUIT.run.team.map(p=>p.profile)'),[d.offers[0][0],d.offers[1][1],d.offers[2][2]].map(p=>p.profile));
  B.run('CIRCUIT.quit()');assert.equal(B.run('prOn()'),false);assert.equal(B.run('iqOn(0)'),false);
  const Q=load(DIST,{storage:{}});assert.deepEqual(J(Q,'[0,1,2,3,4,5].map(iqOn)'),[false,false,false,false,false,false]);assert.equal(Q.run('prOn()'),false);
});

test('draft and recruit cards: the approved label and all six ratings by name; the recruit is the actual beaten player',()=>{
  const storage={...OPEN},A=game(storage);A.el['#homeCircuit'].onclick();A.el['#mapLocationPark'].onclick();A.el['#mapPlay'].onclick();
  const d=JSON.parse(storage[DRAFT]).drafts.park;
  for(const p of d.offers.flat()){assert.equal(A.run(`draftRole(${JSON.stringify(p)})`),A.run(`WGN.draft.labelOf(${JSON.stringify(p.profile)})`));
    assert.deepEqual(J(A,`comparisonRows(${JSON.stringify(p)})`).map(r=>r.full),NAMES);}
  A.run('pickDraft(0)');A.run('pickDraft(1)');A.run('pickDraft(2)');finish(A,true);assert.equal(A.run('circuitView'),'offer');
  const rows=J(A,'comparisonRows(CIRCUIT.run.team[0],CIRCUIT.beaten().players[0])');assert.deepEqual(rows.map(r=>r.full),NAMES);
  assert.deepEqual(J(A,'CIRCUIT.beaten().players'),d.opponents[0]);assert.equal(A.run('CIRCUIT.swap(0,2)'),true);
  assert.deepEqual(J(A,'ROSTER[2]').name,d.opponents[0][0].name);assert.deepEqual(J(A,'ROSTER[2].ratings'),d.opponents[0][0].ratings,'a recruit joins with his own ratings: no retroactive growth');
  assert.equal(JSON.parse(storage[RUN]).v,6);
  const B=game(storage);assert.equal(B.run('CIRCUIT.resume()'),true);
  assert.equal(B.run('ROSTER[2].profile'),d.opponents[0][0].profile);
});

test('an unfinished Dribbling (schema 3) draft and a v4 run are kept exactly as saved',()=>{
  const storage={...OPEN},A=game(storage);const d3=J(A,"CIRCUIT.openDraft('rec',21,3)");A.run("CIRCUIT.draftPick('rec',1)");
  const B=game(storage);assert.deepEqual(J(B,"CIRCUIT.openDraft('rec')"),{...d3,picks:[1]},'no reroll, no conversion');
  B.run("CIRCUIT.draftPick('rec',0)");B.run("CIRCUIT.draftPick('rec',2)");assert.equal(B.run("CIRCUIT.finishDraft('rec')"),true);
  const raw=JSON.parse(storage[RUN]);assert.equal(raw.v,4);assert.equal(raw.run.draft.v,3);assert.equal(B.run('sixOn(0)'),true);assert.equal(B.run('iqOn(0)'),false);
});

// Real loop on the default preset with a Speed + IQ run: the human's stick pace follows Speed (ball = the shared share) and never IQ.
function stick(G,r,withBall){G.run(`ROSTER[0].ratings=${JSON.stringify(r)};g.wait=0;g.ready=0;g.passFirst=false;g.flight=null;g.shot=null;g.pickedUp=false;g.recov=null;g.catchRamp=null;
  g.possession=${withBall?0:1};g.control=0;g.carry=${withBall?0:4};for(let i=3;i<6;i++){g.p[i].x=40;g.p[i].y=380;}g.p[0].x=120;g.p[0].y=200;keyVec=()=>({dx:CFG.stickRadius,dy:0});`);
  const x0=G.run('g.p[0].x');G.run('for(let i=0;i<12;i++)update(1/60)');return G.run('g.p[0].x')-x0;}
test('real stick: Speed sets the human pace with and without the ball; IQ never touches the human',()=>{
  const storage={...OPEN},G=game(storage);G.run("CIRCUIT.openDraft('park',77);for(let i=0;i<3;i++)CIRCUIT.draftPick('park',i);CIRCUIT.finishDraft('park')");
  G.run('matchupPlay.onclick();for(let i=0;i<90;i++)update(1/60)');const r=o=>({three:50,finishing:50,defense:50,rebounding:50,speed:50,iq:50,...o});
  assert.ok(stick(G,r({speed:75}),true)>stick(G,r({speed:45}),true));
  assert.ok(Math.abs(stick(G,r({speed:60}),true)/stick(G,r({speed:60}),false)-G.run('CFG.iqBallShare'))<1e-6);
  assert.equal(stick(G,r({iq:75}),true),stick(G,r({iq:20}),true));
});

test('an equally fast Red defender closes the gap on a full-stick chase in a fresh draft',()=>{
  const G=game({...OPEN});
  G.run("CIRCUIT.openDraft('park',77);for(let i=0;i<3;i++)CIRCUIT.draftPick('park',i);CIRCUIT.finishDraft('park');matchupPlay.onclick()");
  const gaps=J(G,`(()=>{
    const r={three:50,finishing:50,defense:50,rebounding:50,speed:60,iq:50};
    ROSTER[0].ratings={...r};ROSTER[3].ratings={...r};
    Object.assign(g,{wait:0,ready:0,passFirst:false,flight:null,shot:null,pickedUp:false,recov:null,catchRamp:null,clock:10,possession:0,control:0,carry:0});
    Object.assign(g.p[0],{x:h.x,y:185});Object.assign(g.p[3],{x:h.x,y:290});
    g.p[4].x=30;g.p[5].x=380;
    keyVec=()=>({dx:0,dy:-CFG.stickRadius});
    const before=dist(g.p[0],g.p[3]);
    for(let i=0;i<12;i++)update(1/60);
    return [before,dist(g.p[0],g.p[3])];
  })()`);
  assert.ok(gaps[1]<gaps[0],`defender should close, not fall behind: ${gaps.join(' → ')}`);
});

test('recruit comparison asks the 3D renderer for all six portraits on their correct team side',()=>{
  const G=game({...OPEN});
  const drawn=J(G,`(()=>{
    const a=WGN.draft.generate(21,'rec'), made=[];
    document.createElement=tag=>({tag,dataset:{},children:[],setAttribute(){},appendChild(e){this.children.push(e);},addEventListener(){},remove(){}});
    GL={scoutPortraits(players,targets,side){made.push({names:players.map(p=>p.name),count:targets.filter(t=>t.tag==='canvas').length,side});return targets.map(()=>true);}};
    recruitGrid(a.opponents[0],'recruit',{},{});recruitGrid(a.offers[0],'slot',{},{});
    GL=null;
    return [made,[{names:a.opponents[0].map(p=>p.name),count:3,side:1},{names:a.offers[0].map(p=>p.name),count:3,side:0}]];
  })()`);
  assert.deepEqual(drawn[0],drawn[1]);
});

test('recruit comparison starts with Circuit map and keeps Your team after selecting a recruit',()=>{
  const G=game({...OPEN});
  const out=J(G,`(()=>{
    CIRCUIT.openDraft('park',77);for(let i=0;i<3;i++)CIRCUIT.draftPick('park',i);CIRCUIT.finishDraft('park');
    matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);
    g.possession=0;g.score=[6,4];next("fixture",1);winMenu(1);winMenu(1e9);
    const nodes=[];
    document.createElement=tag=>({tag,dataset:{},children:[],setAttribute(){},appendChild(e){this.children.push(e);},addEventListener(){},remove(){}});
    circuitBody.appendChild=(node)=>nodes.push(node);
    circuitPick={recruit:0,slot:null};renderCircuit();
    const all=a=>a.flatMap(o=>[o,...all(o.children||[])]);
    return {top:nodes[0]?.textContent, labels:all(nodes).filter(n=>n.tag==='h3').map(n=>n.textContent),maps:all(nodes).filter(n=>n.tag==='button'&&n.textContent==='Circuit map').length};
  })()`);
  assert.equal(out.top,'Circuit map');
  assert.deepEqual(out.labels,['Recruits','Your team']);
  assert.equal(out.maps,1);
});

// All rounds generated: a fresh draft at every court opens with generated players and keeps its seeded offers and picks on reload.
// Saves made when round 1 offered fixed regulars (tests/fixtures/speed-iq-regulars.json) resume exactly as stored.
const OLD=JSON.parse(require('node:fs').readFileSync(path.join(__dirname,'fixtures/speed-iq-regulars.json'),'utf8'));
const REGULARS=['Dre','Kenji','Marcus','Theo','Rico','Sol'];
test('fresh drafts at every court: no regulars in any round, nine labels, offers and picks survive a reload',()=>{
  for(const zone of ['park','rec','underpass']){const storage={...OPEN},A=game(storage);const d=J(A,`CIRCUIT.openDraft('${zone}',${zone.length*101})`);
    assert.equal(d.v,4);assert.ok(d.offers.flat().every(p=>!REGULARS.includes(p.name)),zone);assert.equal(new Set(d.offers.flat().map(p=>A.run(`WGN.draft.labelOf(${JSON.stringify(p.profile)})`))).size,9);
    A.run(`CIRCUIT.draftPick('${zone}',2)`);const B=game(storage);assert.deepEqual(J(B,`CIRCUIT.openDraft('${zone}')`),{...d,picks:[2]},'no reroll');
    B.run(`CIRCUIT.draftPick('${zone}',0);CIRCUIT.draftPick('${zone}',1)`);assert.equal(B.run(`CIRCUIT.finishDraft('${zone}')`),true);
    assert.deepEqual(J(B,'CIRCUIT.run.team.map(p=>p.name)'),[d.offers[0][2],d.offers[1][0],d.offers[2][1]].map(p=>p.name));}
});
test('an old pending draft and an old v5 run with round-1 regulars resume verbatim',()=>{
  const pend={...OPEN,[DRAFT]:JSON.stringify({v:1,drafts:{rec:OLD.pendingRec}})},A=game(pend);
  assert.deepEqual(J(A,"CIRCUIT.openDraft('rec')"),OLD.pendingRec);A.run("CIRCUIT.draftPick('rec',0);CIRCUIT.draftPick('rec',1)");assert.equal(A.run("CIRCUIT.finishDraft('rec')"),true);
  const raw=JSON.parse(pend[RUN]);assert.equal(raw.v,5);assert.deepEqual(raw.run.draft.offers,OLD.pendingRec.offers);assert.equal(raw.run.team[0].name,OLD.pendingRec.offers[0][2].name);
  const text=JSON.stringify(OLD.checkpointV5),act={...OPEN,[RUN]:text},B=game(act);assert.equal(B.run('CIRCUIT.resume()'),true);
  assert.deepEqual(J(B,'CIRCUIT.run.team.map(p=>p.name)'),OLD.checkpointV5.run.team.map(p=>p.name));assert.equal(act[RUN],text,'not rewritten on resume');
});
