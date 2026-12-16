// Six-rating gameplay helpers (src/game/players.js, shot.js, ai.js) run as written, over the real tuning defaults and the player-roles
// rating switches, on a small stub court. Each test changes ONE rating and checks the direction of the change, the movement caps,
// near/far independence, the AI wiring, and that every other player keeps the shipped values exactly.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function world({ratings=true}={}){
  const ctx=vm.createContext({});vm.runInContext(src('src/config/namespace.js'),ctx);vm.runInContext(src('src/config/tuning.js'),ctx);
  const CFG=vm.runInContext('Object.fromEntries(Object.values(WGN.tuning).flatMap(g=>Object.entries(g).map(([k,s])=>[k,JSON.parse(JSON.stringify(s.v))])))',ctx);
  Object.assign(CFG,{playerRatings:ratings,openJumperTrim:.15,deepContestFloor:.0087});   // the player-roles switches used here
  Object.assign(ctx,{CFG,ROSTER:[],TEXT:{tier:{},band:{}},h:{x:205,y:40},arc:170,
    dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
    stepTo:(p,x,y,d)=>{const L=Math.hypot(x-p.x,y-p.y);if(L<=d){p.x=x;p.y=y;}else{p.x+=(x-p.x)/L*d;p.y+=(y-p.y)/L*d;}}});
  for(const f of ['src/game/players.js','src/game/shot.js','src/game/ai.js'])vm.runInContext(src(f),ctx,{filename:f});
  const run=js=>vm.runInContext(js,ctx);
  // Blue 0 shoots at the rim's line; Red 3 can be placed as the contest; everyone else far away.
  const place=(range,defAt=null)=>{ctx.g={possession:0,carry:0,control:0,pickedUp:false,p:[0,1,2,3,4,5].map(i=>({team:i<3?0:1,off:false,x:i<3?20+i:390,y:380}))};
    Object.assign(ctx.g.p[0],{x:205,y:40+range});if(defAt!==null)Object.assign(ctx.g.p[3],{x:205,y:40+range-defAt});};
  const set=(i,r)=>{ctx.ROSTER[i]={name:'P'+i,role:null,ratings:r};};
  for(let i=0;i<6;i++)set(i,{three:50,defense:50,rebounding:50});
  return {ctx,run,place,set,CFG};
}
const SIX={three:50,finishing:50,defense:50,rebounding:50,speed:50,dribbling:50};
const six=o=>({...SIX,...o});
const width=(W,cls,range,defAt=null)=>{W.place(range,defAt);return W.run(`windowFor(g.p[0],${JSON.stringify(cls)}).width`);};

test('legacy and Quick Game players keep every shipped value (three ratings, or ratings off)',()=>{
  const W=world();W.set(0,{three:70,defense:60,rebounding:40});
  for(const [cls,r] of [['planted',40],['layup',60],['planted',200],['pull',150]]){W.place(r);assert.equal(W.run(`shotScale(0,'${cls}',${r})`),W.run('shootScale(0)'));}
  W.place(60);assert.deepEqual(W.run('JSON.stringify(aiShotScales(0,60))'),JSON.stringify({rs:W.run("curveAt(CFG.aiRangeCurve,70)"),os:W.run("curveAt(CFG.aiOpenCurve,70)")}));
  for(const s of [46,82,88,165])assert.equal(W.run(`sixPaced(0,${s},1.17,true,.5)`),s*1.17);
  W.place(100);W.run('var q={x:g.p[0].x,y:g.p[0].y};stepBall(g.p[0],0,205,40,75,1/60);stepTo(q,205,40,75*(1/60))');assert.equal(W.run('g.p[0].y'),W.run('q.y'));
  assert.equal(W.run('sixTurn(0,1,0,1/60)'),1);
  const Off=world({ratings:false});Off.set(0,six({finishing:95,speed:95,dribbling:10}));Off.place(40);
  assert.equal(Off.run('shotScale(0,"layup",40)'),1);assert.equal(Off.run('sixPaced(0,165,1,true,.4)'),165);assert.deepEqual(Off.run('JSON.stringify(aiShotScales(0,40))'),'{"rs":1,"os":1}');
});

