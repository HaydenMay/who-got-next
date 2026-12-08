// Deep contest floor (shooting.deepContestFloor / deepContestKnee; player-roles sets the floor, defaults = baseline).
// Anchor: planted top three (range 190), defender 25 px straight in front and set, no pickup. Real releases through the Shoot button
// (event timestamps, sub-frame exact), bisection on fire()'s own make. Shooter and defender are held in place every step.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const SPOT={x:205,y:255},FAR={x:380,y:372},HEAD25={x:205,y:230};
function court({three=30,defRating=80,def=HEAD25,mirror=false,over}={}){const G=load(DIST,{preset:'player-roles',overrides:over});const mx=x=>mirror?410-x:x;
  G.run(`applyLineups('average');reset('game');g.ready=0;g.wait=0;g.passFirst=false;g.mustClear=false;g.clock=12;g.possession=0;g.carry=0;g.control=0;g.cv={x:0,y:0};g.obsV={x:0,y:0};
    ROSTER[0].ratings={...ROSTER[0].ratings,three:${three}};ROSTER[3].ratings={...ROSTER[3].ratings,defense:${defRating}};
    for(const i of [1,2,4,5]){g.p[i].x=i%3===1?30:380;g.p[i].y=372;}globalThis.DEF={x:${mx(def.x)},y:${def.y}};globalThis.SH={x:${mx(SPOT.x)},y:${SPOT.y}};
    globalThis.PIN=()=>{g.p[3].x=DEF.x;g.p[3].y=DEF.y;g.p[0].x=SH.x;g.p[0].y=SH.y;};PIN();renderHud();simTS={t:1000,scale:1};0`);return G;}
function release(o,holdS){const G=court(o);G.run('sb.onpointerdown({pointerId:7,timeStamp:1000})');const N=Math.floor(holdS*60+1e-9);
  for(let k=0;k<N;k++)G.run(`PIN();update(1/60);simTS={t:${1000+(k+1)*1000/60},scale:1}`);G.run(`PIN();sb.onpointerup({pointerId:7,timeStamp:${1000+holdS*1000}})`);return G.run('g.flight.make');}
function greenMs(o){const C=.69*.92,edge=(lo,hi)=>{const a=release(o,lo);for(let i=0;i<22;i++){const m=(lo+hi)/2;if(release(o,m)===a)lo=m;else hi=m;}return (lo+hi)/2;};return (edge(C,1.1)-edge(.2,C))*1000;}
const W=(o,cls='planted')=>court(o).run(`PIN();windowFor(g.p[0],'${cls}').width`);
const OFF={shooting:{deepContestFloor:.0163}};   // zero strength = the old floor everywhere

test('anchor: Shooting 30 vs Defense 80, set 25 px head-on: about 20 ms total green by real release (not zero)',()=>{const ms=greenMs({});assert.ok(ms>=18&&ms<=22,ms.toFixed(2)+' ms');
  assert.ok(Math.abs(greenMs({over:OFF})-30)<0.5,'zero strength = today\'s 30 ms floor');});

test('more contest never widens the window: defender walked in from 70 px to 20 px head-on, every rating pair, no bump',()=>{
  for(const three of [30,60,70,90])for(const defRating of [50,80,90]){const G=court({three,defRating,def:FAR});let prev=1,pp=-1;
    for(let y=185;y<=235;y+=0.5){G.run(`DEF.x=205;DEF.y=${y};PIN()`);const q=JSON.parse(G.run("JSON.stringify(windowFor(g.p[0],'planted'))"));if(q.pressure<pp-1e-12)continue;
      assert.ok(q.width<=prev+1e-12,`S${three} D${defRating} y${y}`);if(prev<1)assert.ok(prev-q.width<.0016,`no step at p ${q.pressure.toFixed(3)} (S${three} D${defRating})`);prev=q.width;pp=q.pressure;}}});

test('ratings still separate: better Defense never helps the shooter, better Shooting always helps, at head-on 25 and side 30',()=>{
  for(const def of [HEAD25,{x:235,y:255}]){for(const three of [30,60,70,90]){const w=[50,80,90].map(d=>W({three,defRating:d,def}));assert.ok(w[0]>=w[1]&&w[1]>=w[2],`S${three}`);}
    for(const d of [50,80,90]){const w=[30,60,70,90].map(three=>W({three,defRating:d,def}));assert.ok(w[0]<w[1]&&w[1]<w[2]&&w[2]<w[3],`D${d}`);}}
  assert.ok(W({three:30,defRating:50})>W({three:30,defRating:80}),'Defense 50 vs 80 differ at the anchor');});

test('ordinary contests, open shots, layups, cut-off, heave and moving jumpers unchanged; zero strength = baseline everywhere',()=>{
  for(const three of [30,60,70,90])for(const defRating of [50,80,90])for(const def of [FAR,{x:235,y:255},{x:205,y:215},{x:225,y:236},HEAD25])for(const mirror of [false,true]){
    const o={three,defRating,def,mirror},b={...o,over:OFF};assert.equal(W({...o,over:OFF}),court(b).run(`PIN();windowFor(g.p[0],'planted').width`));
    for(const cls of ['layup','pull','fade'])assert.equal(W(o,cls),W(b,cls),cls);
    const p=court(o).run("PIN();windowFor(g.p[0],'planted').pressure");if(p<court(o).run('CFG.deepContestKnee'))assert.equal(W(o),W(b),'below the knee');
    assert.equal(W(o),W({...o,mirror:!mirror}),'mirror');}
  const G=court({});G.run('g.pickedUp=true');const c=JSON.parse(G.run("PIN();JSON.stringify(windowFor(g.p[0],'planted'))"));const B=court({over:OFF});B.run('g.pickedUp=true');
  assert.equal(c.width,B.run("PIN();windowFor(g.p[0],'planted').width"),'cut-off tier keeps its window');});

test('never below the deep floor, never zero',()=>{const G=court({three:30,defRating:90,def:{x:205,y:236}});const w=G.run("PIN();windowFor(g.p[0],'planted').width");
  assert.ok(w>=G.run('CFG.deepContestFloor')-1e-12&&w>0);});

test('review gate: actual timestamped releases straddle the 20 ms window',()=>{
  const center=.69*.92;assert.equal(release({},center-.011),false);assert.equal(release({},center-.010),true);
  assert.equal(release({},center+.010),true);assert.equal(release({},center+.011),false);
});
test('review gate: contested heaves keep the previous floor',()=>{
  const read=over=>{const G=court({over});G.run('SH.y=390;DEF.y=365;PIN()');return JSON.parse(G.run("JSON.stringify(windowFor(g.p[0],'planted'))"));};
  assert.deepEqual(read(undefined),read(OFF));assert.equal(read(undefined).far,true);
});
test('review gate: matched Red reads and release outcomes stay unchanged',()=>{
  for(const x of [150,205,260,380]){const results=[];for(const over of [undefined,OFF]){const G=court({over});
    G.run(`g.possession=1;g.carry=3;g.control=0;g.p[3].x=205;g.p[3].y=255;g.p[0].x=${x};g.p[0].y=230;g.windup={corner:false};`);
    results.push(G.run("JSON.stringify({read:aiShotRead(3),q:windowFor(g.p[3]),make:(aiRelease(),g.flight.make),air:g.flight.air||false})"));}assert.equal(results[0],results[1],`defender x ${x}`);}
});
