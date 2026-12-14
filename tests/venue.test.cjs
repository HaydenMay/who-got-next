// The Rec gym look is render-only: the sim, input and core never read venue data, and the venue config stays well-formed.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const srcOf=dir=>fs.readdirSync(path.join(ROOT,dir)).filter(f=>f.endsWith('.js')).map(f=>read(path.join(dir,f))).join('\n');
test('sim, input and core never read venue data',()=>{for(const d of ['src/game','src/input','src/core'])assert.ok(!/venue|buildGymSet/i.test(srcOf(d)),d+' mentions venue');});
test('venue config is well formed and keeps the court',()=>{const ctx=vm.createContext({});vm.runInContext(read('src/config/namespace.js')+read('src/config/venues.js'),ctx);
  const R=vm.runInContext('WGN.venues.rec',ctx),hex=/^#[0-9a-f]{6}$/i,walk=(o,k)=>{for(const [n,v] of Object.entries(o)){if(v&&typeof v==='object'&&!Array.isArray(v))walk(v,k+'.'+n);else if(typeof v==='string'&&v.startsWith('#'))assert.match(v,hex,k+'.'+n);}};
  walk(R,'rec');assert.ok(R.wall.y>0&&R.wall.y<33,'wall stays behind the baseline (y 33)');
  assert.ok(!('court' in R)&&!('hoop' in R&&'x' in R.hoop),'no court geometry in venue data');});
test('compact only: original camera and stage geometry, no lettering',()=>{const s=read('src/render/gl3d.js'),g=read('src/render/gym3d.js'),v=read('src/config/venues.js');
  for(const k of ["get('frame')",'paddingTop','cam.top=','frameTall'])assert.ok(!s.includes(k),'gl3d: '+k);
  assert.ok(!/fillText|word|tall/i.test(g+v),'no lettering or tall settings');});
// Test actual exported triangles rather than looking for canvas stroke calls.
function room(){
  const ctx=vm.createContext({});
  for(const f of ['config/namespace','config/court','config/visuals','config/venues','render/rec-room-data'])
    vm.runInContext(read('src/'+f+'.js'),ctx);
  const {recRoom,court:C,visuals:V,venues:{rec:R}}=JSON.parse(vm.runInContext('JSON.stringify(WGN)',ctx));
  const rows=Object.fromEntries(recRoom.map(([name,...data])=>[name,data]));
  const s=Math.sin(V.pitchDeg*Math.PI/180);
  const floor=name=>{
    const p=rows[name][3],out=[];
    for(let i=0;i<p.length;i+=3)out.push([p[i]/100+C.W/2,p[i+2]*s/100+R.wall.y]);
    return out;
  };
  return {C,V,R,rows,s,floor};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.01,a+' != '+b);
test('one arena is used by both gameplay angles and the warm-up with the original rim and glass transforms',()=>{
  const {C,V,R,rows,s}=room(),gl=read('src/render/gl3d.js');
  assert.equal(gl.match(/buildGymSet\(/g).length,1);
  assert.match(gl,/r2\.render\(scene,cam2\)/);
  assert.doesNotMatch(read('src/render/gym3d.js'),/BoxGeometry|PlaneGeometry|TorusGeometry/);
  assert.equal(V.pitchDeg,60);assert.ok(R.lowPitch>=42&&R.lowPitch<=48);
  const z=(C.hoop.y+V.rimH*Math.cos(V.pitchDeg*Math.PI/180)-R.wall.y)/s;
  for(const [key,y,d] of [['Rim',66,z],['Glass',75,z-11],['Net',65.5,z]]){
    const origins=rows[key][1];assert.equal(origins.length,1);assert.deepEqual(origins[0],[0,y,d]);
  }
  const p=rows.Rim[3];assert.equal(p.length,18*6*3);
  for(let i=0;i<p.length;i+=3)near(Math.hypot(Math.hypot(p[i],p[i+2])/100-9,p[i+1]/100),1.2);
  for(const [name,[layer,,palette,coords,faces]] of Object.entries(rows)){
    assert.ok(layer===0||layer===1);assert.ok(coords.every(Number.isFinite));
    assert.ok(faces.length>0&&faces.length%4===0);
    assert.ok(faces.every((n,i)=>n>=0&&n<(i%4===3?palette.length:coords.length/3)),name);
  }
});
test('painted lines and rebound ticks align with the active court at the canonical pitch',()=>{
  const {C,R,floor}=room(),d=R.paint.lineW/2;
  for(const k of ['outer','lane']){
    const [x,y,w,h]=C.lines[k],pts=floor(k);
    for(const [axis,a,b] of [[0,x,x+w],[1,y,y+h]]){
      const coords=pts.map(p=>p[axis]);near(Math.min(...coords),a-d);near(Math.max(...coords),b+d);
    }
  }
  for(const [k,{x,y},r] of [['Free throw',C.lines.ft,C.lines.ft.r],['Arc',C.hoop,C.arc]])
    for(const [u,v] of floor(k)){near(Math.abs(Math.hypot(u-x,v-y)-r),d);assert.ok(v>=y-.01);}
  const [x,y,w,h]=C.lines.lane,ticks=floor('Lane ticks');
  assert.equal(ticks.length,R.laneHash.at.length*8);
  R.laneHash.at.forEach((t,i)=>{
    assert.ok(t>0&&t<h);
    for(const [j,left] of [[0,x-R.laneHash.len],[4,x+w]]){
      const a=ticks.slice(i*8+j,i*8+j+4);
      near(a[0][0],left);near(a[2][0],left+R.laneHash.len);
      near(a[0][1],y+t-d);near(a[2][1],y+t+d);
    }
  });
  assert.ok(!/recLaneHashes|laneHash/.test(read('src/render/gl3d.js')+read('src/render/draw2d.js')));
});
test('taps retain a circular screen radius including elevated torsos and exact default distances',()=>{
  const {C,R,s}=room(),code=read('src/input/input.js');
  const tap=code.slice(code.indexOf('function tapDistance'),code.indexOf('// Valid tap target'));
  const k=Math.sin(R.lowPitch*Math.PI/180)/s;
  for(const GL of [null,{groundScale:1},{groundScale:k}]){
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const ctx=vm.createContext({GL,dist,H:C.H});vm.runInContext(tap,ctx);
    for(const y of [53,116,175,262,376]){
      const p={x:205,y},cy=200+(y-200)*(GL?.groundScale||1);
      for(const [dx,dy] of [[0,-30+6],[0,0],[0,27],[27,0],[20,15]]){
        const pt={x:p.x+dx,y:cy+dy};
        near(ctx.tapDistance(pt,p),Math.hypot(dx,dy));
        if(GL?.groundScale!==k)assert.equal(ctx.tapDistance(pt,p),dist(pt,p));
      }
    }
  }
});
