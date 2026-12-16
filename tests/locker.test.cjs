// Crew Locker v1.4 (src/config/locker.js, src/core/locker.js, src/ui/circuit.js) through the real build and its real Circuit
// entry points (Home > Circuit map > Play > draft at The Park > flyers > result screens). Rewards are credited from the saved run's
// evidence, keyed by run id + match index; full-clear kits only after Deadbolt; the clear never retires a run whose rewards
// were neither saved nor queued.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const RUN='wgn-circuit-run-v1',LOCK='wgn-locker-v1',OUTBOX='wgn-locker-outbox-v1',CLEARS='wgn-circuit-clears-v1';
const CLASSIC=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/classic-circuit-saves.json'),'utf8'));
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const game=(storage={},search='?procedural=1')=>load(DIST,{storage,search});
const saved=s=>JSON.parse(s[RUN]);
const locker=s=>JSON.parse(s[LOCK]);
const owned=G=>J(G,'[...LOCKER.state().owned]').filter(x=>x!=='default').sort();
function result(G,won,start=true,score){const sc=score||(won?[7,4]:[5,7]);
  G.run((start?'matchupPlay.onclick();':'')+`for(let i=0;i<5;i++)update(1/60);g.possession=${won?0:1};g.score=${JSON.stringify(sc)};next("fixture",1);winMenu(1);winMenu(1e9)`);}
function draftAtPark(G,picks=[0,1,2],seed){G.el['#homeCircuit'].onclick();if(seed!==undefined)G.run(`CIRCUIT.openDraft('park',${seed})`);
  G.el['#mapLocationPark'].onclick();G.el['#mapPlay'].onclick();assert.equal(G.run('circuitView'),'draft');for(const i of picks)assert.equal(G.run(`pickDraft(${i})`),true);}
const parkGame=(G,won=true,score)=>{G.run('recLaunch=0');assert.equal(G.run(`parkPick(${G.run('CIRCUIT.run.game')})`),true);result(G,won,true,score);};
const recGame=(G,id,won=true,score)=>{G.run('recLaunch=0');assert.equal(G.run(`recPick(${id})`),true);result(G,won,true,score);};
const bossGame=(G,won=true,score)=>{G.run('recLaunch=0');assert.equal(G.run('recBossPlay()'),true);result(G,won,false,score);};
const keep=G=>{assert.equal(G.run('CIRCUIT.keep()&&(afterOffer(),true)'),true);};
const nextCourt=G=>{assert.equal(G.run('circuitView'),'court-cleared');G.run('circuitBody.querySelector=()=>null;CIRCUIT.run.moved=null;recNext()');assert.equal(G.run('circuitView'),'rec-pick');};
// A whole carry-your-crew run that keeps the three draft picks: Park 3, Rec 3 locals + boss, Underpass 3 locals + boss.
function fullClear(G,{beforeDeadbolt,scores={}}={}){draftAtPark(G);
  for(let k=0;k<3;k++){parkGame(G,true,scores['park'+k]);if(k<2)keep(G);}nextCourt(G);
  for(const z of ['rec','underpass']){for(let i=0;i<3;i++){recGame(G,i,true,scores[z+i]);keep(G);}
    if(z==='underpass'&&beforeDeadbolt)beforeDeadbolt();bossGame(G,true,scores[z+'boss']);if(z==='rec')nextCourt(G);}
  assert.equal(G.run('circuitView'),'cleared');}

