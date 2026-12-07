const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
test('neutral keeps positional leader without consuming random numbers',()=>{
 const g=load(DIST);assert.equal(g.run('rebRandom=()=>{throw Error("unexpected random roll")};rebPick([{i:0,c:10},{i:3,c:10}])'),0);
});
test('same rating rule applies to both sides and never beats a box-out or strong position',()=>{
 for(const [lead,challenger] of [[3,0],[0,3]]){
  const g=load(DIST,{overrides:{roster:{[lead]:{ratings:{rebounding:60}},[challenger]:{ratings:{rebounding:80}}}}});
  g.run('rebRandom=()=>0');
  assert.equal(g.run(`rebPick([{i:${lead},c:10},{i:${challenger},c:11}])`),challenger);
  assert.equal(g.run(`rebPick([{i:${lead},c:10},{i:${challenger},c:11,blocked:true}])`),lead);
  assert.equal(g.run(`rebPick([{i:${lead},c:10},{i:${challenger},c:23}])`),lead);
  assert.equal(g.run(`rebPick([{i:${challenger},c:10},{i:${lead},c:10}])`),challenger);
 }
});
