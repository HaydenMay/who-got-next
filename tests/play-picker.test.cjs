// Home > Play: the mode picker (src/ui/home.js). Continue resumes saved progress directly; Start New Run always begins at The Park
// (draft builds: a fresh draft; the saved run is replaced only by the new draft's last pick) and confirms before touching saved
// progress; Court Map keeps direct court entry; Quick Play is still one tap away. Real entry points only.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const RUN='wgn-circuit-run-v1',DRAFT='wgn-circuit-draft-v1',ALL={'wgn-progress':'{"v":1,"unlocked":["rec","underpass"]}','wgn-underpass-v1':'1'};
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={},search='?procedural=1')=>load(DIST,{storage,search});
const tap=(G,id)=>G.el['#'+id].onclick();
const hidden=(G,id)=>G.run(`document.getElementById(${JSON.stringify(id)}).classList.contains('hide')`);
const draftKey=s=>{const k=Object.keys(s).find(k=>/draft/.test(k)&&!/run/.test(k));return k&&JSON.parse(s[k]);};
function crewRunAtRec(s){const G=game(s);tap(G,'homePlay');tap(G,'homeNewRun');for(let i=0;i<3;i++)G.run('pickDraft(0)');
  for(let k=0;k<3;k++){G.run(`recLaunch=0;parkPick(${G.run('CIRCUIT.run.game')})`);G.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=0;g.score=[7,4];next("fixture",1);winMenu(1);winMenu(1e9)');
    if(k<2)G.run('CIRCUIT.keep()&&afterOffer()');}
  G.run('circuitBody.querySelector=()=>null;CIRCUIT.run.moved=null;recNext()');return G;}

test('Home has one primary Play plus the Crew Locker; Play opens the picker and Back returns',()=>{
  const G=game();assert.equal(hidden(G,'homeScreen'),false);assert.ok(G.el['#homePlay']);assert.ok(G.el['#homeLocker']);
  tap(G,'homePlay');assert.equal(hidden(G,'homeScreen'),true);assert.equal(hidden(G,'modeScreen'),false);
  assert.equal(hidden(G,'homeContinueCircuit'),true,'nothing to continue');assert.equal(G.el['#homeNewRunDetail'].textContent,'Fresh draft at The Park');
  tap(G,'modeBack');assert.equal(hidden(G,'homeScreen'),false);assert.equal(hidden(G,'modeScreen'),true);
  tap(G,'homeLocker');assert.equal(hidden(G,'lockerScreen'),false,'Locker still one tap from Home');});

test('Start New Run deals a fresh draft at The Park even with every court unlocked and no save',()=>{
  const s={...ALL},G=game(s);tap(G,'homePlay');tap(G,'homeNewRun');
  assert.equal(G.run('circuitView'),'draft');assert.equal(G.run('draftZone'),'park');assert.equal(G.run('!!confirmAction'),false,'nothing to confirm');
  const first=J(G,"CIRCUIT.pendingDraft('park').seed");G.run('circuitReturnToMap()');tap(G,'mapBack');tap(G,'homeNewRun');
  assert.notEqual(J(G,"CIRCUIT.pendingDraft('park').seed"),first,'always a fresh draft');
  for(let i=0;i<3;i++)assert.equal(G.run('pickDraft(1)'),true);assert.equal(G.run('CIRCUIT.run.where'),'park');assert.ok(G.run('!!CIRCUIT.run.crew'));});

test('a saved run: Continue resumes it straight away; Start New Run confirms, Cancel keeps it, and only the third pick replaces it',()=>{
  const s={...ALL},A=crewRunAtRec(s);const saved=JSON.parse(s[RUN]).run;assert.equal(saved.where,'rec');
  const B=game(s);tap(B,'homePlay');assert.equal(hidden(B,'homeContinueCircuit'),false);assert.equal(B.el['#homeContinueLabel'].textContent,'Continue The Rec');
  assert.equal(B.el['#homePlayDetail'].textContent,'Saved run at The Rec');
  tap(B,'homeNewRun');assert.equal(B.run('!!confirmAction'),true,'confirm first');assert.match(B.el['#runReplaceText'].textContent,/The Rec stays until you make your third pick/);
  tap(B,'runReplaceCancel');assert.equal(JSON.parse(s[RUN]).run.id,saved.id);assert.equal(B.run('circuitView'),null);
  tap(B,'homeNewRun');tap(B,'runReplaceYes');assert.equal(B.run('circuitView'),'draft');assert.equal(B.run('draftZone'),'park');
  B.run('pickDraft(0)');B.run('pickDraft(0)');assert.equal(JSON.parse(s[RUN]).run.id,saved.id,'two picks: the old run is still saved');
  B.run('pickDraft(0)');const now=JSON.parse(s[RUN]).run;assert.notEqual(now.id,saved.id);assert.equal(now.where,'park');assert.equal(now.wins,0);
  // Continue in a fresh tab resumes the run without a map detour
  const C=game(s);tap(C,'homePlay');tap(C,'homeContinueCircuit');assert.equal(hidden(C,'mapScreen'),true);assert.equal(C.run('CIRCUIT.run.where'),'park');
  assert.equal(C.run('circuitView'),'park-board');});

