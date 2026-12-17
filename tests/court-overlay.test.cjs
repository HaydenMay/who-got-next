// Prototype 6: full-height court (?overlay=1). The harness has no layout engine, so this checks the opt-in switch, the band math
// that keeps the shipped court box and camera, and the render path; the real layout, touch and no-scroll checks run in Chrome.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('off by default: no overlay class, no layout object, both prototypes off; each flag turns on only its own prototype',()=>{
  const G=load(DIST,{preset:'player-roles',search:''});assert.equal(G.run('OVERLAY'),null);assert.equal(G.run('app.classList.contains("proto-overlay")'),false);
  assert.equal(G.run('PROTO.pumpFake||PROTO.overlay'),false);
  const O=load(DIST,{preset:'player-roles',search:'?overlay=1'});assert.equal(O.run('app.classList.contains("proto-overlay")'),true);assert.equal(O.run('PROTO.pumpFake'),false);
  const P=load(DIST,{preset:'player-roles',search:'?pumpfake=1'});assert.equal(P.run('OVERLAY'),null);assert.equal(P.run('PROTO.pumpFake'),true);
  const B=load(DIST,{preset:'player-roles',search:'?pumpfake=1&overlay=1'});assert.equal(B.run('PROTO.pumpFake&&PROTO.overlay'),true);});

test('band math: full width at the game aspect in portrait, full height in landscape, a little above centre',()=>{
  const O=load(DIST,{preset:'player-roles',search:'?overlay=1'});const box=(w,h)=>JSON.parse(O.run(`(()=>{const s=document.getElementById('stage');s.clientWidth=${w};s.clientHeight=${h};OVERLAY.layout();return JSON.stringify(OVERLAY.box)})()`));
  const p=box(390,844),ar=O.run('W/H');assert.equal(p.w,390);assert.ok(Math.abs(p.w/p.h-ar)<1e-9);assert.ok(Math.abs(p.y-(844-p.h)*.42)<1e-9);assert.equal(p.x,0);
  const l=box(844,390);assert.equal(l.h,390);assert.ok(Math.abs(l.w/l.h-ar)<1e-9);assert.equal(l.y,0);assert.ok(Math.abs(l.x-(844-l.w)/2)<1e-9);
  assert.equal(O.run("canvas.style.top"),l.y+'px');});

test('render path: same camera, a view offset only around the draw; projections stay in band coordinates; no-scroll CSS',()=>{
  const gl=src('src/render/gl3d.js'),css=src('src/styles.css');
  assert.match(gl,/playCam\.setViewOffset\(O\.w,O\.h,-O\.x,-O\.y,O\.W,O\.H\);renderer\.render\(scene,playCam\);playCam\.clearViewOffset\(\)/);
  assert.ok(!/renderer\.render\(scene,playCam\);\n/.test(gl.replace(/function renderPlay[\s\S]*?clearViewOffset\(\);\}/,'')),'every play draw goes through renderPlay');
  assert.match(gl,/floorCam\.aspect=r\.width\/r\.height/,'the camera keeps the court band aspect');
  for(const rule of ['main.proto-overlay{position:fixed;inset:0;height:var(--vvh,100dvh);min-height:0;padding:0;display:block;overflow:hidden}',
    'max(14px,env(safe-area-inset-bottom))','max(6px,env(safe-area-inset-top))','main.proto-overlay>footer>*{pointer-events:auto}'])assert.ok(css.includes(rule),rule);});
