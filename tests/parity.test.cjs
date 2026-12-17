// v0.17 parity: the repo build with preset "v0.17" must behave EXACTLY like the original single-file v0.17
// (tests/fixtures/who-got-next-v0.17.html): full game state, messages, HUD text, shot windows and canvas draw calls except the removed idle shot-quality cue.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load,play}=require('./harness.cjs');
const REF=path.join(__dirname,'fixtures/who-got-next-v0.17.html'),DIST=path.join(__dirname,'../dist/who-got-next.html');
const state=G=>G.run('JSON.stringify(g,(k,v)=>k==="tier"?undefined:v)');   // tier: new label key added in v0.18 (label text unchanged)
test('v0.17 parity: seeded game state, HUD and unchanged canvas presentation',()=>{
  for(const seed of [1,2,3]){const A=load(REF),B=load(DIST,{preset:'v0.17'});
    const quiet=new Set(JSON.parse(B.run('JSON.stringify([...quietNotes])')));
    const snaps=play([A,B],700,seed,G=>[state(G),G.hud().join('|'),JSON.stringify(G.drawLog())]);
    snaps.forEach(([a,b],i)=>{assert.equal(b[0],a[0],`seed ${seed} step ${i}: game state`);const ah=a[1].split('|');if(quiet.has(ah[1]))ah[1]='';assert.equal(b[1],ah.join('|'),`seed ${seed} step ${i}: HUD (routine play-by-play is quiet now)`);const g=JSON.parse(a[0]);const removedIdleCue=g.active&&!g.win&&!g.wait&&!g.ready&&g.possession===0&&!g.flight&&!g.mustClear&&!g.shot;if(!removedIdleCue)assert.equal(b[2],a[2],`seed ${seed} step ${i}: canvas`);});
    const flips=snaps.filter((x,i)=>i&&JSON.parse(x[0][0]).possession!==JSON.parse(snaps[i-1][0][0]).possession).length,shots=snaps.filter(x=>/scores|misses/.test(JSON.parse(x[0][0]).msg)).length;
    assert.ok(flips>=5&&shots>=3,`seed ${seed}: session really played (possession changes ${flips}, shot results ${shots})`);}});
test('v0.17 parity: shot window at every spot on the court (all classes, with and without a defender)',()=>{
  const A=load(REF),B=load(DIST);let n=0;
  for(const G of [A,B])G.run('reset();update(.5);update(.6)');
  for(let x=19;x<=391;x+=31)for(let y=53;y<=376;y+=23)for(const d of [null,25,45,65])for(const cls of ['planted','pull','fade','layup']){
    const js=`{for(let i=1;i<6;i++){g.p[i].x=395;g.p[i].y=380;}g.p[0].x=${x};g.p[0].y=${y};${d==null?'':`{const p=g.p[0],L=dist(p,h)||1;g.p[3].x=p.x+(h.x-p.x)*${d}/L;g.p[3].y=p.y+(h.y-p.y)*${d}/L;}`}const q=windowFor(g.p[0],'${cls}');JSON.stringify([q.width,q.center,q.label,q.band,q.pressure])}`;
    assert.equal(B.run(js),A.run(js),`(${x},${y}) d=${d} ${cls}`);n++;}
  assert.ok(n>500);});
