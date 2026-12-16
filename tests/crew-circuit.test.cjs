// Circuit crew run (draft builds, ?procedural=1) through the real build and its real entry points: Home > Circuit map > Play >
// draft once at The Park > flyers > pregame Play > result screens. One crew carries through The Park, The Rec and The Underpass;
// each won matchup grows the trio once; one loss ends the whole run. Classic saves written by main 4cf5393
// (tests/fixtures/classic-circuit-saves.json) and older fixtures keep their own rules. Quick Game and the default build are untouched.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const RUN='wgn-circuit-run-v1',DRAFT='wgn-circuit-draft-v1',CLEARS='wgn-circuit-clears-v1';
const CLASSIC=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/classic-circuit-saves.json'),'utf8'));
const REGULARS=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/speed-iq-regulars.json'),'utf8'));
const KEYS=['three','finishing','defense','rebounding','speed','iq'];
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={})=>load(DIST,{storage,search:'?procedural=1'});
const saved=s=>JSON.parse(s[RUN]);
// A matchup decided through the real game-over path. start=false when the screen already pressed Play (Play Boss Game).
function result(G,won,start=true){G.run((start?'matchupPlay.onclick();':'')+'for(let i=0;i<5;i++)update(1/60);g.possession='+(won?'0':'1')+';g.score='+(won?'[7,4]':'[5,7]')+';next("fixture",1);winMenu(1);winMenu(1e9)');}
function draftAtPark(G,picks=[0,1,2]){G.el['#homeCircuit'].onclick();G.el['#mapLocationPark'].onclick();G.el['#mapPlay'].onclick();
  assert.equal(G.run('circuitView'),'draft');for(const i of picks)assert.equal(G.run(`pickDraft(${i})`),true);}
// The harness DOM does not render boards, so the board's own "ready to launch" reset (recLaunch=0 in renderCircuit) is done here.
const parkGame=(G,won=true)=>{G.run('recLaunch=0');assert.equal(G.run(`parkPick(${G.run('CIRCUIT.run.game')})`),true);result(G,won);};
const recGame=(G,id,won=true)=>{G.run('recLaunch=0');assert.equal(G.run(`recPick(${id})`),true);result(G,won);};
const bossGame=(G,won=true)=>{G.run('recLaunch=0');assert.equal(G.run('recBossPlay()'),true);result(G,won,false);};
const keep=G=>{assert.equal(G.run('CIRCUIT.keep()&&(afterOffer(),true)'),true);};   // the Keep confirmation's own path
const names=G=>J(G,'CIRCUIT.run.team.map(p=>p.name)');
// Expected ratings: what each player joined with plus every gain in the saved growth log.
function expectTeam(s){const r=saved(s).run,c=r.crew,base=new Map([...r.draft.offers.flat(),...r.draft.opponents.flat(),...c.courts.rec.opponents.flat(),...c.courts.underpass.opponents.flat()].map(p=>[p.name,p.ratings]));
  return r.team.map(p=>{const want={...base.get(p.name)};for(const e of c.log)for(const k of KEYS)want[k]+=e.grow[p.name]?.[k]||0;assert.deepEqual(p.ratings,want,p.name);return p.name;});}