test('Blue windows: Finishing moves only finishes (layups and planted close shots), Jump Shooting only jumpers; contest still shrinks both',()=>{
  const W=world(),w=(r,cls,range,defAt)=>{W.set(0,six(r));return width(W,cls,range,defAt);};
  for(const [cls,range] of [['layup',60],['planted',40],['pull',50]]){
    assert.ok(w({finishing:85},cls,range)>w({finishing:30},cls,range),cls+' close: better finisher, wider');
    assert.equal(w({three:90},cls,range),w({three:20},cls,range),cls+' close: Jump Shooting does nothing');}
  for(const [cls,range] of [['planted',200],['planted',160],['fade',150]]){
    assert.ok(w({three:85},cls,range)>w({three:30},cls,range),cls+' far: better shooter, wider');
    assert.equal(w({finishing:95},cls,range),w({finishing:15},cls,range),cls+' far: Finishing does nothing');}
  assert.ok(w({finishing:85},'planted',40,15)<w({finishing:85},'planted',40),'contest still matters at the rim');
  assert.ok(w({three:85},'planted',200,15)<w({three:85},'planted',200),'contest still matters on a jumper');
  assert.ok(w({finishing:85},'planted',20)>w({finishing:85},'planted',200),'distance still matters');
  const mid=[w({finishing:90,three:20},'planted',90),w({finishing:20,three:90},'planted',90)];assert.ok(mid[0]!==mid[1],'between the bands both count (blend)');
});

test('Red make rule: Finishing sets the space needed at the rim, Jump Shooting the jumper; range never uses Finishing',()=>{
  const W=world(),read=(r,range,defAt=null)=>{W.set(3,six(r));W.ctx.g={possession:1,carry:3,p:[0,1,2,3,4,5].map(i=>({team:i<3?0:1,off:false,x:i<3?20+i:390,y:380}))};
    Object.assign(W.ctx.g.p[3],{x:205,y:40+range});if(defAt!==null)Object.assign(W.ctx.g.p[0],{x:205,y:40+range-defAt});return JSON.parse(W.run('JSON.stringify(aiShotRead(3))'));};
  assert.ok(read({finishing:85},40).reach<read({finishing:25},40).reach,'good finisher needs less space at the rim');
  assert.equal(read({three:90},40).reach,read({three:20},40).reach,'three does not change a finish');
  assert.ok(read({three:85},200).reach<read({three:25},200).reach,'good shooter needs less space on a jumper');
  assert.equal(read({finishing:95},200).reach,read({finishing:15},200).reach,'finishing does not change a jumper');
  assert.equal(read({finishing:99},230).inRange,read({finishing:1},230).inRange);assert.ok(read({three:90},230).inRange&&!read({three:20},200).inRange,'range is Jump Shooting');
  // a defender at 38 px: open for the good finisher, contested for the poor one (result decided by the rating, not by a scripted choice)
  assert.equal(read({finishing:90},40,38).open,true);assert.equal(read({finishing:20},40,38).open,false);
  // the selector's look at a spot uses the same rule
  W.set(3,six({finishing:90}));W.ctx.g={possession:1,carry:3,p:[0,1,2,3,4,5].map(i=>({team:i<3?0:1,off:false,x:i<3?20+i:390,y:380}))};Object.assign(W.ctx.g.p[0],{x:205,y:42});
  const near=f=>{W.set(3,six({finishing:f}));return W.run('decSpot(1,3,{x:205,y:80}).clean');};assert.equal(near(90),true);assert.equal(near(20),false);
});

