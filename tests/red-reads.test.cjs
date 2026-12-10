// Red reads (defense.redReads, on in preset player-roles). Decision-level cases on hand-placed, exactly mirrored courts, plus real
// update() possessions. redRandom (tie-breaks only) is swapped for fixed values / a seeded generator.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load:loadAny}=require('./harness.cjs');
// Pinned: Red's hidden plan (redPlans, random No Threes / plan reads) is not under test here; Red keeps the baseline rules.
const load=(f,o={})=>loadAny(f,{...o,overrides:{...(o.overrides||{}),defense:{redPlans:false,...((o.overrides||{}).defense||{})}}});
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
const W=410,mir=P=>Object.fromEntries(Object.entries(P).map(([i,[x,y]])=>[i,[W-x,y]]));
// carrier c holds the ball; P = {index:[x,y]} for all six. Mirror partner of Red 4 is Red 5 (and Blue 1 <-> Blue 2).
// player-roles now runs the selector in standard play; these tests guard the SHIPPED Red play, so it is pinned off here.
function court(P,c=3,{preset='player-roles',passFirst=false,clock=12}={}){const G=load(DIST,{preset,overrides:preset==='player-roles'?{defense:{redDecide:false}}:undefined});G.run(`applyLineups('average');reset('game');liveFlip(1,${c},'t');g.ready=0;g.wait=0;g.mustClear=false;g.passFirst=${passFirst};g.clock=${clock};g.think=0;g.control=0;g.rr={swings:0,resets:0,from:-1,stall:0,lastD:null,reset:null};`);
  for(const [i,[x,y]] of Object.entries(P))G.run(`g.p[${i}].x=${x};g.p[${i}].y=${y}`);return G;}
// top handler, two wings; Blue 1 is 30 from Red 4, Blue 2 is 45 from Red 5 (right has more room)
const BASE={3:[205,285],4:[70,170],5:[340,170],0:[205,250],1:[70,140],2:[340,125]};

test('first pass: picks the receiver with more room, and the exact mirror picks the mirrored receiver',()=>{
  const a=court(BASE,3,{passFirst:true}),b=court(mir(BASE),3,{passFirst:true}),pa=a.run('redFirstPass()'),pb=b.run('redFirstPass()');
  assert.equal(pa,5);assert.equal(pb,5,'same (mirrored) player');assert.equal(a.run('g.p[5].x>205'),true);assert.equal(b.run('g.p[5].x<205'),true,'his side flips with the mirror');});

test('first pass: a true tie is broken at random, not by player order',()=>{const T={...BASE,2:[340,140]};   // both wings 30 from their man
  const G=court(T,3,{passFirst:true});assert.equal(G.run('redRandom=()=>0.2;redFirstPass()'),4);assert.equal(G.run('redRandom=()=>0.8;redFirstPass()'),5);
  const n=J(G,'(()=>{let s=7,c=0;redRandom=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};for(let k=0;k<400;k++)if(redFirstPass()===4)c++;return c;})()');
  assert.ok(n>160&&n<240,`left ${n}/400`);});

test('first pass: an unsafe lane loses to a safe one even with more room behind it',()=>{const P={...BASE,0:[275,230]};   // Blue 0 sits in the lane to Red 5
  assert.equal(court(P,3,{passFirst:true}).run('redFirstPass()'),4);assert.equal(court(mir(P),3,{passFirst:true}).run('redFirstPass()'),4);});

test('a clean look is taken after a short read, not on a fixed 2 s timer',()=>{const P={3:[205,250],4:[70,170],5:[340,170],0:[205,330],1:[70,140],2:[340,140]};   // nobody near the handler
  const G=court(P);let t=0;for(;t<120&&!G.run('!!g.windup');t++)G.run('update(1/60)');const s=t/60;
  assert.ok(s>=G.run('CFG.redMinLook')-0.02&&s<1.0,`shot after ${s.toFixed(2)} s`);assert.equal(G.run('g.msg'),G.run('TEXT.msg.redOpenLook'));});

test('stalled and contested: swing to an open teammate on a safe lane (mirrored too); no pass back to the passer unless he is open',()=>{
  const P={3:[120,190],4:[60,250],5:[330,150],0:[105,172],1:[60,225],2:[290,70]};   // handler covered; Red 5 open on the other side, lane clear
  for(const [Q,want] of [[P,5],[mir(P),5]]){const G=court(Q,3);G.run('g.think=CFG.redMinLook;g.rr.stall=CFG.redStallTime');assert.equal(G.run('redSwing(false,false)'),want);}
  const G=court(P,3);G.run(`g.rr.from=5;g.p[2].x=g.p[5].x;g.p[2].y=g.p[5].y-20`);assert.equal(G.run('redSwing(false,false)'),null,'covered passer is not an option');});

