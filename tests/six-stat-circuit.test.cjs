// Six-rating draft through the real build (preset player-roles): fresh draft -> v4 run, saved six ratings, recruit comparisons,
// and the ratings at work in the real loop (stick pace with and without the ball, windows at the rim and on a jumper).
// Quick Game and the default flow stay on the shipped path.
// Pinned to the Dribbling draft (schema 3) by seeding its pending draft first; Speed + IQ drafts: tests/speed-iq-circuit.test.cjs.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),RUN='wgn-circuit-run-v1',DRAFT='wgn-circuit-draft-v1';
const OPEN={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1'};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={},on=true)=>{const G=load(DIST,{preset:'player-roles',storage});if(on)G.run('globalThis.WGN_PROCEDURAL=true');return G;};
const SIX=['three','finishing','defense','rebounding','speed','dribbling'],sum=r=>Object.values(r).reduce((a,b)=>a+b,0);
function finish(G,won=true){G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession='+(won?'0':'1')+';g.score='+(won?'[6,4]':'[5,6]')+';next("fixture",1);winMenu(1);winMenu(1e9)');}

test('a fresh map entry drafts six ratings at exactly 300; the run saves as v4 and keeps all six through reload and recruiting',()=>{
  const storage={...OPEN},A=game(storage);A.run("CIRCUIT.openDraft('rec',11,3)");A.el['#homeCircuit'].onclick();   // pinned: a pending Dribbling (schema 3) draft
  A.el['#mapLocationRec'].onclick();A.el['#mapPlay'].onclick();
  assert.equal(A.run('circuitView'),'draft');const d=JSON.parse(storage[DRAFT]).drafts.rec;assert.equal(d.v,3);
  for(const p of [...d.offers.flat(),...d.opponents.flat(),...d.boss]){assert.deepEqual(Object.keys(p.ratings),SIX);assert.equal(sum(p.ratings),300);}
  A.run('pickDraft(0)');A.run('pickDraft(1)');A.run('pickDraft(2)');assert.equal(A.run('circuitView'),'rec-pick');
  const raw=JSON.parse(storage[RUN]);assert.equal(raw.v,4);assert.deepEqual(raw.run.team.map(p=>p.ratings),[d.offers[0][0],d.offers[1][1],d.offers[2][2]].map(p=>p.ratings));
  A.run('CIRCUIT.choose(1)');finish(A,true);assert.equal(A.run('circuitView'),'offer');
  const rows=J(A,'comparisonRows(CIRCUIT.run.team[0],CIRCUIT.beaten().players[0])');assert.equal(rows.length,6);
  assert.deepEqual(rows.map(r=>r.full),['Jump Shooting','Finishing','Defense','Rebounding','Speed','Dribbling']);
  rows.forEach((r,k)=>assert.equal(r.delta,d.opponents[1][0].ratings[SIX[k]]-raw.run.team[0].ratings[SIX[k]]));
  const B=game(storage,false);B.el['#homeContinueCircuit'].onclick();B.el['#mapPlay'].onclick();assert.equal(B.run('CIRCUIT.swap(0,2)'),true);
  assert.deepEqual(J(B,'ROSTER[2].ratings'),d.opponents[1][0].ratings);assert.equal(JSON.parse(storage[RUN]).v,4);
});

test('older comparisons keep their three shipped rows',()=>{
  const G=game();G.run('CIRCUIT.start()');finish(G,true);const rows=J(G,'comparisonRows(CIRCUIT.run.team[1],CIRCUIT.beaten().players[0])');
  assert.deepEqual(rows,[{name:'Shooting',old:90,incoming:70,delta:-20},{name:'Defense',old:45,incoming:50,delta:5},{name:'Rebounding',old:45,incoming:84,delta:39}]);
});

// Real loop: the controlled Blue player runs right at full stick for 12 frames; defenders parked far away.
function runRight(G,ratings,withBall){G.run(`matchupPlay.onclick();for(let i=0;i<90;i++)update(1/60);
  ROSTER[0].ratings=${JSON.stringify(ratings)};g.wait=0;g.ready=0;g.passFirst=false;g.flight=null;g.shot=null;g.pickedUp=false;g.recov=null;g.catchRamp=null;g.possession=0;
  g.control=0;g.carry=${withBall?0:1};g.sixTurn=null;for(let i=3;i<6;i++){g.p[i].x=40;g.p[i].y=380;}g.p[0].x=120;g.p[0].y=200;keyVec=()=>({dx:CFG.stickRadius,dy:0});`);
  const x0=G.run('g.p[0].x');G.run('for(let i=0;i<12;i++)update(1/60)');return G.run('g.p[0].x')-x0;}
test('the stick: Speed sets his pace, Dribbling only his with-ball share; with the ball never faster; legacy players unchanged',()=>{
  const G=game(),six=o=>({three:50,finishing:50,defense:50,rebounding:50,speed:50,dribbling:50,...o});
  const legacy=runRight(G,{three:60,defense:55,rebounding:50},true);assert.ok(Math.abs(legacy-G.run('CFG.stickMaxSpeed')*12/60)<1e-6,'shipped pace');
  assert.ok(runRight(G,six({speed:85}),false)>runRight(G,six({speed:25}),false),'Speed off the ball');
  assert.ok(runRight(G,six({dribbling:85}),true)>runRight(G,six({dribbling:25}),true),'Dribbling with the ball');
  assert.equal(runRight(G,six({dribbling:95}),false),runRight(G,six({dribbling:5}),false),'Dribbling never changes off-ball pace');
  for(const r of [{speed:85,dribbling:95},{speed:30,dribbling:100},{speed:50,dribbling:50}])assert.ok(runRight(G,six(r),true)<=runRight(G,six(r),false)+1e-9);
});

test('real windows: a planted shot at the rim follows Finishing, a planted jumper Jump Shooting',()=>{
  const G=game(),w=(r,range)=>{G.run(`ROSTER[0].ratings=${JSON.stringify({three:50,finishing:50,defense:50,rebounding:50,speed:50,dribbling:50,...r})};
    for(let i=3;i<6;i++){g.p[i].x=20;g.p[i].y=380;}g.p[0].x=h.x;g.p[0].y=h.y+${range};g.pickedUp=false;g.possession=0;g.carry=0;`);return G.run('windowFor(g.p[0],"planted").width');};
  assert.ok(w({finishing:85},40)>w({finishing:25},40));assert.equal(w({three:90},40),w({three:20},40));
  assert.ok(w({three:85},200)>w({three:25},200));assert.equal(w({finishing:90},200),w({finishing:20},200));
});

test('the default flow and Quick Game never take the six-rating path',()=>{
  const G=game({},false);assert.deepEqual(J(G,'[0,1,2,3,4,5].map(sixOn)'),[false,false,false,false,false,false]);
  G.el['#homeCircuit'].onclick();G.el['#mapPlay'].onclick();assert.equal(G.run('circuitView'),'park-board','no draft without the flag');
  const Q=load(DIST,{storage:{}});assert.deepEqual(J(Q,'[0,1,2,3,4,5].map(sixOn)'),[false,false,false,false,false,false]);
});

test('the default preset honors new Circuit ratings without flipping legacy or Quick Game behavior',()=>{
  const storage={},G=load(DIST,{storage,search:'?procedural=1'});
  assert.equal(G.run('prOn()'),false);
  G.run("CIRCUIT.openDraft('park',77,3);for(let i=0;i<3;i++)CIRCUIT.draftPick('park',i);CIRCUIT.finishDraft('park')");
  assert.equal(G.run('CFG.playerRatings'),false);
  assert.deepEqual(J(G,'[0,1,2,3,4,5].map(sixOn)'),[true,true,true,true,true,true]);
  const next=load(DIST,{storage});
  assert(next.run('CIRCUIT.resume()'));
  assert(next.run('sixOn(0)'));
  next.run('CIRCUIT.quit()');
  assert.equal(next.run('prOn()'),false);
});

test('the same rimward drive input makes a layup with both a slower finisher and a fast wing',()=>{
  for(const [speed,dribbling] of [[20,20],[90,90]]){
    const G=game();
    const get=G.run(`g.possession=0;g.carry=0;g.control=0;g.pickedUp=false;sb.disabled=false;g.shot=null;
      Object.assign(ROSTER[0],{ratings:{three:35,finishing:80,defense:60,rebounding:55,speed:${speed},dribbling:${dribbling}}});
      g.p[0].x=h.x;g.p[0].y=h.y+CFG.layupRange*.75;
      g.cv={x:0,y:-sixPaced(0,CFG.layupMinSpeed*1.08,1,true)};
      beginShot();g.shot.cls`);
    assert.equal(get,'layup');
  }
});

test('Red releases use Finishing inside and Jump Shooting on a jumper with the same defensive gap',()=>{
  const G=game();
  const make=(range,three,finishing)=>G.run(`g.possession=1;g.carry=3;g.windup={corner:false};g.flight=null;
    ROSTER[3].ratings={three:${three},finishing:${finishing},defense:50,rebounding:50,speed:50,dribbling:50};
    for(let k=0;k<3;k++)g.p[k].off=k!==0;
    ROSTER[0].ratings={three:50,defense:50,rebounding:50};
    Object.assign(g.p[3],{x:h.x,y:h.y+${range}});
    Object.assign(g.p[0],{x:h.x+CFG.contestDist,y:h.y+${range}});
    aiRelease();g.flight.make`);
  assert.equal(make(48,55,20),false);
  assert.equal(make(48,55,90),true);
  assert.equal(make(48,20,90),true);
  assert.equal(make(145,55,20),false);
  assert.equal(make(145,55,90),false);
  assert.equal(make(145,90,20),true);
});
