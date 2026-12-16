// Speed + IQ gameplay (draft.js schema 4) through the real game code: src/game/players.js, shot.js, ai.js, plan.js, flow.js, rebounds.js
// and update.js run as written, over the real tuning defaults, on a small stub court (no DOM, no build). Ratings are switched on the way a
// new draft does it on the default possession-rules preset (CFG.playerRatings stays false; draftSixRatingsActive = true).
// Paired fixtures change ONE rating (or who holds the stick) and compare. Legacy players are checked against the shipped values.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const GAME=['players','shot','ai','plan','flow','rebounds','update'].map(f=>'src/game/'+f+'.js');
function world({draft=true,cfg={}}={}){
  const ctx=vm.createContext({});vm.runInContext(src('src/config/namespace.js'),ctx);vm.runInContext(src('src/config/tuning.js'),ctx);
  const CFG=vm.runInContext('Object.fromEntries(Object.values(WGN.tuning).flatMap(g=>Object.entries(g).map(([k,s])=>[k,JSON.parse(JSON.stringify(s.v))])))',ctx);
  Object.assign(CFG,cfg);
  const T=new Proxy(()=>'',{get:(t,k)=>k===Symbol.toPrimitive?()=>'':T,apply:()=>''});
  Object.assign(ctx,{CFG,ROSTER:[],TEXT:T,h:{x:205,y:40},arc:170,W:410,BND:{minX:10,maxX:400,minY:10,maxY:430},COURT:{clearPad:4},LAYOUT:{cutFx:{rise:10}},
    bases:[{x:205,y:300},{x:80,y:200},{x:330,y:200}],shotPointer:null,ptr:null,stick:null,
    dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
    stepTo:(p,x,y,d)=>{const L=Math.hypot(x-p.x,y-p.y);if(L<=d){p.x=x;p.y=y;}else{p.x+=(x-p.x)/L*d;p.y+=(y-p.y)/L*d;}},
    segDist:(o,a,b,skip=0)=>{const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1e-9,t=Math.max(0,Math.min(L,((o.x-a.x)*dx+(o.y-a.y)*dy)/L));
      if(t<skip)return 1e9;return Math.hypot(o.x-(a.x+dx*t/L),o.y-(a.y+dy*t/L));},
    killIfStale:()=>{},renderHud:()=>{},keyVec:()=>ctx.stick,hideStick:()=>{},handoffAimStick:()=>{},startCatchRamp:()=>{},previewOffBall:()=>false,circuitTendency:()=>null});
  for(const f of GAME)vm.runInContext(src(f),ctx,{filename:f});
  const run=js=>vm.runInContext(js,ctx);if(draft)run('draftSixRatingsActive=true');
  const set=(i,r,role=null)=>{ctx.ROSTER[i]={name:'P'+i,role,ratings:r};};
  for(let i=0;i<6;i++)set(i,draft?iq():{three:50,defense:50,rebounding:50});
  const court=({poss=0,carry=0,control=carry,pos={}}={})=>{run(`g={active:true,win:false,wait:0,ready:0,goFlash:0,cutFx:null,mode:'game',turn:0,clock:12,think:0,canBurst:0,
    shot:null,windup:null,recov:null,catchRamp:null,possession:${poss},carry:${carry},control:${control},pickedUp:false,passFirst:false,mustClear:false,kicked:false,
    flight:null,outlet:null,trap:null,rx:null,rh:null,obsV:{x:0,y:0},cv:{x:0,y:0},drill:{cuts:0},msg:'',score:[0,0],
    p:[0,1,2,3,4,5].map(i=>({team:i<3?0:1,off:false,x:[205,90,320,205,100,310][i],y:[300,200,200,270,190,190][i]}))}`);
    for(const [i,[x,y]] of Object.entries(pos))run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);};
  const at=i=>JSON.parse(run(`JSON.stringify({x:g.p[${i}].x,y:g.p[${i}].y})`));
  return {ctx,run,set,court,at,CFG};
}
const iq=(o={})=>({three:50,finishing:50,defense:50,rebounding:50,speed:50,iq:50,...o});
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const frames=(W,n)=>{for(let k=0;k<n;k++)W.run('update(1/60)');};