// ---- the approved catalog, exactly (id | name | primary | secondary)
const APPROVED=`asphalt|Asphalt|24262B|F0DDBC rec_classic|Rec Classic|182D53|EBC16A night_shift|Night Shift|563869|AAFFD9 regulars|Regulars|C9CED6|0B2545
fresh_ink|Fresh Ink|0F6E78|F2E2C4 founders|Founders|F3E6CD|224DBB second_wind|Second Wind|D9A62E|4B2350 away_game|Away Game|A03E38|ABD9EA
hometown|Hometown|2F5D3A|E8C872 signing_day|Signing Day|7FD0C5|24344D late_pickup|Late Pickup|3B2F2F|FF9F43 full_route|Full Route|263E56|F3D7A6
specialists|Specialists|5E548E|F8EDEB mixed_bag|Mixed Bag|E0AAFF|3C096C lanes|Different Lanes|7B2CBF|F6F1E9 two_way|Two-Way|8ECAE6|023047
no_easy|No Easy Buckets|454954|E69767 green_light|Green Light|1D6846|E7F2BE clean_glass|Clean Glass|E6EEF2|1D4E89 downhill|Downhill|7A3E1D|F3D9B1
track_meet|Track Meet|244BC2|FF9243 think_tank|Think Tank|2D1E4F|C4B5FD franchise|Franchise|1C1C1C|FF4D6D share_rock|Share the Rock|3D3A8C|F6C945
paint_only|Inside Job|F2EDE2|8A2BE2 box_out|Box Out|1B1B1F|58C4DD clamps|Clamps|3A3F44|E9FF70 shutout|Shutout|F7F7F2|111111
clean_hands|Clean Hands|FFD166|0E4D4D extra_pass|Extra Pass|E76F2A|1D1D1D`.split(/\s+(?=[a-z_]+\|)/).map(x=>x.trim().split('|'));

test('catalog: the 30 approved kits in order, exact ids, names and colors; default kit free; every kit has rule text',()=>{
  const G=game(),K=J(G,'WGN.locker.kits');assert.equal(APPROVED.length,30);assert.equal(K.length,30);
  K.forEach((k,i)=>{assert.deepEqual([k.id,k.name,k.primary.slice(1),k.secondary.slice(1)],APPROVED[i]);assert.ok(k.text.length>10&&k.text.length<120,k.id);assert.ok(!/[\u{1F300}-\u{1FAFF}☀-➿]/u.test(k.text),'no emoji');});
  assert.deepEqual(J(G,'[...LOCKER.state().owned]'),['default']);assert.equal(G.run('LOCKER.state().equipped'),'default');});

test('rules at their edges: strict "above" vs "at least", Different Lanes tie order, Franchise 85, Two-Way 60, Clamps 3, origins and kinds',()=>{
  const G=game(),R=(final,extra={})=>J(G,`LOCKER.runUnlocks(${JSON.stringify({k:'r',final,matches:[{k:'r:0',zone:'underpass',boss:'deadbolt',s:[7,2],rec:0,crew:true,ev:{pts:[1,1,1],outsideTries:0,lostLive:0,redOreb:0,extra:0}}],...extra})})`);
  const P=(r,o='draft',kind='single')=>({name:'x'+Math.random(),origin:o,kind,ratings:{three:50,finishing:50,defense:50,rebounding:50,speed:50,iq:50,...r}});
  assert.ok(!R([P({defense:70}),P({defense:71}),P({defense:71})]).includes('no_easy'),'70 is not above 70');
  assert.ok(R([P({defense:71}),P({defense:71}),P({defense:71})]).includes('no_easy'));
  assert.ok(!R([P({speed:70}),P({speed:71}),P({speed:90})]).includes('track_meet'));
  assert.ok(R([P({three:74}),P({three:74}),P({three:80})]).includes('green_light'));assert.ok(!R([P({three:73}),P({three:74}),P({three:80})]).includes('green_light'));
  assert.ok(R([P({iq:70}),P({iq:70}),P({iq:70})]).includes('think_tank'));
  assert.ok(R([P({three:60,defense:60}),P({three:60,defense:60}),P({three:60,defense:60})]).includes('two_way'));
  assert.ok(!R([P({three:59,defense:60}),P({three:60,defense:60}),P({three:60,defense:60})]).includes('two_way'));
  // lanes: tie between three and defense at 80 goes to three (tie priority), so two players share "three": no lanes
  assert.ok(R([P({three:77}),P({finishing:77}),P({defense:77})]).includes('lanes'));
  assert.ok(!R([P({three:80,defense:80}),P({three:79}),P({rebounding:77})]).includes('lanes'),'tie -> three; two threes');
  assert.ok(R([P({defense:80,three:79}),P({three:79}),P({rebounding:77})]).includes('lanes'));
  assert.ok(!R([P({three:77}),P({finishing:76}),P({defense:77})]).includes('lanes'));
  assert.ok(R([P({iq:85}),P(),P()]).includes('franchise'));assert.ok(!R([P({iq:84}),P(),P()]).includes('franchise'));
  // founders / second wind / origin mixes / kinds
  assert.ok(R([P(),P(),P()]).includes('founders'));assert.ok(R([P({},'rec'),P({},'park'),P({},'underpass')]).includes('second_wind'));
  assert.deepEqual(R([P(),P({},'rec'),P({},'underpass')]).filter(x=>['away_game','founders','second_wind'].includes(x)),['away_game']);
  assert.ok(R([P(),P(),P({},'park')]).includes('hometown'));assert.ok(R([P(),P({},'rec'),P({},'rec')]).includes('signing_day'));
  assert.ok(R([P(),P({},'underpass'),P({},'underpass')]).includes('late_pickup'));
  assert.ok(R([P({},'draft','single'),P({},'draft','pair'),P({},'draft','all')]).includes('mixed_bag'));assert.ok(R([P(),P(),P()]).includes('specialists'));
  // full route and clamps
  const three=[P(),P(),P()],bosses=s=>['kings','board','deadbolt'].map((b,i)=>({k:'r:'+i,zone:'x',boss:b,s:[7,s[i]],rec:0,crew:true,ev:{pts:[0,0,0],outsideTries:1,lostLive:1,redOreb:1,extra:0}}));
  assert.ok(R(three,{matches:bosses([3,3,3])}).includes('clamps'));assert.ok(!R(three,{matches:bosses([3,4,3])}).includes('clamps'));
  assert.ok(!R(three,{matches:bosses([0,0,0])}).includes('paint_only'),'an outside attempt vs Deadbolt');
  assert.ok(R(three,{locals:{rec:[0,1,2],underpass:[2,1,0]},localCount:{rec:3,underpass:3}}).includes('full_route'));
  assert.ok(!R(three,{locals:{rec:[0,2],underpass:[0,1,2]},localCount:{rec:3,underpass:3}}).includes('full_route'));
  // no Deadbolt win in the evidence = no full clear at all
  assert.deepEqual(R(three,{matches:[]}),[]);});