test('all covered, no safe swing: one bounded reset, then a shot; passes per possession are capped',()=>{
  const P={3:[230,160],4:[60,250],5:[330,150],0:[236,140],1:[70,232],2:[318,136]};const G=court(P,3);let resets=0,passes=0,shot=false;
  G.run('globalThis.NP=0;const _p=pass;pass=i=>{NP++;_p(i)}');
  for(let k=0;k<60*14&&!shot;k++){G.run('g.p[0].x=g.p[g.carry].x+4;g.p[0].y=g.p[g.carry].y-20;update(1/60)');resets=Math.max(resets,J(G,'g.rr?g.rr.resets:0'));shot=G.run('!!g.windup||!!(g.flight&&g.flight.kind==="shot")');}
  assert.ok(shot,'shot taken');assert.ok(resets<=G.run('CFG.redMaxResets'));assert.ok(G.run('NP')<=G.run('CFG.redMaxSwings'),'swings '+G.run('NP'));assert.ok(G.run('g.clock')>0,'before the clock');});

test('cut off: the man you left gets the kick; all covered with a safe roomier teammate gets a swing; nothing safe = forced after the hold',()=>{
  const cut=(P,hold='')=>{const G=court(P,3);G.run('g.control=2;g.pickedUp=true;g.cutT=0');   // the human holds Blue 2 where placed; hold = defenders kept in place each frame
    let k=0;for(;k<120&&G.run('g.pickedUp');k++)G.run(hold+'update(1/60)');return {k,flight:J(G,'g.flight&&g.flight.kind==="pass"?g.flight.to:null'),wind:G.run('!!g.windup'),msg:G.run('g.msg')};};
  const left={3:[205,250],4:[60,170],5:[340,170],0:[205,225],1:[180,200],2:[340,140]};   // Blue 1 left Red 4 to help
  assert.equal(cut(left).flight,4);assert.equal(cut(mir(left)).flight,4);
  const roomier={3:[205,250],4:[60,170],5:[340,170],0:[205,225],1:[60,140],2:[340,100]};assert.equal(cut(roomier).flight,5);assert.equal(cut(mir(roomier)).flight,5);
  const none={3:[205,250],4:[60,170],5:[340,170],0:[205,225],1:[110,205],2:[300,205]};const r=cut(none,`g.p[4].x=60;g.p[4].y=170;g.p[5].x=340;g.p[5].y=170;g.p[1].x=${none[1][0]};g.p[1].y=${none[1][1]};g.p[2].x=${none[2][0]};g.p[2].y=${none[2][1]};`);   // both lanes covered
  assert.equal(r.flight,null);assert.ok(r.wind);assert.ok(r.k/60>=0.8,'held '+(r.k/60).toFixed(2));});

test('low clock: shoots (or one pass to an open, in-range teammate); no passes under redLastPassClock',()=>{
  const P={3:[205,250],4:[60,170],5:[340,170],0:[205,228],1:[60,140],2:[340,140]};
  const G=court(P,3,{clock:2.5});G.run('g.think=CFG.redMinLook');G.run('update(1/60)');assert.ok(G.run('!!g.windup'),'shoots now');
  const O={...P,5:[300,230],2:[340,140]};const H=court(O,3,{clock:2.5});H.run('g.think=CFG.redMinLook;update(1/60)');assert.equal(J(H,'g.flight&&g.flight.to'),5,'open, in-range teammate gets it');
  const L=court(O,3,{clock:1.2});L.run('g.think=CFG.redMinLook;update(1/60)');assert.ok(L.run('!!g.windup')&&!L.run('!!g.flight'));});

test('full possessions from a real check end in a shot or turnover before the clock, every lineup, no hang',()=>{
  for(const red of ['mixed','shooters','bigs','stoppers','average'])for(let turn=0;turn<4;turn++){const G=load(DIST,{preset:'player-roles'});
    G.run(`applyLineups('${red}');reset('game');lineup(1);g.turn=${turn};{let s=${turn+3};redRandom=()=>(s=(s*16807)%2147483647)/2147483647;}`);let end=null;
    for(let k=0;k<60*16&&!end;k++){G.run('update(1/60)');if(G.run('!!(g.flight&&g.flight.kind==="shot")'))end='shot';else if(G.run('g.possession!==1'))end='turnover';else if(G.run('g.wait>0'))end=G.run('g.msg');}
    assert.ok(end==='shot'||end==='turnover',`${red} turn ${turn}: ${end}`);}});

test('off by default: the baseline presets keep the scripted Red',()=>{for(const preset of ['possession-rules','v0.17']){const G=load(DIST,{preset});G.run("reset('game');lineup(1)");
  for(let k=0;k<200;k++)G.run('update(1/60)');assert.equal(G.run('g.rr||null'),null,preset);assert.equal(G.run('CFG.redReads'),false);}});

