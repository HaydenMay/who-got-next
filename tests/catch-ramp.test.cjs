// Catch ease-in (aim-pass preview only): a human Blue receiver starts at catchRampStart of his requested speed and eases to full over
// catchRampTime, timed from the catch. Real fixed-stick touch, real Aim taps, real update() frames; Red cleared away = open space.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
function court(search='?passButtons=aim'){const G=load(DIST,{preset:'player-roles',search});
  G.run("reset('game');g.ready=0;g.passFirst=true;renderHud();g.p[0].x=205;g.p[0].y=300;g.p[1].x=110;g.p[1].y=300;g.p[2].x=300;g.p[2].y=300;syncPassButtons()");return G;}
const act=(G,type)=>{for(const fn of G.el['#passAim'].L[type]??[])fn({pointerId:7,clientX:20,clientY:20,button:0,detail:1,cancelable:true,preventDefault(){}});};
const tapAim=G=>{act(G,'pointerdown');act(G,'pointerup');act(G,'click');};
const hold=(G,dx)=>{G.run("stickEl.getBoundingClientRect=()=>({left:75,top:550});setStickMode('fixed')");G.ev('pointerdown',75,550,1);G.ev('pointermove',75+dx,550,1);G.run('syncPassButtons()');};
const catchIt=G=>G.run("g.p.slice(3).forEach(p=>p.off=true);g.p[g.flight.to].x=g.flight.x;g.p[g.flight.to].y=g.flight.y;update(1/60)");
// px/s of player i over the next n frames, and his y drift
function speeds(G,i,n=10){const out=[];let dy=0;for(let k=0;k<n;k++){const x=G.run(`g.p[${i}].x`),y=G.run(`g.p[${i}].y`);G.run('update(1/60)');
  out.push(Math.hypot(G.run(`g.p[${i}].x`)-x,G.run(`g.p[${i}].y`)-y)*60);dy+=Math.abs(G.run(`g.p[${i}].y`)-y);}return {v:out,dy};}
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<0.05,`${msg}: ${a.toFixed(2)} vs ${b.toFixed(2)}`);

test('full stick after the mandatory first pass: 60% on the first frame, full by 150 ms, same direction, handoff kept',()=>{
  const G=court();hold(G,-50);tapAim(G);assert.equal(G.run('g.passFirst'),true,'the first pass is the mandatory one');catchIt(G);
  assert.deepEqual([G.run('g.control'),G.run('ptr.ctrl'),G.run('g.stick.dx'),G.run('ptr.dead')],[1,1,-50,false],'held-stick handoff intact');
  const S=G.run('CFG.stickMaxSpeed'),a=G.run('CFG.catchRampStart'),T=G.run('CFG.catchRampTime'),{v,dy}=speeds(G,1);
  near(v[0],S*a,'first frame, no delay');for(let k=0;k<10;k++)near(v[k],S*Math.min(1,a+(1-a)*(k/60)/T),'frame '+(k+1));
  assert.ok(v.every((x,k)=>k===0||x>=v[k-1]),'never slows');near(v[9],S,'full speed at 150 ms');assert.equal(dy,0,'steering unchanged (straight left)');
  near(speeds(G,1,5).v[4],S,'stays at full');assert.equal(G.run('g.catchRamp??null'),null);});

test('partial stick stays proportional; a later pass ramps the same way',()=>{
  const full=court();hold(full,-50);tapAim(full);catchIt(full);const f=speeds(full,1).v;
  const part=court();hold(part,-25);tapAim(part);catchIt(part);const p=speeds(part,1).v;
  assert.ok(p[9]<f[9]*.5,'a partial stick is slower');for(let k=0;k<10;k++)near(p[k]/p[9],f[k]/f[9],'same share of its own speed at frame '+(k+1));
  const second=court();hold(second,-50);tapAim(second);catchIt(second);second.run('pass(2)');catchIt(second);near(speeds(second,2,1).v[0],f[0],'second catch starts at 60% too');});

test('waiting still: the ramp is timed from the catch, so a late first touch gets no fresh ramp',()=>{
  const S=load(DIST,{preset:'player-roles'}).run('CFG.stickMaxSpeed');
  for(const [wait,expect] of [[12,1],[6,null]]){const G=court();hold(G,-50);tapAim(G);G.ev('pointerup',25,550,1);catchIt(G);assert.equal(G.run('!!g.stick'),false,'not touching at the catch');
    for(let k=0;k<wait;k++)G.run('update(1/60)');assert.equal(G.run('g.p[1].x'),G.run('g.p[1].x'),'still');hold(G,-50);const v=speeds(G,1,1).v[0];
    if(expect)near(v,S,'after 200 ms of waiting: full speed at once');
    else near(v,S*G.run('CFG.catchRampStart+(1-CFG.catchRampStart)*0.1/CFG.catchRampTime'),'touch at 100 ms: continues the same ramp, not 60% again');}});

test('turnovers and dead balls never carry it; default game and two-button comparison never ramp',()=>{
  const st=court();hold(st,-50);tapAim(st);st.run("g.p[3].x=g.flight.x;g.p[3].y=g.flight.y;g.flight.elapsed=CFG.stealGrace;update(1/60)");
  assert.equal(st.run('g.possession'),1,'stolen');assert.equal(st.run('g.catchRamp??null'),null);
  const dead=court();hold(dead,-50);tapAim(dead);catchIt(dead);assert.ok(dead.run('!!g.catchRamp'));dead.run("next('test')");for(let k=0;k<600&&dead.run('!!(g.wait||g.ready)');k++)dead.run('update(1/60)');assert.equal(dead.run('g.catchRamp??null'),null,'dead ball: the next possession starts clean');
  const flip=court();hold(flip,-50);tapAim(flip);catchIt(flip);flip.run("liveFlip(1,3,'test')");assert.equal(flip.run('g.catchRamp??null'),null,'possession change clears it');
  const S=flip.run('CFG.stickMaxSpeed');
  for(const search of ['','?passButtons=1']){const G=court(search);G.run("stickEl.getBoundingClientRect=()=>({left:75,top:550});setStickMode('fixed')");
    G.run('pass(1)');catchIt(G);assert.equal(G.run('g.catchRamp??null'),null,search||'default');G.ev('pointerdown',75,550,1);G.ev('pointermove',25,550,1);near(speeds(G,1,1).v[0],S,'full at once ('+(search||'default')+')');}});

test('no gate on a quick shot or a quick pass right after the catch',()=>{
  const sh=court();hold(sh,-50);tapAim(sh);catchIt(sh);sh.run('sb.onpointerdown({pointerId:9,timeStamp:1})');assert.ok(sh.run('!!g.shot'),'shot starts on the first frame after the catch');
  const ps=court();hold(ps,-50);tapAim(ps);catchIt(ps);ps.ev('pointermove',125,550,1);ps.run('syncPassButtons()');const want=ps.run('aimedPassTarget()');assert.ok(want===0||want===2,'re-aimed at a teammate at once: '+ps.el['#passAim'].textContent);tapAim(ps);
  assert.equal(ps.run('g.flight&&g.flight.to'),want,'quick aimed pass goes');});