test('match feats from the evidence; anything malformed earns nothing',()=>{
  const G=game(),M=m=>J(G,`LOCKER.matchUnlocks(${JSON.stringify({k:'a:0',zone:'park',boss:null,s:[7,2],rec:0,crew:true,ev:{pts:[2,1,0],outsideTries:0,lostLive:1,redOreb:1,extra:0},...m})})`);
  assert.deepEqual(M({}),[]);assert.deepEqual(M({rec:1}),['fresh_ink']);assert.deepEqual(M({s:[7,0]}),['shutout']);
  assert.deepEqual(M({boss:'kings',ev:{pts:[1,1,1],outsideTries:0,lostLive:0,redOreb:2,extra:0}}),['share_rock','clean_hands']);
  assert.deepEqual(M({boss:'board',ev:{pts:[1,0,0],outsideTries:0,lostLive:1,redOreb:0,extra:0}}),['box_out']);
  assert.deepEqual(M({boss:'deadbolt',ev:{pts:[0,0,1],outsideTries:0,lostLive:1,redOreb:0,extra:3}}),['extra_pass']);
  assert.deepEqual(M({boss:'deadbolt',ev:{pts:[0,0,1],outsideTries:0,lostLive:1,redOreb:0,extra:2}}),[]);
  assert.deepEqual(M({boss:'board',ev:null}),[],'no evidence, no evidence feats');assert.deepEqual(M({s:[4,7]}),[],'a loss');assert.deepEqual(M({s:'7-0'}),[]);
  assert.deepEqual(M({boss:'deadbolt',ev:{pts:[1,1,'x'],outsideTries:0,lostLive:0,redOreb:0,extra:9}}),[]);});

