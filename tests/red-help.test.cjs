// Red help (defense.redHelp, on in preset player-roles). Hand-placed courts and their exact x-mirror, then real update() frames, real
// stick drives, a real Shoot hold and real two-tap passes. Nothing is teleported after setup.
// gamePlans pinned off here: these cases isolate Red help (Space the Floor's lift is covered in game-plan.test.cjs).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const deny=p=>{const d=Math.hypot(205-p[0],65-p[1]);return [p[0]+(205-p[0])*32/d,p[1]+(65-p[1])*32/d];};
// Blue 1 has the ball on the left wing; his Red (4) trails him unless R overrides; Reds 3 and 5 at their deny spots.
function court({help=true,mirror=false,B={},R={},preset='player-roles'}={}){const G=load(DIST,{preset,overrides:preset==='player-roles'?{defense:{redHelp:help,gamePlans:false}}:undefined});G.run("applyLineups('average');reset('game')");
  const b={0:[205,285],1:[80,185],2:[348,175],...B},r={3:deny(b[0]),4:[70,215],5:deny(b[2]),...R};
  G.run('g.ready=0;g.wait=0;g.passFirst=false;g.possession=0;g.carry=1;g.control=1;g.clock=12;g.mustClear=false;g.cv={x:0,y:0};g.obsV={x:0,y:0}');
  for(const [i,[x,y]] of Object.entries({...b,...r}))G.run(`g.p[${i}].x=${mirror?410-x:x};g.p[${i}].y=${y}`);G.run('ptr={id:1,dead:false,dt:g.deadTurn,ctrl:g.control}');
  G.run('globalThis.HS=[];');return G;}
const frame=G=>{G.run('update(1/60);{const k=g.rh?g.rh.helper:-1;if(HS[HS.length-1]!==k)HS.push(k);}');};
// drive full tilt at the rim until `stopAt` px from it, then hold Shoot `hold` s (released by the test after)
function driveAndGather(G,stopAt=60,hold=.6){for(let k=0;k<120&&G.run('dist(g.p[g.carry],h)')>stopAt&&!G.run('g.pickedUp');k++){G.run('{const a=g.p[g.carry],d=dist(a,h);g.stick={dx:(h.x-a.x)/d*60,dy:(h.y-a.y)/d*60};}');frame(G);}
  G.run('g.stick=null;ptr=null');if(hold>0){G.clock.now+=1;G.run(`sb.onpointerdown({pointerId:7,timeStamp:${G.clock.now}})`);for(let k=0;k<Math.round(hold*60);k++){G.clock.now+=1000/60;G.run(`simTS={t:${G.clock.now},scale:1}`);frame(G);}}}
const helpers=G=>J(G,'HS').filter(k=>k>=0);

test('off by default: the baseline presets never help',()=>{for(const preset of ['possession-rules','v0.17']){const G=court({preset});driveAndGather(G);assert.equal(G.run('g.rh||null'),null,preset);}});

test('no threat, no help: a handler standing on the wing, and a drive the on-ball defender stays in front of',()=>{
  for(const mirror of [false,true]){const S=court({mirror});for(let k=0;k<120;k++)frame(S);assert.deepEqual(helpers(S),[],'stationary');
    const D=court({mirror,R:{4:[95,165]}});driveAndGather(D,60,0);assert.deepEqual(helpers(D),[],'good on-ball defense: no double');}});

test('beaten drive + gather: exactly one helper, the mirror picks the mirrored defender, the other Red stays home, the shot is more contested',()=>{
  const out={};for(const mirror of [false,true])for(const help of [false,true]){const G=court({help,mirror});driveAndGather(G);
    out[`${mirror}/${help}`]={hs:helpers(G),contest:G.run('contestOf(g.p[g.carry])'),home5:G.run('dist(g.p[5],g.p[2])')};}
  for(const mirror of [false,true]){const on=out[`${mirror}/true`],off=out[`${mirror}/false`];
    assert.deepEqual(on.hs,[3],'one helper, the defender of the top man');assert.deepEqual(off.hs,[]);
    assert.ok(on.home5<40,'the other off-ball Red keeps his man '+on.home5.toFixed(0));assert.ok(on.contest>off.contest+0.1,`contest ${off.contest.toFixed(2)} -> ${on.contest.toFixed(2)}`);}});