test('pace: Speed sets off-ball pace, Dribbling only the with-ball share; with-ball never exceeds off-ball; factors stay clamped',()=>{
  const W=world(),pace=(r,ball,extra=1,turn=1)=>{W.set(1,six(r));W.ctx.g={p:[]};return W.run(`sixPaced(1,100,${extra},${ball},${turn})`);};
  assert.ok(pace({speed:85},false)>pace({speed:50},false)&&pace({speed:50},false)>pace({speed:25},false),'speed raises off-ball pace');
  assert.equal(pace({dribbling:95},false),pace({dribbling:10},false),'dribbling never changes off-ball pace');
  assert.ok(pace({dribbling:85},true)>pace({dribbling:25},true),'dribbling raises with-ball pace');
  for(const s of [0,20,35,50,65,80,100])for(const d of [0,20,50,80,100]){const off=pace({speed:s,dribbling:d},false),on=pace({speed:s,dribbling:d},true);
    assert.ok(on<=off,'with-ball <= off-ball at speed '+s+' dribbling '+d);assert.ok(on>=100*W.CFG.sixPaceClamp[0]*Math.min(...W.CFG.sixDribbleCurve.map(p=>p[1]))-1e-9);}
  const [lo,hi]=W.CFG.sixPaceClamp;assert.ok(pace({speed:100},false,1.6)<=100*hi+1e-9&&pace({speed:0},false,.5)>=100*lo-1e-9,'speed x defense-speed is clamped');
  assert.ok(pace({speed:85},false)<=100*W.CFG.sixSpeedCurve.at(-1)[1]+1e-9,'no runaway from the curve alone');
});

test('turns with the ball: a reversal costs pace by Dribbling, recovers smoothly, never exceeds 1, resets per handler',()=>{
  const W=world(),dip=d=>{W.set(0,six({dribbling:d}));W.ctx.g={};W.run('sixTurn(0,1,0,1/60)');return W.run('sixTurn(0,-1,0,1/60)');};
  assert.ok(dip(90)>dip(50)&&dip(50)>dip(20),'better handler keeps more pace through a reversal');
  W.set(0,six({dribbling:20}));W.ctx.g={};W.run('sixTurn(0,1,0,1/60)');const f0=W.run('sixTurn(0,-1,0,1/60)');let f=f0;const seen=[f0];
  for(let k=0;k<60;k++){f=W.run('sixTurn(0,-1,0,1/60)');seen.push(f);}assert.ok(seen.every((v,k)=>k===0||v>=seen[k-1])&&f<=1&&f>.99,'eases back to full');
  W.set(0,six({dribbling:20}));W.ctx.g={};W.run('sixTurn(0,1,0,1/60)');assert.ok(W.run('sixTurn(0,Math.cos(.05),Math.sin(.05),1/60)')>.999,'gentle curve: almost nothing');
  W.set(2,six({dribbling:20}));W.run('sixTurn(0,1,0,1/60);sixTurn(0,-1,0,1/60)');assert.equal(W.run('sixTurn(2,-1,0,1/60)'),1,'a new handler starts fresh');
});

test('the AI handler step uses his with-ball pace (Speed and Dribbling); the stick recovery tops out at his own pace',()=>{
  const W=world(),stepped=r=>{W.set(3,six(r));W.ctx.g={p:[{x:205,y:240}]};W.run('stepBall(g.p[0],3,205,40,75,.1)');return 240-W.run('g.p[0].y');};
  assert.ok(stepped({speed:85})>stepped({speed:25}),'faster');assert.ok(stepped({dribbling:85})>stepped({dribbling:25}),'better handler');
  W.set(3,six({speed:85,dribbling:85}));W.ctx.g={p:[{x:0,y:0}]};assert.ok(stepped({speed:85,dribbling:85})<=W.run('sixPaced(3,75)')*.1+1e-9,'with ball <= his off-ball step');
  W.ctx.g={recov:{i:0,t:10,v:0}};assert.equal(W.run('recovCap()'),W.CFG.stickMaxSpeed);assert.equal(W.run('recovCap(180)'),180);
});
