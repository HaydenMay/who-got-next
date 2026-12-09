// Cut to the Rim, second read (show). Real check, real two-tap passes (0.25 s apart), real update() frames; nothing teleported after setup.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load:loadAny}=require('./harness.cjs');
// Pinned: Red's hidden plan (redPlans, random No Threes / plan reads) is not under test here; Red keeps the baseline rules.
const load=(f,o={})=>loadAny(f,{...o,overrides:{...(o.overrides||{}),defense:{redPlans:false,...((o.overrides||{}).defense||{})}}});
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
// check -> real pass to the left wing (Blue 1), who then holds the ball
function possession(offense='cut',red='mixed'){const G=load(DIST,{preset:'player-roles'});G.run(`setGamePlan({offense:'${offense}'});applyLineups('${red}');reset('game');globalThis.NP=0;const _p=pass;pass=i=>{NP++;_p(i)};0`);
  for(let k=0;k<200&&!G.run('g.passFirst');k++)G.run('update(1/60)');G.run('pick(1)');for(let k=0;k<15;k++)G.run('update(1/60)');G.run('pick(1)');
  for(let k=0;k<60&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');assert.equal(G.run('g.carry'),1);G.run('NP=0');return G;}
function watch(G,frames,pf=''){const at=[];let prev=null,both=0,paint=0;for(let k=0;k<frames;k++){G.run(pf+'update(1/60)');const pc=J(G,'g.pc?{i:g.pc.i,kind:g.pc.kind}:null');
    if(pc&&(!prev||prev.i!==pc.i||prev.kind!==pc.kind))at.push({f:k,...pc});if(!pc&&prev&&at.length)at[at.length-1].end=k;prev=pc;
    if(pc&&pc.kind==='show'&&G.run(`dist(g.p[${pc.i}],h)`)<G.run('arc'))paint++;}if(prev&&at.length&&at[at.length-1].end===undefined)at[at.length-1].end=frames;return {at,paint};}
const two=(G,to)=>{G.run(`pick(${to})`);for(let k=0;k<15;k++)G.run('update(1/60)');G.run(`pick(${to})`);for(let k=0;k<90&&G.run('!!(g.flight&&g.flight.kind==="pass")');k++)G.run('update(1/60)');return G.run(`g.possession===0&&g.carry===${to}`)?'caught':'stolen';};

test('a held possession gets two separated attempts, one mover at a time, shows stay outside the arc, nothing automated for the human',()=>{
  for(const red of ['mixed','shooters','average']){const G=possession('cut',red);const p=J(G,'[g.p[1].x,g.p[1].y]');const {at,paint}=watch(G,60*6);
    assert.equal(at.length,2,red+' '+JSON.stringify(at));assert.ok((at[1].f-at[0].end)/60>=G.run('CFG.planAttemptGap')-1e-9,'separated');assert.equal(paint,0);
    assert.notEqual(at[0].i,at[1].i,'either teammate can take the next read');assert.equal(G.run('NP'),0,'no pass made for the human');assert.deepEqual(J(G,'[g.p[1].x,g.p[1].y]'),p,'handler not moved');}});

test('each attempt is passable with real two-tap timing: lane clear at the release and the pass is caught',()=>{
  for(const red of ['mixed','average']){const {at}=watch(possession('cut',red),60*5);
    for(const a of at){const lane=off=>{const G=possession(off,red);for(let k=0;k<a.f+9;k++)G.run('update(1/60)');G.run(`pick(${a.i})`);for(let k=0;k<15;k++)G.run('update(1/60)');
        return {G,l:G.run(`Math.min(...g.p.slice(3).map(o=>segDist(o,g.p[g.carry],g.p[${a.i}],CFG.laneSkip)))`)};};
      const c=lane('cut');assert.ok(c.l>=c.G.run('CFG.planShowLane'),`lane ${c.l.toFixed(1)}`);c.G.run(`pick(${a.i})`);for(let k=0;k<90&&c.G.run('!!(g.flight&&g.flight.kind==="pass")');k++)c.G.run('update(1/60)');
      assert.equal(c.G.run(`g.carry`),a.i,'caught');}}});

test('attempts per catch are capped; a new catch starts fresh',()=>{const G=possession();const first=watch(G,60*8).at.length;assert.equal(first,2,'no endless loop');
  const t=two(G,0);assert.equal(t,'caught');const second=watch(G,60*5).at.length;assert.ok(second>=1&&second<=2,'fresh reads after the catch: '+second);});

test('no show on a short clock, with the handler in the paint, or while he drives',()=>{
  const S=possession();S.run('g.clock=3.5');assert.equal(watch(S,90).at.length,0,'short clock');
  const P=possession();P.run('g.p[1].x=170;g.p[1].y=140');assert.equal(watch(P,90,'g.p[1].x=170;g.p[1].y=140;').at.length,0,'handler in the paint');
  const D=possession();D.run('ptr={id:1,dead:false,dt:g.deadTurn,ctrl:g.control}');assert.equal(watch(D,40,'{const a=g.p[1],d=dist(a,h);if(d>60){g.stick={dx:(h.x-a.x)/d*60,dy:(h.y-a.y)/d*60};}else g.stick=null;}').at.filter(a=>a.kind==='show').length,0,'driving (into the paint)');});

test('a show that gets covered clears back to spacing, with a cool-down and a gap before the next read',()=>{const G=possession();const {at}=watch(G,60*1.2);assert.ok(at.length>=1);const i=at[0].i;
  const H=possession();let k=0;for(;k<200&&!H.run("!!g.pc&&g.pc.kind==='show'");k++)H.run('update(1/60)');for(let n=0;n<12;n++)H.run('update(1/60)');
  H.run(`{const a=g.p[g.carry],c=g.p[g.pc.i],o=[3,4,5].find(j=>j!==g.carry+3&&j!==g.pc.i+3);globalThis.BLK=o;globalThis.BX=(a.x+c.x)/2;globalThis.BY=(a.y+c.y)/2;}`);for(let n=0;n<20&&H.run('!!g.pc');n++)H.run('g.p[BLK].x=BX;g.p[BLK].y=BY;update(1/60)');
  assert.equal(H.run('g.pc||null'),null,'cleared');assert.ok(H.run('g.pcGap')>0&&H.run(`g.pcCool[${i}]`)>0);});

// ---- shared allowance (release review): direct cuts and shows draw on the same planTriesPerCatch.
const TRAIL='{const p=g.p[0],d=dist(p,h)||1;g.p[3].x=p.x-(h.x-p.x)*25/d;g.p[3].y=p.y-(h.y-p.y)*25/d;}';   // Blue 0's man kept trailing him: the direct-cut read stays open
test('a defender who keeps trailing cannot buy more than the allowance: cuts and shows together, per catch',()=>{
  const G=possession();const {at}=watch(G,60*8,TRAIL);assert.ok(at.length===G.run('CFG.planTriesPerCatch'),JSON.stringify(at));
  assert.ok(at.some(a=>a.kind==='cut'),'direct cuts count');for(let k=1;k<at.length;k++)assert.ok((at[k].f-at[k-1].end)/60>=G.run('CFG.planAttemptGap')-1e-9,'separated');
  const M=possession();const mixed=watch(M,60*8,'if(globalThis.T===undefined)globalThis.T=0;T++;if(T<40)'+TRAIL).at;assert.equal(mixed.length,2,JSON.stringify(mixed));
  assert.deepEqual(mixed.map(a=>a.kind),['cut','show'],'mixed cut then show, still two');});
test('moves before the catch (check-ball cut) do not use up the new handler\'s two live reads; a running move is not cut short; a new catch starts fresh',()=>{
  const G=possession();assert.equal(G.run('g.pcTries'),1,'the check-ball cut was the previous handler\'s try');const {at}=watch(G,60*6,TRAIL);assert.equal(at.length,2,'still two live reads for the new handler');assert.equal(G.run('g.pcTries'),2);
  const last=at[at.length-1];assert.ok((last.end-last.f)/60>=0.3,'the second attempt ran its course ('+((last.end-last.f)/60).toFixed(2)+' s)');
  const G2=possession();watch(G2,84);assert.equal(two(G2,0),'caught','swing to the top (as in the traces)');assert.ok(G2.run('g.pcTries||0')<=1,'a new catch starts fresh (a give-and-go read may start at once)');
  watch(G2,60*5);const n=G2.run('g.pcTries');assert.ok(n>=1&&n<=2,'tries after the new catch: '+n);});