test('first full clear: Night Shift and Founders arrive together on the result screen, from the real run',()=>{
  const s={},G=game(s);G.run('const _c=LOCKER.credit;LOCKER.credit=x=>{globalThis.__credits=(globalThis.__credits||[]).concat([x]);return _c(x);}');
  let tipoff=null;fullClear(G,{beforeDeadbolt:()=>{tipoff=saved(s).run.team;}});
  // forced results: no turnovers, boards or outside shots happened, and nobody scored a tracked bucket
  const got=owned(G);for(const id of ['night_shift','founders','clean_hands','box_out','paint_only','asphalt'])assert.ok(got.includes(id),id);
  for(const id of ['share_rock','second_wind','away_game','regulars','rec_classic','shutout','extra_pass','clamps'])assert.ok(!got.includes(id),id);
  const news=J(G,'CIRCUIT.run.newKits');assert.ok(news.includes('night_shift')&&news.includes('founders'),'one result');
  // the final trio is rated at the Deadbolt tip-off, before that win's growth
  const run=J(G,'__credits.flat().find(c=>c.kind==="run").run');assert.deepEqual(run.final.map(p=>p.ratings),tipoff.map(p=>({three:p.ratings.three,finishing:p.ratings.finishing,defense:p.ratings.defense,rebounding:p.ratings.rebounding,speed:p.ratings.speed,iq:p.ratings.iq})));
  assert.deepEqual(run.final.map(p=>p.origin),['draft','draft','draft']);assert.deepEqual(run.locals,{rec:[0,1,2],underpass:[0,1,2]});assert.ok(got.includes('full_route'));
  const L=locker(s);assert.deepEqual(L.n,{crew:11,circuit:11,clears:1});assert.equal(s[RUN],undefined,'run retired after the rewards were saved');
  assert.ok(JSON.parse(s[CLEARS]).cleared.includes('underpass'));
  // the screen says so
  assert.match(G.run('circuitKitNote()'),/New kits unlocked: \d+ · .*Night Shift.*Founders|Founders.*Night Shift/);});

test('no duplicates: repeated callbacks, retries, a reload mid-run and a stale tab never count a match twice',()=>{
  const s={},A=game(s);draftAtPark(A);parkGame(A);assert.equal(locker(s).n.crew,1);
  A.run('CIRCUIT.gameOver([7,0])');A.run('winMenu(1e9)');assert.equal(locker(s).n.crew,1,'a second game-over for the same game is ignored');
  keep(A);const B=game(s);B.el['#homeCircuit'].onclick();assert.equal(B.run('CIRCUIT.resume()'),true);assert.equal(locker(s).n.crew,1,'resume reconciles without recounting');
  // A plays on; B is now stale and its win must not count
  parkGame(A);assert.equal(locker(s).n.crew,2);keep(A);
  B.run('recLaunch=0');B.run(`parkPick(${B.run('CIRCUIT.run.game')})`);result(B,true,true,[7,0]);
  assert.equal(B.run('CIRCUIT.saveStatus()'),'conflict');assert.equal(locker(s).n.crew,2,'stale tab credits nothing');assert.ok(!owned(A).includes('shutout'));
  // the stale tab's loss neither credits nor retires A's run
  const C=game(s);C.el['#homeCircuit'].onclick();C.run('CIRCUIT.resume()');parkGame(A);assert.equal(locker(s).n.crew,3);
  C.run('recLaunch=0');C.run(`parkPick(${C.run('CIRCUIT.run.game')})`);result(C,false);assert.equal(locker(s).n.crew,3);assert.ok(s[RUN],'A still owns the save');});

test('loss: ends the run, earlier wins stay credited, no full-clear kits',()=>{
  const s={},G=game(s);draftAtPark(G);parkGame(G);keep(G);parkGame(G,true,[7,0]);keep(G);parkGame(G,false);
  assert.equal(G.run('CIRCUIT.run.over'),'lost');assert.equal(s[RUN],undefined);assert.deepEqual(locker(s).n,{crew:2,circuit:2,clears:0});
  assert.deepEqual(owned(G),['shutout']);});