test('only Speed + IQ players take the new paths; legacy, Dribbling and ratings-off players keep every shipped value',()=>{
  const W=world();W.court();W.set(0,{three:70,defense:60,rebounding:40});W.set(1,{three:50,finishing:60,defense:50,rebounding:50,speed:70,dribbling:40});W.set(2,iq());
  assert.deepEqual([0,1,2].map(i=>W.run(`iqOn(${i})`)),[false,false,true]);W.set(5,{...iq(),dribbling:50});assert.equal(W.run('iqOn(5)'),false,'a Dribbling record is never read as Speed + IQ');
  for(const i of [0,1])assert.equal(W.run(`iqRead(${i})`),1),assert.equal(W.run(`iqEdge(${i})`),0);
  for(const [cls,r] of [['planted',40],['layup',60],['pull',150]])assert.equal(W.run(`shotScale(0,'${cls}',${r})`),W.run('shootScale(0)'));
  assert.equal(W.run('sixPaced(0,88,1.17,true)'),88*1.17);
  const off=world({draft:false});off.court();off.set(2,iq({iq:75,speed:75,finishing:75}));
  assert.equal(off.run('iqOn(2)'),false,'ratings off (Quick Game, default preset outside a new draft): no Speed + IQ path');
  assert.equal(off.run('sixPaced(2,88,1.17,true)'),88*1.17);assert.equal(off.run('iqRead(2)'),1);
});

test('Jump Shooting governs every jumper, short pull-ups included; Finishing governs layups and planted rim finishes (Blue window and Red read)',()=>{
  const W=world(),win=(cls,range)=>{W.court({pos:{0:[205,40+range],3:[400,420],4:[20,420],5:[380,20]}});return W.run(`windowFor(g.p[0],'${cls}').width`);};
  const R=W.CFG.rimFinishDist;
  const cases=[['layup',60,'finishing'],['planted',R-5,'finishing'],['planted',R+10,'three'],['pull',30,'three'],['fade',40,'three'],['planted',200,'three']];
  for(const [cls,range,gov] of cases){const other=gov==='three'?'finishing':'three';
    W.set(0,iq({[gov]:75}));const hi=win(cls,range);W.set(0,iq({[gov]:30}));const lo=win(cls,range);
    assert.ok(hi>lo,`${cls} @${range}: ${gov} 75 opens it more than 30`);
    W.set(0,iq({[other]:75}));const a=win(cls,range);W.set(0,iq({[other]:30}));assert.equal(win(cls,range),a,`${cls} @${range}: ${other} has no say`);}
  // Red: the space a Red shooter needs at the rim comes from Finishing, outside it from Jump Shooting; range from Jump Shooting only
  W.court();W.set(3,iq({finishing:75}));const fin=JSON.parse(W.run(`JSON.stringify(aiShotScales(3,${R-5}))`));W.set(3,iq({finishing:30}));
  assert.ok(fin.os<JSON.parse(W.run(`JSON.stringify(aiShotScales(3,${R-5}))`)).os);assert.equal(JSON.parse(W.run(`JSON.stringify(aiShotScales(3,${R+10}))`)).os,W.run('curveAt(CFG.aiOpenCurve,50)'));
});

test('the human picks the shot type: ratings never change what a Shoot press becomes',()=>{
  const W=world();W.ctx.sb={disabled:false};W.ctx.simTS={t:null,scale:1};
  for(const [pos,v] of [[[205,110],{x:0,y:-60}],[[205,100],{x:0,y:0}],[[205,180],{x:0,y:-80}],[[205,110],{x:60,y:20}]]){const seen=new Set();
    for(const r of [iq({finishing:75,three:25,speed:75}),iq({finishing:25,three:75,speed:25})]){W.court({pos:{0:pos}});W.set(0,r);W.run(`g.cv=${JSON.stringify(v)};beginShot(0)`);seen.add(W.run('g.shot.cls'));}
    assert.equal(seen.size,1,'same press, same class '+[...seen]);}
});

