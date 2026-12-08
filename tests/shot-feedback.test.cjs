const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const file=path.join(__dirname,'../dist/who-got-next.html');
test('shot quality is absent while idle or aiming, present while charging, and shot result remains',()=>{const G=load(file,{preset:'possession-rules'});G.run("reset('game');update(.5);update(.6);g.passFirst=false");
 const hasQuality=()=>G.drawLog().some(o=>(o[0]==='fillText'||o[0]==='strokeText')&&/CONTESTED|OPEN|DEEP|CLOSE|HEAVE/.test(o[1]));
 G.run('draw()');assert.equal(hasQuality(),false,'idle');G.run('pick(1);draw()');assert.equal(hasQuality(),false,'aiming a pass');
 G.run('g.target=null;sb.onpointerdown({pointerId:7,timeStamp:1});draw()');assert.equal(G.run('!!g.shot'),true);assert.equal(hasQuality(),true,'charging meter');
 G.run('simTS={t:null,scale:1};fire(200);draw()');assert.equal(G.run('g.flight.kind'),'shot');assert.equal(G.run('g.msg'),'Shot up');G.run('g.flight.make=false;g.flight.miss="rim";g.flight.elapsed=g.flight.duration;update(.01)');assert.match(G.run('g.msg'),/miss|early|late|Airball/i,'actual miss result remains');
});
