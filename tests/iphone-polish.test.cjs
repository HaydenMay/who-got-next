// iPhone playtest polish (fixes 2-4) through the real build: pregame six ratings and archetype labels, draft/recruit card structure,
// scouting copy that matches the lineup on the court, the quiet live note, and (report only) what follows a boss win.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={},search='?procedural=1')=>load(DIST,{storage,search});
const SIX=['Jump Shooting','Finishing','Defense','Rebounding','Speed','IQ'];
function result(G,won){G.run(`matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=${won?0:1};g.score=${won?'[7,4]':'[5,7]'};next("fixture",1);winMenu(1);winMenu(1e9)`);}
function draftRun(G){G.el['#homePlay'].onclick();G.el['#homeNewRun'].onclick();for(let i=0;i<3;i++)G.run('pickDraft(0)');}

test('pregame: every player shows the same six ratings with full names, in order; unrated ones show a dash',()=>{
  const G=game();draftRun(G);for(let i=0;i<6;i++){const rows=J(G,`rosterStats(matchupRoster[${i}])`);
    assert.deepEqual(rows.map(r=>r.name),SIX);assert.ok(rows.every(r=>Number.isInteger(r.value)),'drafted and generated players are fully rated');}
  const Q=game({},'');Q.el['#homePlay'].onclick();Q.el['#homeQuick'].onclick();const rows=J(Q,'rosterStats(matchupRoster[0])');
  assert.deepEqual(rows.map(r=>r.name),SIX,'Quick Play shows the same six rows');});

test('pregame archetype = the draft card label (profile), not the old AI role name',()=>{
  const G=game();draftRun(G);for(let i=0;i<6;i++){const p=J(G,`matchupRoster[${i}]`);
    assert.equal(G.run(`rosterRole(matchupRoster[${i}])`),G.run(`WGN.draft.labelOf(${JSON.stringify(p.profile)})`));}
  const R=load(DIST,{preset:'player-roles'});assert.equal(R.run('rosterRole(ROSTER[1])'),'Shooter','authored roster keeps its role name');});

test('draft and recruit cards keep separate portrait / name / archetype / ratings sections, six single-line rows each',()=>{
  const G=game();G.el['#homePlay'].onclick();G.el['#homeNewRun'].onclick();
  const css=require('node:fs').readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
  for(const rule of ['.draft-grid>.draft-card{grid-row:span 4;grid-template-rows:subgrid','.recruit-grid.aligned>.recruit-card{grid-row:span 3;grid-template-rows:subgrid',
    '.draft-card>.recruit-six{grid-row:4}','.recruit-six{display:grid;grid-template-columns:minmax(0,1fr)'])assert.ok(css.includes(rule),rule);
  const rows=J(G,"comparisonRows(CIRCUIT.pendingDraft('park').offers[0][0])");assert.deepEqual(rows.map(r=>r.full),SIX);});

test('scouting copy: a generated Park crew shows its real lineup; Rec/Underpass crews and bosses keep their plan line; names stay',()=>{
  const G=game();draftRun(G);
  for(let i=0;i<3;i++){const o=J(G,`({...CIRCUIT.place('park').opponents[${i}],players:CIRCUIT.run.draft.opponents[${i}]})`);
    const want=G.run(`CT.lineup(${JSON.stringify(o.players.map(p=>p.profile))}.map(WGN.draft.labelOf))`);
    assert.equal(G.run(`crewCopy(${JSON.stringify(o)})`),want);assert.match(want,/ and /);
    assert.equal(o.name,J(G,`WGN.circuit.opponents[${i}].name`),'event name unchanged');}
  const rec=J(G,'({...WGN.circuit.rec.opponents[1],players:CIRCUIT.run.crew.courts.rec.opponents[1]})');assert.equal(G.run(`crewCopy(${JSON.stringify(rec)})`),'Spreads the floor for threes');
  for(const z of ['rec','underpass'])assert.equal(G.run(`crewCopy(WGN.circuit.${z}.boss)`),J(G,`WGN.circuit.${z}.boss.scout`));
  // the current matchup's pregame line is the same copy
  G.run(`recLaunch=0;parkPick(0)`);assert.equal(G.el['#matchupScout'].textContent,G.run('crewCopy(CIRCUIT.opp())'));
  // classic (authored) Park crews keep their authored copy
  const C=game({},'');C.run("CIRCUIT.start('park')");assert.equal(C.run('crewCopy(CIRCUIT.opp())'),J(C,'WGN.circuit.opponents[0].scout'));});