test('Speed is one pace: off ball, on ball and on defense; the ball costs everyone the same share; Defense never moves anyone faster',()=>{
  const W=world();W.court();
  W.set(0,iq({speed:75}));W.set(1,iq({speed:45}));
  assert.ok(W.run('sixPaced(0,88)')>W.run('sixPaced(1,88)'));assert.ok(W.run('sixPaced(0,75,1,true)')>W.run('sixPaced(1,75,1,true)'));
  assert.equal(W.run('sixPaced(0,75,1,true)/sixPaced(0,75)'),W.CFG.iqBallShare);assert.equal(W.run('sixPaced(1,75,1,true)/sixPaced(1,75)'),W.CFG.iqBallShare);
  W.set(3,iq({speed:60,defense:75}));const fast=W.run('sixPaced(3,82,defSpeed(3))');W.set(3,iq({speed:60,defense:30}));assert.equal(W.run('sixPaced(3,82,defSpeed(3))'),fast,'no Defense movement bonus');
  // an equally fast defender closes on the handler at the same base pace
  for(const s of [30,50,75]){W.set(0,iq({speed:s}));W.set(3,iq({speed:s}));assert.ok(W.run('sixPaced(3,100)')>W.run('sixPaced(0,100,1,true)'));}
  // real stick frames: the human's own Speed, with the ball at the shared share
  // without the ball = the human on defense (the only time he is off the ball); with it = the human handler; same stick, same base speed
  const stickRun=(r,withBall)=>{W.court(withBall?{poss:0,carry:0,control:0,pos:{0:[205,330],3:[400,420],4:[20,420],5:[380,20]}}:{poss:1,carry:4,control:0,pos:{0:[205,330],3:[400,420],4:[20,420],5:[380,20]}});
    W.set(0,r);W.ctx.stick={dx:0,dy:-70};
    const a=W.at(0);frames(W,20);W.ctx.stick=null;return d(a,W.at(0));};
  const f75=stickRun(iq({speed:75}),false),f45=stickRun(iq({speed:45}),false),b75=stickRun(iq({speed:75}),true);
  assert.ok(f75>f45,'faster human covers more ground');assert.ok(Math.abs(b75/f75-W.CFG.iqBallShare)<1e-9,'ball = the shared share');
});

test('Defense is contest execution: at the same gap 75 beats 45, a clearly closer 45 beats a late 75 (Blue window and Red reach)',()=>{
  const W=world(),win=(def,gap)=>{W.court({pos:{0:[205,200],3:[205,200-gap],4:[20,420],5:[380,20]}});W.set(3,iq({defense:def}));return W.run("windowFor(g.p[0],'planted').width");};
  assert.ok(win(75,40)<win(45,40),'same gap: 75 contests harder');assert.ok(win(45,24)<win(75,60),'clearly closer 45 beats a late 75');
  const reach=(def,gap)=>{W.court({poss:1,carry:3,control:1,pos:{3:[205,200],0:[205,200-gap],1:[20,420],2:[380,20]}});W.set(0,iq({defense:def}));return W.run('aiShotRead(3).open');};
  assert.equal(reach(75,48),false);assert.equal(reach(45,48),true,'same gap: only the 75 takes the look away');
});

test('IQ only for AI: the human-controlled Blue gets no IQ effect, and switching control moves it with the stick',()=>{
  const W=world();W.court({poss:0,carry:0,control:1});W.set(1,iq({iq:75}));W.set(2,iq({iq:20}));W.set(4,iq({iq:75}));
  assert.equal(W.run('iqRead(1)'),1);assert.equal(W.run('iqEdge(1)'),0);assert.ok(W.run('iqRead(2)')>1);assert.ok(W.run('iqRead(4)')<1);
  W.run('g.control=2');assert.ok(W.run('iqRead(1)')<1);assert.equal(W.run('iqRead(2)'),1);assert.equal(W.run('iqEdge(2)'),0);
});

test('IQ cut read (Cut plan): a sharper AI cutter starts sooner; legacy cutters keep no wait; every cutter still cuts',()=>{
  const start=r=>{const W=world();W.court({poss:0,carry:0,control:0,pos:{0:[205,260],1:[60,150],2:[400,420],3:[205,232],4:[130,200],5:[380,20]}});W.run('g.p[2].off=true;g.p[5].off=true');
    if(r)W.set(1,r);else W.set(1,{three:50,defense:50,rebounding:50});for(let k=1;k<=120;k++){W.run('planCutTick(1/60,0,g,true)');if(W.run('!!g.pc'))return {t:k/60,i:W.run('g.pc.i')};}return null;};
  const hi=start(iq({iq:75})),mid=start(iq()),lo=start(iq({iq:20})),old=start(null);
  for(const s of [hi,mid,lo,old])assert.ok(s&&s.i===1,'he cuts');assert.ok(hi.t<mid.t&&mid.t<lo.t,`75 ${hi.t} < 50 ${mid.t} < 20 ${lo.t}`);assert.ok(old.t<=2/60,'legacy: as shipped');
});

