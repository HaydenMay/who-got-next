// The Rec gym look is render-only: the sim, input and core never read venue data, and the venue config stays well-formed.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const srcOf=dir=>fs.readdirSync(path.join(ROOT,dir)).filter(f=>f.endsWith('.js')).map(f=>read(path.join(dir,f))).join('\n');
test('sim, input and core never read venue data',()=>{for(const d of ['src/game','src/input','src/core'])assert.ok(!/venue|buildGymSet/i.test(srcOf(d)),d+' mentions venue');});
test('venue config is well formed and keeps the court',()=>{const ctx=vm.createContext({});vm.runInContext(read('src/config/namespace.js')+read('src/config/venues.js'),ctx);
  const R=vm.runInContext('WGN.venues.rec',ctx),hex=/^#[0-9a-f]{6}$/i,walk=(o,k)=>{for(const [n,v] of Object.entries(o)){if(v&&typeof v==='object'&&!Array.isArray(v))walk(v,k+'.'+n);else if(typeof v==='string'&&v.startsWith('#'))assert.match(v,hex,k+'.'+n);}};
  walk(R,'rec');assert.ok(R.wall.y>0&&R.wall.y<33,'wall stays behind the baseline (y 33)');
  assert.ok(!('court' in R)&&!('hoop' in R&&'x' in R.hoop),'no court geometry in venue data');});
test('gym floor lines are drawn from COURT.lines and the rim is shared',()=>{const g=read('src/render/gym3d.js');
  for(const k of ['K.outer','K.lane','K.ft','o.h.x','o.arc'])assert.ok(g.includes(k),k);assert.ok(!/TorusGeometry/.test(g),'gym builds no rim of its own');});
test('compact only: original camera and stage geometry, no lettering',()=>{const s=read('src/render/gl3d.js'),g=read('src/render/gym3d.js'),v=read('src/config/venues.js');
  for(const k of ["get('frame')",'paddingTop','cam.top=','frameTall'])assert.ok(!s.includes(k),'gl3d: '+k);
  assert.ok(!/fillText|word|tall/i.test(g+v),'no lettering or tall settings');});
test('rebound-lane hashes: mirrored, outside the lane, inside the court, Rec-only',()=>{const ctx=vm.createContext({});
  vm.runInContext(read('src/config/namespace.js')+read('src/config/venues.js')+read('src/render/gym3d.js'),ctx);
  const R=vm.runInContext('WGN.venues.rec',ctx),lane=[151,33,108,132],outer=[10,33,390,355],seg=ctx.recLaneHashes(lane,R.laneHash);
  assert.equal(seg.length,R.laneHash.at.length*2);const cx=lane[0]+lane[2]/2;
  for(let i=0;i<seg.length;i+=2){const [l,r]=[seg[i],seg[i+1]];assert.equal(l[1],r[1]);assert.equal(l[3],r[3]);
    assert.equal(cx-l[0],r[2]-cx,'mirrored outer ends');assert.equal(cx-l[2],r[0]-cx,'mirrored inner ends');
    assert.equal(l[2],lane[0]);assert.equal(r[0],lane[0]+lane[2]);assert.ok(l[1]>lane[1]&&l[1]<lane[1]+lane[3],'along the lane side');
    assert.ok(l[0]>outer[0]&&r[2]<outer[0]+outer[2],'inside the court');}
  const gl=read('src/render/gl3d.js'),d2=read('src/render/draw2d.js'),g=read('src/render/gym3d.js');
  assert.ok(!/recLaneHashes|laneHash/.test(gl+d2),'Park 3D floor and 2D fallback draw no hashes');
  assert.match(g,/x\.strokeRect\(\.\.\.K\.lane\);x\.beginPath\(\);for\(const \[x0,y0,x1,y1\] of recLaneHashes\(K\.lane,V\.laneHash\)\)/,'drawn on the Rec floor with the line stroke');
  assert.equal(require('vm').runInContext('typeof WGN.venues.rec.paint.lineW',ctx),'number');});
