const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
test('instructions match selected rule set',()=>{
 for(const [preset,newRules] of [['possession-rules',true],['v0.17',false],['tight-deep',false],['high-contrast-meter',false]]){
  const g=load(DIST,{preset}),text=g.run('TEXT.howTo().map(x=>x.join(" ")).join(" ")');
  if(newRules){assert.match(text,/After a check, pass/);assert.match(text,/rim-hit defensive rebound inside the arc/);assert.match(text,/No clear is needed after a steal or airball/);}
  else {assert.doesNotMatch(text,/After a check, pass/);assert.match(text,/defensive rebound or steal, clear the arc/);}
 }
});
test('drill keeps old shot classification and interception clear',()=>{
 for(const preset of ['possession-rules','v0.17']){
  const g=load(DIST,{preset});g.run("reset('drill');update(.5);update(.6);g.possession=1;g.carry=3;g.p[3].x=205;g.p[3].y=375;g.windup={corner:false};aiRelease()");
  assert.equal(g.run('g.flight.miss'),undefined);assert.equal(g.run('g.flight.why'),'Too far');
  g.run("reset('drill');update(.5);update(.6);g.possession=0;g.carry=0;g.p[0].x=205;g.p[0].y=285;g.p[1].x=80;g.p[1].y=170;g.p[3].x=150;g.p[3].y=230;g.p[4].off=true;g.p[5].off=true;g.p[2].off=true;pass(1)");
  for(let i=0;i<180&&g.run('g.possession===0');i++)g.run('update(1/60)');
  assert.equal(g.run('g.possession'),1);assert.equal(g.run('g.mustClear'),true);
 }
});