test('one draft at The Park carries the same crew through The Rec and The Underpass to a full clear',()=>{
  const s={},G=game(s);draftAtPark(G);const raw=saved(s);assert.equal(raw.v,6);assert.equal(s[DRAFT],undefined,'the draft is retired');
  const d=raw.run.draft,starters=d.picks.map((x,i)=>d.offers[i][x].name);assert.deepEqual(names(G),starters);assert.equal(G.run('circuitView'),'park-board');
  for(let k=0;k<3;k++){parkGame(G);if(k<2){assert.equal(G.run('circuitView'),'offer');keep(G);}}
  assert.equal(G.run('circuitView'),'court-cleared');assert.equal(saved(s).run.where,'rec');assert.deepEqual(saved(s).run.crew.cleared,['park']);
  assert.deepEqual(names(G),starters,'same people');expectTeam(s);assert.equal(saved(s).run.crew.log.length,3);
  assert.deepEqual(JSON.parse(s[CLEARS]).cleared,['park']);assert.equal(JSON.parse(s[CLEARS]).lastRun.park,saved(s).run.id);
  assert.equal(s[DRAFT],undefined,'no draft at The Rec');
  G.run('circuitBody.querySelector=()=>null');G.run("CIRCUIT.run.moved=null;recNext()");assert.equal(G.run('circuitView'),'rec-pick');
  recGame(G,0);assert.deepEqual(J(G,'CIRCUIT.beaten().players'),saved(s).run.crew.courts.rec.opponents[0],'Rec recruits are that run\'s Rec crew');
  keep(G);recGame(G,2);keep(G);bossGame(G);
  assert.equal(G.run('circuitView'),'court-cleared');assert.equal(saved(s).run.where,'underpass');assert.deepEqual(names(G),starters);expectTeam(s);
  assert.equal(G.run('CIRCUIT.run.draft.zone'),'park');assert.equal(s[DRAFT],undefined,'no draft at The Underpass');
  G.run('CIRCUIT.run.moved=null;recNext()');recGame(G,1);keep(G);recGame(G,0);keep(G);bossGame(G);
  assert.equal(G.run('circuitView'),'cleared');assert.equal(s[RUN],undefined,'the finished run is retired');
  const clears=JSON.parse(s[CLEARS]);assert.deepEqual([...clears.cleared].sort(),['park','rec','underpass']);
  assert.equal(G.run('CIRCUIT.run.crew.log.length'),9);assert.deepEqual(names(G),starters);
});

test('growth: once per won matchup, signature ratings +0..2 and the rest +0..1; All-Around picks three at matchup start and keeps them through a reload',()=>{
  for(const seed of [3,11,29,57]){const s={},G=game(s);G.run(`CIRCUIT.openDraft('park',${seed})`);draftAtPark(G,[0,1,2]);
    for(let k=0;k<2;k++){
      G.run('recLaunch=0');assert.equal(G.run(`parkPick(${G.run('CIRCUIT.run.game')})`),true);G.run('matchupPlay.onclick()');
      const focus=saved(s).run.crew.focus;assert.equal(focus.m,k);
      for(const p of J(G,'CIRCUIT.run.team')){const f=focus.picks[p.name];if(p.profile==='all'){assert.equal(f.length,3);assert.equal(new Set(f).size,3);}else assert.deepEqual(f,p.profile.split('+'));}
      const R=game(s);assert.equal(R.run('CIRCUIT.resume()'),true);assert.deepEqual(saved(s).run.crew.focus,focus,'a reload neither rerolls nor drops the matchup draw');
      G.run('for(let i=0;i<5;i++)update(1/60);g.possession=0;g.score=[7,3];next("fixture",1);winMenu(1);winMenu(1e9)');
      const e=saved(s).run.crew.log[k];assert.equal(e.m,k);assert.equal(saved(s).run.crew.focus,null);
      for(const [name,d] of Object.entries(e.grow))for(const key of KEYS)assert.ok(d[key]>=0&&d[key]<=(focus.picks[name].includes(key)?2:1),name+' '+key);
      // repeated finalization: no second award
      const before=s[RUN];G.run('winMenu(1);winMenu(1e9);circuitAfterGame()');assert.equal(G.run('CIRCUIT.gameOver([7,0])'),false);assert.equal(s[RUN],before);
      keep(G);expectTeam(s);}}
});