test('IQ outlet: ranks qualifying outlet cuts only (mirrored court); a low-IQ pair still gets the same safety outlet',()=>{
  const pick=(a,b)=>{const W=world();W.court({poss:0,carry:0,control:0,pos:{0:[205,70],1:[110,150],2:[300,150],3:[205,100],4:[40,60],5:[370,60]}});W.set(1,a);W.set(2,b);return JSON.parse(W.run('JSON.stringify(outletPlan())'));};
  const flat=pick(iq(),iq());assert.ok(flat,'a qualifying cut exists');
  assert.equal(pick(iq({iq:75}),iq({iq:25})).i,1);assert.equal(pick(iq({iq:25}),iq({iq:75})).i,2);
  const low=pick(iq({iq:20}),iq({iq:20}));assert.ok(low&&low.win>=0,'low IQ never removes the outlet');assert.deepEqual(low,flat);
  const W=world();W.court({poss:0,carry:0,control:0,pos:{0:[205,70],1:[110,150],2:[300,150],3:[205,100],4:[40,60],5:[370,60]}});W.set(1,iq({iq:20}));W.set(2,iq({iq:20}));
  assert.ok(W.run('outletPlan({all:true})')===null||W.run('outletPlan({all:true}).win')>=W.CFG.trapMinWindow,'trap show keeps its own window rule');
});

test('IQ relocation (Red shooter role): a sharper shooter gives up a covered spot sooner; legacy and low IQ hold it as shipped',()=>{
  // Red 4 is a shooter. Scan held spots along the arc; each is tried with the same court for every rating.
  const W=world(),R=W.CFG.relocatePad+170,pos={0:[205,250],1:[120,150],2:[300,160],3:[205,215],4:[90,170],5:[330,170]};
  const leaves=(r,cur)=>{W.court({poss:1,carry:3,control:0,pos});W.set(4,r,'shooter');W.run(`g.reloc={4:${JSON.stringify(cur)}}`);const s=JSON.parse(W.run('JSON.stringify(roleSpot(4))'));return s.x!==cur.x||s.y!==cur.y;};
  let found=null;for(let k=0;k<=200&&!found;k++){const a=Math.PI*(.06+.88*k/200),cur={x:205+Math.cos(a)*R,y:40+Math.sin(a)*R};
    if(!leaves({three:50,defense:50,rebounding:50},cur)&&leaves(iq({iq:75}),cur))found=cur;}
  assert.ok(found,'a spot a sharp shooter leaves and a shipped shooter keeps');assert.equal(leaves(iq({iq:20}),found),false);assert.equal(leaves(iq(),found),false);
});

test('IQ help (Red): a sharper help defender commits sooner; legacy commits at redHelpReact; No Threes still stays home',()=>{
  // Blue 0 is parked in the paint with his Red behind him (beaten); Blue 1 spots up outside the arc, Blue 2 stands inside it.
  const commit=(r,plans=false)=>{const W=world({cfg:{redHelp:true,gamePlans:plans,redPlans:plans}});
    W.court({poss:0,carry:0,control:0,pos:{0:[205,95],3:[205,140],4:[160,100],5:[255,100],1:[80,200],2:[300,120]}});
    if(plans)W.run("g.plan={offense:'none',defense:'none'};g.redPlan={offense:'none',defense:'no-threes'}");
    for(const j of [3,4,5])W.set(j,r||{three:50,defense:50,rebounding:50});
    for(let k=1;k<=90;k++){W.run('redHelpTick(1/60)');if(W.run('g.rh.helper')>=0)return {t:k/60,j:W.run('g.rh.helper')};}return null;};
  const hi=commit(iq({iq:75})),lo=commit(iq({iq:20})),old=commit(null);
  assert.ok(hi&&lo&&old,'all three commit');assert.ok(hi.t<old.t&&old.t<lo.t,`75 ${hi.t} < legacy ${old.t} < 20 ${lo.t}`);
  assert.ok(Math.abs(old.t-world().CFG.redHelpReact)<=1/60+1e-9);
  // mixed crew: each defender's own read. Red 4 (IQ 20) is the closer helper, Red 5 (IQ 75) reads it first and takes it.
  const mixed=(()=>{const W=world({cfg:{redHelp:true}});W.court({poss:0,carry:0,control:0,pos:{0:[205,95],3:[205,140],4:[160,100],5:[255,100],1:[80,200],2:[300,120]}});
    W.set(3,iq({iq:75}));W.set(4,iq({iq:20}));W.set(5,iq({iq:75}));for(let k=1;k<=90;k++){W.run('redHelpTick(1/60)');if(W.run('g.rh.helper')>=0)return W.run('g.rh.helper');}return -1;})();
  assert.equal(mixed,5);
  const home=commit(iq({iq:75}),true);assert.ok(home&&home.j===5,'No Threes: Red 4 stays home on the shooter, Red 5 helps');
});