test('crew names stay true to generated lineups: every authored role keeps a player led by that rating (400 seeds)',()=>{
  const G=game(),need={shooter:'three',stopper:'defense',stretch:'rebounding'};
  const bad=J(G,`(()=>{const out=[];for(let s=1;s<=400;s++){const d=WGN.draft.generate(s*7919>>>0,'park');
    WGN.circuit.opponents.forEach((c,i)=>c.players.forEach((p,j)=>{const g=d.opponents[i][j];const want=${JSON.stringify(need)}[p.role];
      if(want&&WGN.draft.primaryOf(g.profile)!==want)out.push([s,c.name,p.role,g.profile]);}));}return out;})()`);
  assert.deepEqual(bad,[]);});

test('live note: routine Red play-by-play is quiet; shot feedback and check / clear / violation prompts stay; sim keeps g.msg',()=>{
  const G=load(DIST,{preset:'player-roles'});
  for(const k of ['redReset','redCatch','redBeat','redSwing','passBlue','passRed','blueCatch'])assert.equal(G.run(`liveNote(TEXT.msg.${k})`),'',k);
  for(const k of ['shotClock','live','clearedBlue','blueCutOff','redShootsOpen','redShootsContested','blueSteal','redSteal','passConfirm'])assert.equal(G.run(`liveNote(TEXT.msg.${k})`),G.run(`TEXT.msg.${k}`),k);
  assert.match(G.run('liveNote(TEXT.msg.check(0))'),/Check ball/);assert.match(G.run('liveNote(TEXT.msg.passFirst(0))'),/pass first/);
  assert.match(G.run("liveNote(TEXT.msg.scores('',0,2))"),/scores \+2/);assert.match(G.run("liveNote(TEXT.msg.misses('Contested',1))"),/misses/);
  assert.equal(G.run("liveNote(TEXT.msg.mustClear)"),TEXT_mustClear(G));
  G.run("reset('game');g.msg=TEXT.msg.redReset;renderHud()");assert.equal(G.el['#note'].textContent,'');assert.equal(G.run('g.msg'),'Red resets');
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(G.run('Object.values(TEXT.msg).filter(m=>typeof m==="string").join(" ")')),'no emoji');});
const TEXT_mustClear=G=>G.run('TEXT.msg.mustClear');

test('(report) a boss win never opens a recruit offer: Kings, Board Room and Deadbolt wins advance or clear the run',()=>{
  const G=game();draftRun(G);
  for(let k=0;k<3;k++){G.run(`recLaunch=0;parkPick(${G.run('CIRCUIT.run.game')})`);result(G,true);if(k<2){assert.equal(G.run('CIRCUIT.canSwap()'),true,'local win: offer');G.run('CIRCUIT.keep()&&afterOffer()');}}
  assert.equal(G.run('CIRCUIT.run.offer'),null,'The Kings: no offer');assert.equal(G.run('CIRCUIT.run.where'),'rec');assert.equal(G.run('circuitView'),'court-cleared');
  G.run('circuitBody.querySelector=()=>null;CIRCUIT.run.moved=null;recNext()');
  for(let i=0;i<2;i++){G.run(`recLaunch=0;recPick(${i})`);result(G,true);G.run('CIRCUIT.keep()&&afterOffer()');}
  G.run('recLaunch=0;recBossPlay()');result(G,true);assert.equal(G.run('CIRCUIT.run.offer'),null,'The Board Room: no offer');assert.equal(G.run('CIRCUIT.run.where'),'underpass');});
