// Red reaction beat (defense.redReactTime, .25 s in player-roles; 0 = instant baseline). Real check, real two-tap passes, real frames.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load:loadAny}=require('./harness.cjs');
// Pinned: Red's hidden plan (redPlans, random No Threes / plan reads) is not under test here; Red keeps the baseline rules.
const load=(f,o={})=>loadAny(f,{...o,overrides:{...(o.overrides||{}),defense:{redPlans:false,...((o.overrides||{}).defense||{})}}});
const DIST=path.join(__dirname,'../dist/who-got-next.html');
function possession(react){const G=load(DIST,{preset:'player-roles',overrides:react===undefined?undefined:{defense:{redReactTime:react}}});G.run("setGamePlan({offense:'cut'});applyLineups('mixed');reset('game');globalThis.BEATS=0;const _s=redReactStart;redReactStart=i=>{if(CFG.redReactTime>0)BEATS++;_s(i)};0");
  for(let k=0;k<200&&!G.run('g.passFirst');k++)G.run('update(1/60)');G.run('pick(1)');for(let k=0;k<15;k++)G.run('update(1/60)');G.run('pick(1)');for(let k=0;k<60&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');return G;}
const untilShow=G=>{let k=0;for(;k<400&&!G.run("!!g.pc&&g.pc.kind==='show'");k++)G.run('update(1/60)');return k;};
const throwTo=(G,i,pf='')=>{G.run(`pick(${i})`);for(let k=0;k<15;k++)G.run(pf+'update(1/60)');G.run(`pick(${i})`);for(let k=0;k<90&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');return G.run(`g.possession===0&&g.carry===${i}`);};

test('off by default (baseline presets): no reaction beat',()=>{const G=load(DIST,{preset:'possession-rules'});assert.equal(G.run('CFG.redReactTime'),0);});

test('the mover\'s defender holds his old deny spot for the beat, then tracks again; the other defenders are unaffected',()=>{
  const A=possession(),B=possession(0);const ka=untilShow(A);untilShow(B);const i=A.run('g.pc.i'),j=i+3,o=[3,4,5].find(x=>x!==j&&x!==A.run('g.carry')+3);
  const r=JSON.parse(A.run(`JSON.stringify(g.rx[${j}])`));for(let k=0;k<12;k++){A.run('update(1/60)');B.run('update(1/60)');}
  assert.ok(A.run(`dist(g.p[${j}],{x:${r.x},y:${r.y}})`)<B.run(`dist(g.p[${j}],{x:${r.x},y:${r.y}})`),'held nearer his old spot');
  assert.ok(A.run(`contestOf(g.p[${i}])`)<B.run(`contestOf(g.p[${i}])`)-0.2,'a real opening (contest)');
  assert.equal(A.run(`Math.round(g.p[${o}].x*100)`),B.run(`Math.round(g.p[${o}].x*100)`),'other defender identical');
  for(let k=0;k<60;k++)A.run('update(1/60)');assert.ok(A.run(`g.rx[${j}].t`)<=0,'beat over');assert.ok(A.run(`contestOf(g.p[${i}])`)>0.6,'he has recovered a second later');});

test('the opening is real at a quick two-tap catch and gone at a late one; a Red in the lane still steals',()=>{
  const at=(d,block)=>{const G=possession();untilShow(G);const i=G.run('g.pc.i');for(let k=0;k<Math.round(d*60);k++)G.run('update(1/60)');
    const pin=block?`{const a=g.p[g.carry],c=g.p[${i}],o=[3,4,5].find(x=>x!==g.carry+3&&x!==${i}+3);g.p[o].x=(a.x+c.x)/2;g.p[o].y=(a.y+c.y)/2;}`:'';
    const ok=throwTo(G,i,pin);return {ok,c:ok?G.run(`contestOf(g.p[${i}])`):null};};
  const quick=at(.1),late=at(.6);assert.ok(quick.ok&&late.ok);assert.ok(quick.c<late.c-0.2,`quick ${quick.c.toFixed(2)} vs late ${late.c.toFixed(2)}`);
  assert.equal(at(.1,true).ok,false,'covered lane still stolen');});

test('bounded: one beat per plan move, never more than the per-catch allowance',()=>{const G=possession();G.run('BEATS=0');for(let k=0;k<60*8;k++)G.run('update(1/60)');assert.ok(G.run('BEATS')>=1&&G.run('BEATS')<=G.run('CFG.planTriesPerCatch'),'beats after the catch '+G.run('BEATS'));});

test('a real catch clears the receiver reaction so it cannot revive after a move and swing',()=>{
  const G=possession();for(let k=0;k<28;k++)G.run('update(1/60)');G.run('pick(0)');for(let k=0;k<15;k++)G.run('update(1/60)');
  assert.ok(G.run("g.pc&&g.pc.i===0&&g.rx[3]&&g.rx[3].t>0"),'show begins between the two taps');
  G.run('pick(0)');assert.ok(G.run('!!g.flight&&g.rx[3].t>0'),'reaction remains through pass release');
  for(let k=0;k<90&&G.run('!!g.flight');k++)G.run('update(1/60)');assert.equal(G.run('g.carry'),0,'#5 catches');
  assert.ok(G.run('!g.rx||!g.rx[3]||g.rx[3].t<=0'),'catch clears pending off-ball reaction');
  G.run('ptr={id:1,dead:false,dt:g.deadTurn,ctrl:g.control};g.stick={dx:60,dy:0}');for(let k=0;k<22;k++)G.run('update(1/60)');G.run('g.stick=null');
  assert.ok(throwTo(G,2),'swing is caught');G.run('update(1/60)');assert.ok(G.run('!g.rx||!g.rx[3]||g.rx[3].t<=0'),'no old target returns after the swing');
});

test('a help assignment or possession reset discards the old off-ball reaction target',()=>{
  const G=possession();untilShow(G);const i=G.run('g.pc.i'),j=i+3;
  assert.ok(G.run(`g.rx[${j}].t>0`));G.run(`redHelpTick=()=>{};g.rh={helper:${j},tx:205,ty:120,threat:true};update(1/60)`);
  assert.ok(G.run(`!g.rx[${j}]`),'help takes over the assignment');
  G.run(`redReactStart(${i});liveFlip(1,${j},'steal')`);assert.equal(G.run('g.rx||null'),null,'steal clears reactions');
  G.run(`lineup(0);redReactStart(${i});lineup(1)`);assert.equal(G.run('g.rx||null'),null,'new check clears reactions');
});
