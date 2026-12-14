// Shared body v2 (opt-in ?body=v2): data integrity, palette slots, default-off wiring, render-only.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const ctx=vm.createContext({});vm.runInContext(read('src/config/namespace.js')+read('src/config/body-v2.js')+read('src/render/body-v2-data.js'),ctx);
const B=vm.runInContext('WGN.bodyV2',ctx),D=vm.runInContext('WGN.bodyV2Data',ctx),hex=/^#[0-9a-f]{6}$/i;
const dec=(b64,C)=>{const b=Buffer.from(b64,'base64');return new C(b.buffer,b.byteOffset,b.byteLength/C.BYTES_PER_ELEMENT);};
test('mesh data: valid rig groups and slots, in-range indices, no baked colors',()=>{
  const groups=new Set(['hips','spine','hip','knee','ankle','shoulder','elbow']),slots=new Set(['primary','secondary','skin','sock','sole']);
  let tris=0;for(const [k,p] of Object.entries(D.parts)){assert.ok(groups.has(p.group),k);assert.equal(p.mirror,!['hips','spine'].includes(p.group),k+' mirror only on side groups');
    for(const [sl,[v,i]] of Object.entries(p.slots)){assert.ok(slots.has(sl),k+'.'+sl);const V=dec(v,Int16Array),I=dec(i,Uint16Array);assert.equal(V.length%3,0);
      for(const n of I)assert.ok(n<V.length/3,k+' index');for(const c of V)assert.ok(Math.abs(c)<3000,k+' coord');tris+=I.length/3*(p.mirror?2:1);}}
  assert.ok(tris>1000&&tris<4000,'body triangle budget '+tris);
  for(const [k,h] of Object.entries(D.heads)){assert.deepEqual(Object.keys(h).filter(s=>!['skin','skin_shade','eye','sclera','brow','mouth','hair'].includes(s)),[],k);}
  assert.deepEqual(Object.keys(D.heads).sort(),['bald','crop','curls']);assert.ok(!('hair' in D.heads.bald));
  assert.ok(!/#[0-9a-f]{6}/i.test(read('src/render/body-v2-data.js')),'no color in the mesh data');});
test('two data-driven palettes, one per team, visibly different',()=>{
  assert.equal(B.teams.length,2);const [a,b]=B.teams.map(t=>B.palettes[t]);
  for(const p of [a,b]){assert.match(p.primary,hex);assert.match(p.secondary,hex);assert.notEqual(p.primary,p.secondary);}
  assert.notEqual(a.primary,b.primary);assert.notEqual(a.secondary,b.secondary);
  const s=read('src/render/body-v2.js');assert.ok(!/#[0-9a-f]{6}/i.test(s),'no hard-coded colors in the runtime');});
test('default on: v2 dresses the existing rig unless ?body=legacy; sim/input never read it',()=>{
  const r=read('src/render/body-v2.js'),gl=read('src/render/gl3d.js');
  assert.match(r,/get\('body'\)!=='legacy'/);assert.match(gl,/if\(BODY_V2\)dressBodyV2\(T,P,\{M,team,skin,ro,look:hairOption\}\);/);
  assert.equal((gl.match(/dressBodyV2/g)||[]).length,1);
  for(const d of ['src/game','src/input','src/core'])for(const f of fs.readdirSync(path.join(ROOT,d)).filter(f=>f.endsWith('.js')))assert.ok(!/bodyV2|BODY_V2/.test(read(path.join(d,f))),f);
  assert.match(r,/x\.isMesh\)x\.visible=false/,'legacy meshes are hidden, groups and anchors kept');});