test('a recruit joins with his own ratings, grows only from later wins, and survives a reload across the court change',()=>{
  const s={},G=game(s);G.run("CIRCUIT.openDraft('park',101)");draftAtPark(G);parkGame(G);
  const beaten=J(G,'CIRCUIT.beaten().players[1]');assert.equal(G.run('CIRCUIT.swap(1,0)&&(afterOffer(),true)'),true);
  assert.deepEqual(J(G,'CIRCUIT.run.team[0].ratings'),beaten.ratings,'no retroactive growth');assert.equal(saved(s).run.crew.log[0].grow[beaten.name],undefined);
  parkGame(G);assert.ok(saved(s).run.crew.log[1].grow[beaten.name],'grows from his first win with the crew');keep(G);parkGame(G);
  assert.equal(saved(s).run.where,'rec');const team=names(G);assert.equal(team[0],beaten.name);
  const H=game(s);H.el['#homeContinueCircuit'].onclick();H.el['#mapPlay'].onclick();assert.equal(H.run('circuitView'),'rec-pick');
  assert.deepEqual(names(H),team);assert.deepEqual(J(H,'ROSTER.slice(0,3).map(p=>p.ratings)'),J(G,'CIRCUIT.run.team.map(p=>p.ratings)'));expectTeam(s);
  assert.equal(H.run('CIRCUIT.run.team[0].profile'),beaten.profile);
});

test('the ceiling, not the 75 draft cap, limits earned ratings',()=>{
  // tuned to always roll the top value: signature ratings +2 and the rest +1 per win, capped at 80
  const s={},G=game(s);G.run("WGN.draft.growth.big=[0,0,1];WGN.draft.growth.small=[0,1];WGN.draft.growth.ceiling=80");
  const d=J(G,"CIRCUIT.openDraft('park',7)"),top=p=>Math.max(...KEYS.map(k=>p.ratings[k]));draftAtPark(G,d.offers.map(o=>o.indexOf(o.reduce((a,b)=>top(b)>top(a)?b:a))));
  const start=J(G,'CIRCUIT.run.team');for(let k=0;k<3;k++){parkGame(G);if(k<2)keep(G);}
  const log=saved(s).run.crew.log,now=J(G,'CIRCUIT.run.team');
  now.forEach((p,i)=>{for(const k of KEYS){assert.ok(p.ratings[k]<=80);if(p.profile!=='all')assert.equal(p.ratings[k],Math.min(80,start[i].ratings[k]+(p.profile.split('+').includes(k)?6:3)),p.name+' '+k);}});
  const best=Math.max(...now.flatMap(p=>KEYS.map(k=>p.ratings[k])));assert.ok(best>75,'earned ratings pass the 75 draft cap: '+best);expectTeam(s);
});

test('one loss anywhere ends the whole run; the next run is a fresh Park draft and keeps the permanent clears',()=>{
  const s={},G=game(s);draftAtPark(G);for(let k=0;k<3;k++){parkGame(G);if(k<2)keep(G);}G.run('CIRCUIT.run.moved=null;recNext()');
  const id=saved(s).run.id;recGame(G,1,false);assert.equal(G.run('circuitView'),'lost');assert.equal(s[RUN],undefined);
  assert.equal(JSON.parse(s[CLEARS]).lastRun.park,id,'the Park clear stays');
  G.run('beginZone("park")');assert.equal(G.run('circuitView'),'draft');const fresh=JSON.parse(s[DRAFT]).drafts;assert.deepEqual(Object.keys(fresh),['park']);
  for(const i of [2,2,2])G.run(`pickDraft(${i})`);assert.notEqual(saved(s).run.id,id);assert.equal(saved(s).run.where,'park');assert.equal(saved(s).run.crew.log.length,0);
  // a loss at The Park ends it the same way
  parkGame(G,false);assert.equal(s[RUN],undefined);assert.equal(G.run('circuitView'),'lost');
});