test('a live run in this tab: Start New Run confirms, puts the run down without deleting its save, then drafts',()=>{
  const s={...ALL},G=crewRunAtRec(s),id=JSON.parse(s[RUN]).run.id;G.run('circuitReturnToMap()');tap(G,'mapBack');
  assert.equal(G.el['#homeQuick'].disabled,true,'Quick Play waits for the run');assert.equal(G.el['#homeQuickDetail'].textContent,'Finish or leave your Circuit run first.');
  tap(G,'homeNewRun');assert.equal(G.run('!!confirmAction'),true);tap(G,'runReplaceYes');
  assert.equal(G.run('CIRCUIT.run.active'),false);assert.equal(JSON.parse(s[RUN]).run.id,id,'checkpoint untouched');assert.equal(G.run('circuitView'),'draft');
  for(let i=0;i<3;i++)G.run('pickDraft(2)');assert.notEqual(JSON.parse(s[RUN]).run.id,id);});

test('an unfinished Park draft: Continue reopens it at its pick; Start New Run warns, then deals a new one',()=>{
  const s={},G=game(s);tap(G,'homePlay');tap(G,'homeNewRun');G.run('pickDraft(1)');const seed=J(G,"CIRCUIT.pendingDraft('park').seed");
  const B=game(s);tap(B,'homePlay');assert.equal(B.el['#homeContinueLabel'].textContent,'Continue draft');assert.equal(B.el['#homeContinueDetail'].textContent,'The Park · 1 of 3 picks made');
  tap(B,'homeContinueCircuit');assert.equal(B.run('circuitView'),'draft');assert.deepEqual(J(B,"CIRCUIT.pendingDraft('park').picks"),[1]);
  const C=game(s);tap(C,'homePlay');tap(C,'homeNewRun');assert.match(C.el['#runReplaceText'].textContent,/unfinished draft/);tap(C,'runReplaceYes');
  const d=J(C,"CIRCUIT.pendingDraft('park')");assert.notEqual(d.seed,seed);assert.deepEqual(d.picks,[]);});

test('Classic build: Start New Run starts the Classic Park run and confirms before replacing a save; Court Map keeps direct entry',()=>{
  const s={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},G=game(s,'');tap(G,'homePlay');assert.equal(G.el['#homeNewRunDetail'].textContent,'New run from The Park');
  tap(G,'homeCircuit');G.el['#mapLocationRec'].onclick();tap(G,'mapPlay');assert.equal(G.run('CIRCUIT.run.where'),'rec','Court Map: Classic Rec entry');
  G.run('circuitReturnToMap()');tap(G,'mapBack');assert.equal(G.el['#homeContinueLabel'].textContent,'Continue The Rec');
  tap(G,'homeNewRun');assert.match(G.el['#runReplaceText'].textContent,/replaces your saved run at The Rec/);tap(G,'runReplaceYes');
  assert.equal(G.run('CIRCUIT.run.where'),'park');assert.equal(G.run('!!CIRCUIT.run.draft'),false,'Classic, no draft');assert.equal(JSON.parse(s[RUN]).run.where,'park');});

test('Quick Play from the picker; its Back returns to the picker; no Circuit save is touched',()=>{
  const s={...ALL};crewRunAtRec(s);const before=s[RUN],G=game(s);tap(G,'homePlay');tap(G,'homeQuick');
  assert.equal(G.run('matchupScreen.classList.contains("hide")'),false);assert.equal(G.run('CIRCUIT.run.active'),false);
  tap(G,'matchupBack');assert.equal(hidden(G,'modeScreen'),false);assert.equal(s[RUN],before);});