test('failed reward writes: queued in the outbox, or the clear waits (run kept) until a retry succeeds',()=>{
  // locker blocked, outbox fine: the clear goes through and the queued rewards land on the next locker write
  const s={},G=game(s);s.__failKeys=[LOCK];fullClear(G);assert.equal(s[LOCK],undefined);assert.ok(JSON.parse(s[OUTBOX]).items.length>0);
  assert.equal(s[RUN],undefined,'queued counts as recoverable');s.__failKeys=[];
  const H=game(s);assert.equal(H.run('LOCKER.drain().status'),'saved');assert.equal(s[OUTBOX],undefined);
  assert.deepEqual(locker(s).n,{crew:11,circuit:11,clears:1});assert.ok(owned(H).includes('night_shift')&&owned(H).includes('founders'));
  // both blocked: Deadbolt is beaten but nothing retires; the retry saves rewards, then the clear
  const t={},K=game(t);let before=null;fullClear(K,{beforeDeadbolt:()=>{t.__failKeys=[LOCK,OUTBOX];before=saved(t).run;}});
  assert.equal(K.run('CIRCUIT.saveStatus()'),'rewardFailed');const kept=saved(t).run;
  assert.deepEqual([kept.id,kept.where,kept.crew.log.length],[before.id,'underpass',10],'pre-Deadbolt checkpoint kept');
  assert.ok(!(JSON.parse(t[CLEARS]).cleared||[]).includes('underpass'),'durable clear waits for the rewards');assert.equal(K.run("PROGRESS.cleared('underpass')"),true,'this page');
  assert.match(K.run('CIRCUIT.saveMessage()'),/rewards/i);
  t.__failKeys=[];assert.equal(K.run('CIRCUIT.retryRewards()'),true);assert.equal(t[RUN],undefined);assert.ok(JSON.parse(t[CLEARS]).cleared.includes('underpass'));
  assert.equal(locker(t).n.clears,1);assert.equal(K.run('CIRCUIT.retryRewards()'),false,'nothing left to retry');assert.equal(locker(t).n.clears,1);});

test('malformed saves: an unreadable locker is kept aside, not trusted; bad evidence in a run earns nothing but the run still resumes',()=>{
  const s={[LOCK]:'{not json'},G=game(s);assert.deepEqual(owned(G),[]);draftAtPark(G);parkGame(G);
  assert.equal(s[LOCK+'-unreadable'],'{not json');assert.equal(locker(s).n.crew,1);
  // corrupt the saved evidence of that win: the run stays valid (growth log intact) and the shape check refuses the feat
  const raw=saved(s);raw.run.crew.log[0].ev={pts:'all of them'};raw.run.crew.log[0].s=[7,0];s[RUN]=JSON.stringify(raw);
  const H=game(s);H.el['#homeCircuit'].onclick();assert.equal(H.run('CIRCUIT.resume()'),true);assert.ok(owned(H).includes('shutout'),'score evidence is intact');
  raw.run.crew.log[0].s='7-0';raw.run.crew.log[0].k='x:0';s[RUN]=JSON.stringify(raw);
  const K=game(s);K.el['#homeCircuit'].onclick();assert.equal(K.run('CIRCUIT.resume()'),true);assert.equal(locker(s).n.crew,1,'malformed match credits nothing');
  // a locker from a newer build is never overwritten
  const f={[LOCK]:JSON.stringify({v:9,own:{}})},F=game(f);draftAtPark(F);parkGame(F);assert.equal(JSON.parse(f[LOCK]).v,9);});

test('Classic and Quick Game: Classic wins count as Circuit wins (not crew wins) and resume; Quick Game credits nothing',()=>{
  // a Classic save written by main (v5 Park, selected): Continue > Play > win
  const s={[RUN]:CLASSIC.v5ParkSelected},G=game(s);G.el['#homeContinueCircuit'].onclick();G.el['#mapPlay'].onclick();result(G,true);
  assert.equal(G.run('!!CIRCUIT.run.crew'),false);assert.deepEqual(locker(s).n,{crew:0,circuit:1,clears:0});assert.equal(saved(s).v,5,'still a v5 classic save');
  // a Classic run started fresh in the default build
  const t={},C=game(t,'');assert.equal(C.run("CIRCUIT.start('park')"),true);result(C,true);assert.deepEqual(locker(t).n,{crew:0,circuit:1,clears:0});
  assert.equal(saved(t).run.wl.length,1,'classic evidence rides in the checkpoint');const R=game(t,'');R.el['#homeCircuit'].onclick();assert.equal(R.run('CIRCUIT.resume()'),true);
  assert.deepEqual(locker(t).n,{crew:0,circuit:1,clears:0},'reconciled, not recounted');
  const q={},Q=game(q,'');Q.run("reset('game');g.score=[7,0];g.possession=0;next('fixture',1);winMenu(1);winMenu(1e9)");assert.equal(q[LOCK],undefined,'Quick Game writes nothing');});