test('map travel and reloads are not losses; old clears never let a new run skip The Park',()=>{
  const s={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1',[CLEARS]:CLASSIC.parkClear.clears},G=game(s);
  G.el['#homeCircuit'].onclick();for(const z of ['Rec','Underpass']){G.el['#mapLocation'+z].onclick();assert.equal(G.el['#mapPlay'].disabled,true,z);assert.equal(G.el['#mapPlay'].textContent,'New runs start at The Park');}
  G.run('beginZone("rec")');G.run('showScout("rec")');assert.equal(s[DRAFT],undefined,'no draft at a later court, by the map or the court entry');
  G.run('showHomeMap("home")');draftAtPark(G);parkGame(G);
  G.run('circuitReturnToMap()');G.el['#mapBack'].onclick();const at=s[RUN];
  const H=game(s);assert.equal(H.run('CIRCUIT.savedRun().available'),true);H.el['#homeContinueCircuit'].onclick();H.el['#mapPlay'].onclick();
  assert.equal(H.run('circuitView'),'offer');assert.equal(s[RUN],at);keep(H);parkGame(H);keep(H);parkGame(H);assert.equal(saved(s).run.where,'rec');
  H.run('showHomeMap("map")');H.el['#mapLocationRec'].onclick();assert.equal(H.el['#mapPlay'].disabled,false);assert.equal(H.el['#mapPlay'].textContent,'Continue The Rec');
});

test('classic saves written by main keep classic rules: a v5 Rec offer, a v5 Park run, pending classic drafts',()=>{
  const s={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1',[RUN]:CLASSIC.v5RecOffer},G=game(s);
  assert.equal(G.run('CIRCUIT.resume()'),true);assert.equal(G.run('CIRCUIT.run.crew'),null);assert.equal(s[RUN],CLASSIC.v5RecOffer,'resume writes nothing');
  keep(G);assert.equal(saved(s).v,5);recGame(G,0,false);assert.equal(s[RUN],undefined);assert.equal(G.run('circuitView'),'lost');
  const p={[RUN]:CLASSIC.v5ParkSelected},P=game(p);P.el['#homeContinueCircuit'].onclick();P.el['#mapPlay'].onclick();assert.equal(P.run('circuitView'),null,'straight to its selected pregame');
  result(P,true);assert.equal(saved(p).v,5);assert.equal(P.run('CIRCUIT.run.crew'),null);
  // pending: a classic Underpass draft finishes as a classic Underpass run; a pending Park draft becomes this run's crew draft, offers verbatim
  const q={'wgn-progress':'{"v":1,"unlocked":["rec"]}','wgn-underpass-v1':'1',[DRAFT]:CLASSIC.pendingDrafts},Q=game(q),pend=JSON.parse(CLASSIC.pendingDrafts).drafts;
  Q.el['#homeCircuit'].onclick();Q.el['#mapLocationUnderpass'].onclick();assert.equal(Q.el['#mapPlay'].disabled,false);Q.el['#mapPlay'].onclick();
  assert.deepEqual(J(Q,"CIRCUIT.pendingDraft('underpass')"),pend.underpass);Q.run('pickDraft(0)');Q.run('pickDraft(2)');
  assert.equal(saved(q).v,5);assert.equal(saved(q).run.where,'underpass');assert.deepEqual(saved(q).run.draft.offers,pend.underpass.offers);
  const r={[DRAFT]:CLASSIC.pendingDrafts},R=game(r);R.el['#homeCircuit'].onclick();R.el['#mapLocationPark'].onclick();R.el['#mapPlay'].onclick();R.run('pickDraft(1)');
  assert.equal(saved(r).v,6);assert.deepEqual(saved(r).run.draft.offers,pend.park.offers);assert.deepEqual(saved(r).run.draft.picks,[0,2,1]);
  // the older fixture's v5 run with round-1 regulars still resumes as it was saved
  const o={[RUN]:JSON.stringify(REGULARS.checkpointV5)},O=game(o);assert.equal(O.run('CIRCUIT.resume()'),true);assert.equal(O.run('CIRCUIT.run.crew'),null);
});

test('crew saves: tampered growth is refused, Quick Game and the default build are untouched',()=>{
  const s={},G=game(s);draftAtPark(G);parkGame(G);keep(G);const good=s[RUN];
  const bad=JSON.parse(good);bad.run.team[0].ratings.three++;const t={[RUN]:JSON.stringify(bad)};assert.equal(game(t).run('CIRCUIT.savedRun().status'),'invalid');
  const bad2=JSON.parse(good);bad2.run.crew.log[0].grow[bad2.run.team[0].name].three=3;bad2.run.team[0].ratings.three+=3-JSON.parse(good).run.crew.log[0].grow[bad2.run.team[0].name].three;
  assert.equal(game({[RUN]:JSON.stringify(bad2)}).run('CIRCUIT.savedRun().status'),'invalid');
  const bad3=JSON.parse(good);bad3.run.crew.cleared=['park'];assert.equal(game({[RUN]:JSON.stringify(bad3)}).run('CIRCUIT.savedRun().status'),'invalid','no skipping a court');
  const bad4=JSON.parse(good);bad4.run.crew.log.push({...bad4.run.crew.log[0],m:1});assert.equal(game({[RUN]:JSON.stringify(bad4)}).run('CIRCUIT.savedRun().status'),'invalid','no extra award');
  // at The Rec: the run must show The Park as finished, with exactly its three wins
  const r={},H=game(r);draftAtPark(H);for(let k=0;k<3;k++){parkGame(H);if(k<2)keep(H);}const atRec=saved(r);assert.equal(game({[RUN]:r[RUN]}).run('CIRCUIT.savedRun().status'),'saved');
  const b5=JSON.parse(JSON.stringify(atRec));b5.run.crew.cleared=[];assert.equal(game({[RUN]:JSON.stringify(b5)}).run('CIRCUIT.savedRun().status'),'invalid');
  const b6=JSON.parse(JSON.stringify(atRec));b6.run.crew.log[2].zone='rec';assert.equal(game({[RUN]:JSON.stringify(b6)}).run('CIRCUIT.savedRun().status'),'invalid');
  G.run('syncHome()');assert.equal(G.el['#homeQuick'].disabled,true,'Quick Game waits while a run is live');
  G.run('CIRCUIT.quit()');assert.equal(J(G,'ROSTER.slice(0,3).map(p=>p.name)').join(),J(load(DIST,{storage:{}}),'ROSTER.slice(0,3).map(p=>p.name)').join());
  const Q=load(DIST,{storage:{}});assert.deepEqual(J(Q,'[0,1,2].map(iqOn)'),[false,false,false]);
  // the default build (no draft flag) keeps the authored per-court Circuit
  const D={},A=load(DIST,{storage:D});A.el['#homeCircuit'].onclick();A.el['#mapPlay'].onclick();assert.equal(A.run('circuitView'),'park-board');assert.equal(A.run('CIRCUIT.run.crew'),null);
});

test('later courts: same budget, sharper specialists with deeper weaknesses (tunable tiers), every name in a run distinct',()=>{
  const G=game({});const T=J(G,'WGN.draft.tiers');
  for(let seed=1;seed<=60;seed++){const d=J(G,`WGN.draft.generate(${seed},'park')`),ex=[...d.offers.flat(),...d.opponents.flat()];
    const rec=J(G,`WGN.draft.court(${seed},'rec',{exclude:{names:${JSON.stringify(ex.map(p=>p.name))},jerseys:${JSON.stringify(ex.map(p=>p.jersey))}}})`);
    const ex2=[...ex,...rec.opponents.flat()],und=J(G,`WGN.draft.court(${seed},'underpass',{exclude:{names:${JSON.stringify(ex2.map(p=>p.name))},jerseys:${JSON.stringify(ex2.map(p=>p.jersey))}}})`);
    for(const [c,z] of [[rec,'rec'],[und,'underpass']]){assert.equal(G.run(`WGN.draft.validCourt(${JSON.stringify(c)},'${z}')`),true);assert.equal(c.cap,75+T[z].peak);
      for(const p of c.opponents.flat()){const v=KEYS.map(k=>p.ratings[k]);assert.equal(v.reduce((a,b)=>a+b),300);assert.ok(Math.max(...v)<=c.cap);
        if(p.profile!=='all'){assert.ok(Math.min(...v)<=(p.profile.includes('+')?40:35)-T[z].weak,'a real weakness: '+p.profile+' '+v);}}}
    const all=[...ex,...rec.opponents.flat(),...und.opponents.flat()];assert.equal(new Set(all.map(p=>p.name)).size,all.length);assert.equal(new Set(all.map(p=>p.jersey)).size,all.length);}
});