test('IQ help (Blue AI): help range reads a beaten drive farther out with IQ; No Threes stays home; the human is never moved',()=>{
  // wi = weakIdx(1) = 4: Blue 1 guards Red 4. Handler 150 px out: shipped helpRange 160 helps; IQ 20 (x0.8 = 128) does not.
  const toward=(r,ctrl)=>{const W=world();W.court({poss:1,carry:3,control:ctrl,pos:{3:[205,190],0:[205,215],1:[60,150],4:[30,150],5:[380,150],2:[330,170]}});
    W.set(1,r);const b=W.at(1),tgt={x:205+(205-205)*W.CFG.helpDepth,y:190+(40-190)*W.CFG.helpDepth};frames(W,1);return d(b,tgt)-d(W.at(1),tgt);};
  const step=world().CFG.helpSpeed/60;
  assert.ok(Math.abs(toward(iq({iq:50}),0)-step)<.5,'IQ 50 = shipped help at 150 px');assert.ok(toward(iq({iq:20}),0)<step-.5,'IQ 20 does not read it from 150 px');
  assert.ok(Math.abs(toward({three:50,defense:50,rebounding:50},0)-step)<.5,'legacy: shipped');
  // the controlled Blue on defense is moved only by the stick
  assert.ok(Math.abs(toward(iq({iq:75}),1))<1e-9);
});

test('IQ boards: AI players move for the miss after an IQ-timed read at their own Speed; the human holds; low IQ still goes',()=>{
  const fly=(r,ctrl=1)=>{const W=world();W.court({poss:0,carry:0,control:ctrl,pos:{0:[205,215],3:[205,190],4:[120,200],1:[300,200],5:[300,230],2:[60,300]}});
    for(const i of [1,4])W.set(i,r);W.run("g.flight={kind:'shot',ox:205,oy:215,x:205,y:215,elapsed:0,duration:1,make:false,points:2}");const L=JSON.parse(W.run('JSON.stringify(rebLanding(g.flight))'));
    const b1=d(W.at(1),L),b4=d(W.at(4),L);frames(W,50);return {L,red:b4-d(W.at(4),L),blue:b1-d(W.at(1),L),W};};
  const hi=fly(iq({iq:75})),lo=fly(iq({iq:20})),slow=fly(iq({iq:75,speed:25}));
  assert.ok(hi.red>lo.red&&lo.red>0,'Red: sharper read gains more; a low read still moves');assert.ok(hi.red>slow.red,'Speed sets the pace');
  assert.equal(fly(iq({iq:75}),1).blue,0,'the human-controlled Blue is never moved');assert.ok(fly(iq({iq:75}),0).blue>0,'switch control: he becomes AI and reads it');
  const old=fly({three:50,defense:50,rebounding:50});assert.equal(old.red,0);assert.equal(old.blue,0);
});

test('Rebounding decides reachable boards after position, both teams: comparable spot 75 > 45, clearly inside 45 beats outside 75, nobody grabs through a body; IQ never changes the grab',()=>{
  const W=world();let s=1;W.ctx.R=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};W.run('rebRandom=()=>R()');
  const grab=(pos,rat,n=400)=>{let w=[0,0,0,0,0,0];for(let k=0;k<n;k++){W.court({pos});W.run('g.p[1].off=g.p[2].off=g.p[4].off=g.p[5].off=true');for(const [i,r] of Object.entries(rat))W.set(+i,r);
    const f={ox:205,oy:215};W.run(`rebound('',${JSON.stringify(f)})`);w[W.run('g.flight.to')]++;}return w;};
  const L=JSON.parse(W.run('JSON.stringify(rebLanding({ox:205,oy:215}))'));
  const near={0:[L.x-6,L.y+2],3:[L.x+6,L.y+2]};
  for(const [hiI,loI] of [[0,3],[3,0]]){const w=grab(near,{[hiI]:iq({rebounding:75}),[loI]:iq({rebounding:45})});assert.ok(w[hiI]>w[loI]*1.5,`comparable: 75 (${hiI}) ${w[hiI]} vs 45 ${w[loI]}`);}
  const inside={0:[L.x,L.y-4],3:[L.x,L.y+44]};const w=grab(inside,{0:iq({rebounding:45}),3:iq({rebounding:75})},100);assert.equal(w[0],100,'clearly inside 45 always wins');
  const boxed={0:[L.x,L.y+30],3:[L.x,L.y+12]};const b=grab(boxed,{0:iq({rebounding:75}),3:iq({rebounding:45})},100);assert.equal(b[3],100,'no grab through a body');
  const a1=grab(near,{0:iq({rebounding:60,iq:75}),3:iq({rebounding:60,iq:20})},200);s=1;const a2=grab(near,{0:iq({rebounding:60,iq:20}),3:iq({rebounding:60,iq:75})},200);s=1;
  const a0=grab(near,{0:iq({rebounding:60}),3:iq({rebounding:60})},200);assert.deepEqual(a1,a0);assert.deepEqual(a2,a0);
});