// ---- achievable with the actual offers and growth: a seeded run played through the real Circuit, choosing draft picks and
// recruits by a simple goal score (the same rule the calibration sim used to find these seeds). Wins are forced; the trio,
// offers, recruits and growth are all the game's own.
const kind=p=>p.profile==='all'?'all':p.profile.includes('+')?'pair':'single';
function playToward(G,seed,value){draftAtPark(G,[],seed);
  for(let i=0;i<3;i++){const d=J(G,"CIRCUIT.pendingDraft('park')"),team=d.picks.map((x,k)=>d.offers[k][x]);
    const o=d.offers[d.picks.length];let best=0,bv=-1e9;o.forEach((c,j)=>{const v=value([...team,c]);if(v>bv){bv=v;best=j;}});assert.equal(G.run(`pickDraft(${best})`),true);}
  const decide=()=>{if(G.run('CIRCUIT.canSwap()')!==true)return;const team=J(G,'CIRCUIT.run.team'),crew=J(G,'CIRCUIT.beaten().players');
    let best=null,bv=value(team);crew.forEach((c,r)=>{for(let s=0;s<3;s++){const t=team.slice();t[s]=c;const v=value(t);if(v>bv+1e-9){bv=v;best=[r,s];}}});
    if(best)assert.equal(G.run(`CIRCUIT.swap(${best[0]},${best[1]})&&(afterOffer(),true)`),true);else keep(G);};
  for(let k=0;k<3;k++){parkGame(G);if(k<2)decide();}nextCourt(G);
  for(const z of ['rec','underpass']){for(let i=0;i<3;i++){recGame(G,i);decide();}bossGame(G);if(z==='rec')nextCourt(G);}
  assert.equal(G.run('circuitView'),'cleared');}
test('Mixed Bag is reachable with real offers and growth (seed 387276924)',()=>{
  const G=game({});playToward(G,387276924,t=>{const ks=new Set(t.map(kind));return 10*ks.size+(ks.has('all')?5:0);});
  assert.ok(owned(G).includes('mixed_bag'),'mixed bag');assert.deepEqual(J(G,'CIRCUIT.run.team').map(kind).sort(),['all','pair','single']);});
test('Two-Way (60+ Jump Shooting and Defense) is reachable with real offers and growth (seed 1013904233)',()=>{
  const G=game({});playToward(G,1013904233,t=>t.reduce((a,p)=>a+Math.min(p.ratings.three,p.ratings.defense,60)+.01*(p.ratings.three+p.ratings.defense),0));
  assert.ok(owned(G).includes('two_way'),'two-way');});

// ---- Home Locker: equip, persistence, where the kit applies, the clash rule, and the read-only showcase
const seeded=(eq=null)=>({[LOCK]:JSON.stringify({v:1,rev:3,own:{night_shift:{at:'x'},away_game:{at:'x'}},n:{crew:11,circuit:11,clears:1},done:[],eq})});
test('equip: only earned kits; it survives a reload and dresses the Blue side in Circuit games only',()=>{
  const s=seeded(),G=game(s);G.el['#homeLocker'].onclick();assert.equal(G.el['#lockerScreen'].classList.contains('hide'),false);
  G.run("lockerSel='extra_pass';renderLocker()");assert.equal(G.el['#lockerEquip'].disabled,true,'locked kit: preview only');assert.equal(G.run('equipSelected()'),false);
  G.run("lockerSel='night_shift';renderLocker()");assert.equal(G.el['#lockerEquip'].disabled,false);G.el['#lockerEquip'].onclick();
  assert.equal(locker(s).eq,'night_shift');assert.equal(locker(s).n.crew,11,'equip touches nothing else');
  const H=game(s);assert.equal(H.run('LOCKER.state().equipped'),'night_shift','reopen');
  // circuitKit() is what the renderer's bodyV2Palette reads for the Blue side (null = the default kit); the 3D renders check the rest
  assert.equal(J(H,'circuitKit()'),null,'Quick Game / Home keep the default kit');
  draftAtPark(H);assert.deepEqual(J(H,'circuitKit()'),{primary:'#563869',secondary:'#AAFFD9'},'Circuit run wears it');
  const C=game({[LOCK]:s[LOCK]},'');C.run("CIRCUIT.start('park')");assert.deepEqual(J(C,'circuitKit()'),{primary:'#563869',secondary:'#AAFFD9'},'Classic Circuit too');
  C.run('CIRCUIT.quit()');assert.equal(J(C,'circuitKit()'),null);
  // a tampered selection of an unearned kit is ignored
  const t=seeded('extra_pass'),T=game(t);assert.equal(T.run('LOCKER.state().equipped'),'default');});

