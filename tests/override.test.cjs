// One knob, only its intended effect. Override shooting.shotWinDeep (0.075 -> 0.06 half-width = 138 -> 110 ms total)
// through the same override mechanism the game uses, and check what changes and what does not.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load,play}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),KNOB={shooting:{shotWinDeep:.06}};
test('shotWinDeep override: only windows between the arc and the first heave point change',()=>{
  const A=load(DIST),B=load(DIST,{overrides:KNOB});for(const G of [A,B])G.run('reset();update(.5);update(.6);for(let i=1;i<6;i++){g.p[i].x=395;g.p[i].y=385;}');
  const arc=A.run('arc'),max=A.run('CFG.shotMaxRange'),firstHeave=A.run('CFG.heaveBand[0][0]');assert.equal(B.run('CFG.shotWinDeep'),.06);
  let changed=0;
  for(let y=66;y<=385;y++){const js=`{g.p[0].x=205;g.p[0].y=${y};const q=windowFor(g.p[0],'planted');[q.range,q.width,q.label]}`;const [r,wa,la]=A.run(js),[,wb,lb]=B.run(js);
    assert.equal(lb,la,'labels never change');
    if(r<=arc||r>=firstHeave)assert.equal(wb,wa,`range ${r.toFixed(1)}: unchanged`);else{assert.ok(wb<wa,`range ${r.toFixed(1)}: narrower`);changed++;}}
  assert.ok(changed>50);
  const ms=w=>2*w*A.run('CFG.meterTime')*1000;const js=`g.p[0].y=65+${max};windowFor(g.p[0],'planted').width`;
  assert.equal(Math.round(ms(A.run(js))),138);assert.equal(Math.round(ms(B.run(js))),110);});
test('shotWinDeep override: Red AI, movement, passing and rebounds are untouched (no Blue shots taken)',()=>{
  const A=load(DIST),B=load(DIST,{overrides:KNOB});
  const snaps=play([A,B],500,9,G=>G.run('JSON.stringify({p:g.p,carry:g.carry,poss:g.possession,score:g.score,msg:g.msg})').replace(/"tier":"\w+",/g,''));
  // play() also presses Shoot; skip it by comparing only until the first Blue shot is released
  const first=snaps.findIndex(([a])=>/Shot up/.test(a));const upto=first<0?snaps.length:first;
  for(let i=0;i<upto;i++)assert.equal(snaps[i][1],snaps[i][0],'step '+i);assert.ok(upto>20,'compared '+upto+' steps');});
test('every other tuning value is identical under the override',()=>{
  const A=load(DIST),B=load(DIST,{overrides:KNOB});const a=JSON.parse(A.run('JSON.stringify(CFG)')),b=JSON.parse(B.run('JSON.stringify(CFG)'));
  const diff=Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));assert.deepEqual(diff,['shotWinDeep']);});