// ---- release gate: the cutoff kick (and corner kick) obey the same pass deadline as swings.
const LATE={0:[205,225],1:[180,200],2:[340,140],3:[205,250],4:[60,170],5:[340,170]};   // reviewer repro: Blue 1 left Red 4 to help
function lateCut(clock,extra=''){const G=court(LATE,3,{clock});G.run(`g.think=1;g.control=2;g.pickedUp=true;g.cutT=CFG.cutReact;${extra}`);
  G.run('globalThis.NP=0;const _p=pass;pass=i=>{NP++;_p(i)};0');let end=null;
  for(let k=0;k<240&&!end;k++){G.run('update(1/60)');if(G.run('!!(g.flight&&g.flight.kind==="shot")'))end='shot';else if(G.run('g.wait>0'))end=G.run('g.msg');}
  return {G,end,passes:G.run('NP')};}

test('gate: cut off at 0.7 s with an open man (reviewer repro) shoots a legal shot instead of passing into a violation',()=>{
  const r=lateCut(.7);assert.equal(r.passes,0,'no pass past the deadline');assert.equal(r.end,'shot','the shot is released before the clock runs out');});

test('gate: boundary: the kick to the open man still happens just above the deadline, not at or under it',()=>{
  const dt=1/60,L=load(DIST,{preset:'player-roles'}).run('CFG.redLastPassClock');
  const above=lateCut(L+dt+0.02);assert.equal(above.passes,1,'kick above the deadline');assert.equal(J(above.G,'g.carry'),4);
  const at=lateCut(L+dt);assert.equal(at.passes,0,'at the deadline: no pass');assert.equal(at.end,'shot');
  const early=lateCut(8);assert.equal(early.passes,1,'early kick-out unchanged');});

test('gate: the corner kick obeys the deadline too',()=>{const corner=c=>{const G=court({3:[250,150],4:[30,95],5:[300,120],0:[205,330],1:[60,330],2:[330,330]},3,{clock:c});
    G.run(`g.turn=0;g.think=CFG.attackTime+0.1;g.control=0;globalThis.NP=0;const _p=pass;pass=i=>{NP++;_p(i)};0`);   // weak-side Red 4 in the left corner, nobody near
    G.run('g.p[0].x=g.p[3].x;g.p[0].y=g.p[3].y+30;update(1/60)');return {np:G.run('NP'),open:J(G,'cornerRead().open'),w:G.run('!!g.windup')};};
  const ok=corner(8);assert.equal(ok.np,1,'kick with time left');const late=corner(1.2);assert.equal(late.np,0,'no kick under the deadline');});

test('gate: pass-first and mandatory clearing are unchanged under a low clock',()=>{
  const P=court(LATE,3,{clock:.9,passFirst:true});P.run('g.think=CFG.passFirstAiDelay');P.run('update(1/60)');assert.equal(P.run('!!(g.flight&&g.flight.kind==="pass")'),true,'the check pass is a rule');
  const C=court({...LATE,3:[205,110]},3,{clock:.9});C.run('g.mustClear=true;g.pickedUp=false');let shot=false;
  for(let k=0;k<80&&!shot&&!C.run('g.wait>0');k++){C.run('update(1/60)');shot=C.run('!!g.windup||!!(g.flight&&g.flight.kind==="shot")')&&C.run('g.mustClear');}
  assert.equal(shot,false,'no shot before clearing');});

test('cutoff with 0.2 seconds remaining violates rather than releasing after zero',()=>{
  const r=lateCut(.2);assert.equal(r.end,'Shot-clock violation');assert.equal(r.passes,0);
});

test('Red reads gathers require enough clock and cannot cross zero before release',()=>{
  const exact=court(LATE,3,{clock:.3});exact.run('startWindup(false,"test")');assert.equal(exact.run('g.windup'),null,'equal to gather is too late');
  const corner=court(LATE,3,{clock:.6});corner.run('startWindup(true,"test")');assert.equal(corner.run('g.windup'),null,'corner gather uses its own duration');
  const frame=court(LATE,3,{clock:1/60});frame.run('g.windup={t:CFG.shotWindup-1/60,need:CFG.shotWindup,corner:false};update(1/60)');assert.equal(frame.run('g.msg'),frame.run('TEXT.msg.shotClock'));assert.equal(frame.run('g.flight'),null);
  const safe=lateCut(.7);assert.equal(safe.end,'shot');assert.ok(safe.G.run('g.clock')>0,'ball released with clock remaining');
});

test('Red reads allow an already released shot to resolve after zero',()=>{
  const G=court(LATE,3,{clock:.01});G.run('g.flight={kind:"shot",x:205,y:250,ox:205,oy:250,elapsed:0,duration:.45,make:true,points:1,tag:""};update(1/60)');
  assert.equal(G.run('g.wait'),0);assert.equal(G.run('g.flight.kind'),'shot');assert.ok(G.run('g.flight.elapsed')>0);
});
