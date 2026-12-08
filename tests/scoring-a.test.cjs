// Approved live player-roles open jumper trim; legacy defaults remain untouched.
// A: open jumpers get a narrower green (fades out with pressure; layups and contested shots unchanged).
// Fixture holds the defender and the shooter in place every step (body contact would otherwise nudge the shooter).
// Real release classification: Shoot pointer down/up with event timestamps (sub-frame exact), bisection on fire()'s own make.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const SPOT={x:205,y:255},FAR={x:380,y:372};
// Blue 0 planted at the top three (range 190), Red 3 the only nearby defender. def = where Red 3 stands (re-pinned every step).
function court(preset,{three=60,defRating=50,def=FAR,mirror=false,trim=null}={}){const G=load(DIST,{preset,overrides:trim===null?undefined:{shooting:{openJumperTrim:trim}}});const mx=x=>mirror?410-x:x;
  G.run(`applyLineups('average');reset('game');g.ready=0;g.wait=0;g.passFirst=false;g.mustClear=false;g.clock=12;g.possession=0;g.carry=0;g.control=0;g.cv={x:0,y:0};g.obsV={x:0,y:0};
    ROSTER[0].ratings={...ROSTER[0].ratings,three:${three}};ROSTER[3].ratings={...ROSTER[3].ratings,defense:${defRating}};g.p[0].x=${mx(SPOT.x)};g.p[0].y=${SPOT.y};
    for(const i of [1,2,4,5]){g.p[i].x=i%3===1?30:380;g.p[i].y=372;}globalThis.DEF={x:${mx(def.x)},y:${def.y}};globalThis.SH={x:${mx(SPOT.x)},y:${SPOT.y}};globalThis.PIN=()=>{g.p[3].x=DEF.x;g.p[3].y=DEF.y;if(g.carry===0){g.p[0].x=SH.x;g.p[0].y=SH.y;}};PIN();renderHud();simTS={t:1000,scale:1};0`);return G;}
const step=(G,n,dt=1/60)=>{for(let k=0;k<n;k++)G.run(`PIN();update(${dt});simTS={t:simTS.t+${dt*1000},scale:1}`);};
function release(preset,holdS,o={}){const G=court(preset,o);if(o.settle)step(G,o.settle);G.run('simTS={t:1000,scale:1};sb.onpointerdown({pointerId:7,timeStamp:1000})');
  const N=Math.floor(holdS*60+1e-9);step(G,N);G.run(`PIN();sb.onpointerup({pointerId:7,timeStamp:${1000+holdS*1000}})`);return {make:G.run('g.flight.make'),w:G.run('g.flight.w')};}
function greenMs(preset,o){const C=0.69*0.92,edge=(lo,hi)=>{const a=release(preset,lo,o).make;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(release(preset,m,o).make===a)lo=m;else hi=m;}return (lo+hi)/2;};
  return (edge(C,1.1)-edge(0.2,C))*1000;}
const press=(G,cls='planted')=>G.run(`PIN();windowFor(g.p[0],'${cls}').pressure`),width=(G,cls='planted')=>G.run(`PIN();windowFor(g.p[0],'${cls}').width`);
const HEAD25={x:205,y:230};   // 25 px straight in front (the earlier contest reading)

test('A actual releases: 15% narrower open jumpers at three ratings',()=>{
 const want={60:120.8,70:139.75,90:177.6};for(const three of [60,70,90])assert.ok(Math.abs(greenMs('player-roles',{three})-want[three])<1);
 assert.ok(Math.abs(greenMs('player-roles',{three:60,trim:0})-142.11)<1);
});
test('A does not affect default, layups or fully contested jumpers',()=>{
 const b=court('player-roles',{def:HEAD25,trim:0}),a=court('player-roles',{def:HEAD25});assert.equal(width(a),width(b));assert.equal(press(a),press(b));
 assert.equal(width(court('player-roles'),'layup'),width(court('player-roles',{trim:0}),'layup'));
 assert.equal(b.run('CFG.openJumperTrim'),0);assert.equal(a.run('CFG.shotCenter'),b.run('CFG.shotCenter'));assert.equal(a.run('CFG.meterTime'),b.run('CFG.meterTime'));
});
test('A window is monotonic from open to heavy, including fade boundary',()=>{
 for(const cls of ['planted','pull','fade']){const G=court('player-roles');G.run('DEF.x=205;PIN()');let previous=Infinity,prevP=-1,passedFade=false;
  for(let y=185;y<=255;y+=0.1){G.run(`DEF.y=${y};PIN()`);const p=press(G),w=width(G,cls);if(p+1e-9<prevP)continue;
   assert.ok(w<=previous+1e-10,`${cls} pressure ${p} width ${w} previous ${previous}`);if(prevP<.25&&p>=.25)passedFade=true;previous=w;prevP=p;}assert.ok(passedFade,cls);}
});

test('legacy presets keep baseline and zero restores baseline across pressure',()=>{for(const preset of ['v0.17','possession-rules'])assert.equal(court(preset).run('CFG.openJumperTrim'),0);const G=court('player-roles',{trim:0});for(let y=185;y<=255;y+=1){G.run(`DEF.x=205;DEF.y=${y};PIN()`);const got=width(G),base=G.run("Math.max(CFG.shotWinMin,shotBand(dist(g.p[0],h))*shootScale(0)*(1-CFG.contestShrinkRated*contestOf(g.p[0])))");assert.equal(got,base);}});