test('draw help, then kick out: a real lane to the helper\'s man once help has left; too early is still a fair interception',()=>{
  const kick=(mirror,wait)=>{const G=court({mirror});let t=null;
    for(let k=0;k<150;k++){if(G.run('dist(g.p[g.carry],h)')>58)G.run('{const a=g.p[g.carry],d=dist(a,h);g.stick={dx:(h.x-a.x)/d*60,dy:(h.y-a.y)/d*60};}');else G.run('g.stick=null');frame(G);
      if(t===null&&G.run('!!(g.rh&&g.rh.helper>=0)'))t=k;if(t!==null&&k-t>=wait*60)break;}
    G.run('g.stick=null;ptr=null;pick(0)');for(let k=0;k<15;k++)frame(G);G.run('pick(0)');for(let k=0;k<90&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)frame(G);
    return {G,res:G.run('g.possession===0&&g.carry===0')?'caught':G.run('g.possession===1')?'stolen':'other'};};
  for(const mirror of [false,true]){const late=kick(mirror,.7);assert.equal(late.res,'caught',`kick after help left (${mirror})`);
    // recover: help ends with the pass, the helper closes out on his own man, nobody re-helps, assignments are the natural ones
    const G=late.G,d=[];for(let k=0;k<150;k++){frame(G);if(k%15===14)d.push(G.run('dist(g.p[3],g.p[0])'));}assert.equal(G.run('g.rh.helper'),-1);
    assert.ok(d.every((x,i)=>i===0||x<=d[i-1]+0.5),'helper closes out steadily (no turning back): '+d.map(x=>x.toFixed(0)).join(','));assert.ok(d[d.length-1]<40,'helper back on his man within 2.5 s');
    assert.ok(G.run('dist(g.p[4],CFG.offBallCushion?offBallSpot(g.p[1],1):g.p[1])')<(G.run('CFG.offBallCushion')?13:45),'beaten defender back on his man (at his off-ball spot)');assert.ok(helpers(G).length<=1,'no oscillation: '+JSON.stringify(J(G,'HS')));
    assert.equal(kick(mirror,.15).res,'stolen','kick straight through the arriving helper is still picked off');}});

test('possession change or dead ball clears help; nobody in reach means nobody helps',()=>{
  const G=court();driveAndGather(G,60,.4);assert.ok(G.run('g.rh.helper>=0'));G.run(`liveFlip(1,4,'t')`);assert.equal(G.run('g.rh||null'),null);
  const D=court();driveAndGather(D,60,.4);D.run('lineup(1)');assert.equal(D.run('g.rh||null'),null);
  for(const mirror of [false,true]){const F=court({mirror,B:{0:[35,370],2:[375,365]}});driveAndGather(F);assert.deepEqual(helpers(F),[],'helpers too far');}});

test('first committed help frame moves toward the selected lane spot in both mirrors',()=>{
  for(const mirror of [false,true]){const G=court({mirror});let committed=false;
    for(let k=0;k<150&&!committed;k++){
      const before=J(G,'g.p.map(p=>({x:p.x,y:p.y}))');
      G.run('{const a=g.p[g.carry],d=dist(a,h);g.stick={dx:(h.x-a.x)/d*60,dy:(h.y-a.y)/d*60};}');frame(G);
      const helper=G.run('g.rh?g.rh.helper:-1');if(helper<0)continue;committed=true;
      const expected=J(G,`(()=>{const a=g.p[g.carry],p=${JSON.stringify(before)}[${helper}],L=dist(a,h)||1,ux=(h.x-a.x)/L,uy=(h.y-a.y)/L,gap=Math.min(CFG.redHelpGap,L*.5),v=g.cv||{x:0,y:0},driving=v.x*ux+v.y*uy>CFG.redHelpDrive,t=driving?clamp((p.x-a.x)*ux+(p.y-a.y)*uy,gap,Math.max(gap,L-6)):gap;return {x:a.x+ux*t,y:a.y+uy*t};})()`);
      const target=J(G,'{x:g.rh.tx,y:g.rh.ty}'),after=J(G,`g.p[${helper}]`),old=before[helper],dx=expected.x-old.x,dy=expected.y-old.y,len=Math.hypot(dx,dy),step=Math.min(len,G.run('CFG.denySpeed/60'));
      assert.ok(Math.hypot(target.x-expected.x,target.y-expected.y)<1e-7,`target at commitment (${mirror}): ${JSON.stringify({target,expected})}`);
      assert.ok(Math.hypot(after.x-(old.x+dx/len*step),after.y-(old.y+dy/len*step))<1e-7,`first step (${mirror})`);
    }
    assert.ok(committed,`helper committed (${mirror})`);
  }
});
