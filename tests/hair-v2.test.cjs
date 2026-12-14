'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {load}=require('./harness.cjs');
const file=path.join(__dirname,'../dist/who-got-next.html');
const game=(search,overrides,storage)=>load(file,{preset:'player-roles',search,overrides,storage});
const read=(g,expr)=>JSON.parse(g.run('JSON.stringify('+expr+')'));
const styles=['crop','curls','cornrows','flatTop','locs','fauxHawk','sideSweep','bun'];

test('hair IDs append to crop and curls. Defaults, recruits and progression are stable',()=>{
  const g=game('?body=v2');
  const fields='ROSTER.map(p=>[p.skin,p.hair,p.look])';
  const original=[[1,6,'brown'],[0,2,'brown'],[1,7,'blond'],[0,4,'brown'],[1,3,'brown'],[0,5,'blond']];   // the Quick Game mix
  assert.deepEqual(read(g,fields),original);
  assert.deepEqual(read(g,'WGN.hairStyles'),styles);
  assert.equal(g.run("WGN.hairStyle(undefined,'brown')"),'crop');
  assert.equal(g.run("WGN.hairStyle(1,'bald')"),'bald');
  for(const query of ['?looks=2','?body=v2&looks=-1','?body=v2&looks=1.2','?body=v2&looks=']){
    assert.deepEqual(read(game(query),fields),original);
  }
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'};
  const run=game('?body=v2&looks=2',undefined,storage), before=read(run,'ROSTER');
  run.run('CIRCUIT.start(); CIRCUIT.run.inGame=true; CIRCUIT.gameOver([7,0]); CIRCUIT.swap(0,1)');
  assert.equal(run.run("WGN.hairStyle(ROSTER[1].hair,ROSTER[1].look)"),'bald');
  run.run('CIRCUIT.quit()');
  assert.deepEqual(read(run,'ROSTER'),before);
  assert.equal(storage['wgn-progress'],'{"v":1,"unlocked":["rec"]}');
});

test('the built game generates each appearance on both teams with no duplicate bald colors',()=>{
  const g=game('?body=v2&looks=2'), seen=[new Set(),new Set()];
  const count=g.run('WGN.appearancePool().length');
  const enumerate='ROSTER.map(p=>[p.skin,WGN.hairStyle(p.hair,p.look),p.look])';
  for(let n=0;n<count;n++){
    const run=game('?body=v2&looks='+n);
    const roster=read(run,enumerate);
    assert.deepEqual(roster,read(g,'WGN.generateRoster('+n+').map(p=>[p.skin,WGN.hairStyle(p.hair,p.look),p.look])'));
    roster.forEach(([skin,style,look],i)=>seen[i<3?0:1].add([skin,style,style==='bald'?'':look].join('/')));
  }
  const expected=new Set();
  for(const skin of read(g,'Object.keys(COLORS.scene.skin)')){
    expected.add(skin+'/bald/');
    for(const color of read(g,'Object.keys(WGN.bodyV2.hairColors)')){
      for(const style of styles)expected.add([skin,style,color].join('/'));
    }
  }
  assert.equal(expected.size,34);
  assert.equal(count,expected.size);
  assert.deepEqual(seen,[expected,expected]);
  assert.deepEqual(read(g,enumerate),read(game('?body=v2&looks='+(count+2)),enumerate));
});

test('validated roster overrides select hair independently, including previously bald slots',()=>{
  const g=game('?body=v2',{roster:{0:{hair:3,look:'blond',skin:1},2:{hair:6},5:{hair:2,look:'bald'}}});
  assert.deepEqual(read(g,'[0,2,5].map(i=>[ROSTER[i].hair,ROSTER[i].look,ROSTER[i].skin])'),
    [[3,'blond',1],[6,'blond',1],[2,'bald',0]]);   // unset fields keep the slot's default
  for(const hair of [-1,.5,8,'cornrows'])assert.throws(()=>game('?body=v2',{roster:{1:{hair}}}),/roster.1.hair/);
  assert.throws(()=>game('?body=v2',{roster:{1:{look:'invalid'}}}),/roster.1.look/);
});

test('six distinct socket meshes decode with valid indices and no extra face or material data',()=>{
  const ctx={WGN:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/render/hair-v2-data.js'),'utf8'),ctx);
  const meshes=ctx.WGN.bodyV2Hair;
  assert.deepEqual(Object.keys(meshes),styles.slice(2));
  assert.equal(new Set(Object.values(meshes).map(m=>m[0])).size,6);
  for(const [vertices,indices] of Object.values(meshes)){
    const v=Buffer.from(vertices,'base64'), t=Buffer.from(indices,'base64');
    assert.equal(v.length%6,0);
    assert.equal(t.length%6,0);
    assert.ok(t.length>0&&t.length/6<1600);
    for(let i=0;i<v.length;i+=2)assert.ok(Math.abs(v.readInt16LE(i))<700);
    for(let i=0;i<t.length;i+=2)assert.ok(t.readUInt16LE(i)<v.length/6);
  }
});