test('team contrast: Red keeps its colors unless the kit is too close, then wears a far-enough alternate; never both alike',()=>{
  const G=game({}),K=J(G,'[WGN.locker.defaultKit,...WGN.locker.kits]'),red=J(G,'WGN.bodyV2.palettes.burgundyGold');
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),d=(a,b)=>Math.hypot(...hex(a).map((v,i)=>v-hex(b)[i]));
  for(const k of K){const r=J(G,`lockerRedColors(${JSON.stringify({primary:k.primary,secondary:k.secondary})},${JSON.stringify(red)})`);
    assert.ok(d(k.primary,r.primary)>=110,`${k.id}: jerseys apart (${d(k.primary,r.primary).toFixed(0)})`);}
  assert.deepEqual(J(G,`lockerRedColors({primary:'#A03E38',secondary:'#ABD9EA'},${JSON.stringify(red)})`),{primary:'#f2f2ee',secondary:'#1c1c1c'},'Away Game: Red changes');
  assert.deepEqual(J(G,`lockerRedColors({primary:'#2f63d6',secondary:'#f3efe4'},${JSON.stringify(red)})`),red,'default: Red unchanged');});

test('?showcase=1: all 30 preview, nothing equips, nothing is written (not even an unreadable-store move)',()=>{
  const lk=o=>JSON.stringify(Object.keys(o).filter(k=>k.startsWith('wgn-locker')).sort().map(k=>[k,o[k]]));
  const s=seeded('night_shift'),before=lk(s),G=game(s,'?procedural=1&showcase=1');assert.equal(G.run('LOCKER_SHOWCASE'),true);
  G.run('showLocker()');for(const id of J(G,'WGN.locker.kits.map(k=>k.id)')){G.run(`lockerSel=${JSON.stringify(id)};renderLocker()`);
    assert.equal(G.el['#lockerEquip'].classList.contains('hide'),true,id);assert.equal(G.run('equipSelected()'),false,id);}
  G.run("lockerSel='away_game'");assert.equal(G.run('equipSelected()'),false,'even an earned kit');assert.equal(lk(s),before,'locker storage untouched');
  const bad={[LOCK]:'{oops',[OUTBOX]:JSON.stringify({v:1,items:[{kind:'match',k:'q:0',match:{k:'q:0',s:[7,0],rec:0,crew:true}}]})},B=game(bad,'?showcase=1'),b0=lk(bad);B.run('showLocker()');
  assert.equal(lk(bad),b0,'no drain, no move-aside in showcase');});

test('Locker preview always shows all three bands without changing roster or draft picks',()=>{
  const G=game({}), flags=ro=>[ro.hasHeadband,ro.hasRightArmband,ro.hasLeftArmband];
  const check=(expr)=>{
    const original=J(G,expr);
    assert.deepEqual(flags(J(G,'lockerFigure()')),[true,true,true]);
    assert.deepEqual(J(G,expr),original);
    assert.equal(G.run('lockerFigure()===('+expr+')'),false);
  };
  check('ROSTER[0]');
  draftAtPark(G);
  G.run('for (const k of ["hasHeadband","hasRightArmband","hasLeftArmband"]) CIRCUIT.run.team[0][k]=false');
  check('CIRCUIT.run.team[0]');
});
