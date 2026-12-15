const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {defaults,pose}=require('../src/render/camera-pose.js');
const players=[{x:61,z:170},{x:350,z:170},{x:205,z:310}];
test('wide play moves camera back rather than changing the lens',()=>{
 const center=pose(defaults,{x:61,z:170},players,205,512,10,1);
 const tight=pose(defaults,{x:61,z:170},[{x:61,z:170},{x:100,z:175}],205,512,10,1);
 assert.ok(center.z>tight.z+50);
 assert.ok(center.y>=defaults.height&&center.y<=defaults.height+40);
 assert.equal(center.pitch,defaults.tilt);
 assert.equal(center.yaw,0);
});
test('player handoff moves the camera sideways and forward',()=>{
 const a=pose(defaults,{x:61,z:270},[{x:61,z:270}],205,512,10,1);
 const b=pose(defaults,{x:350,z:120},[{x:350,z:120}],205,512,10,1);
 assert.ok(b.x-a.x>250&&a.z-b.z>100);
});
test('normal perspective does not edit the lens matrix or adjust the lens when following',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/render/gl3d.js'),'utf8');
 const rig=source.split('function updateStudio(dt)')[1].split('let groundScale')[0];
 assert.doesNotMatch(rig,/projectionMatrix\.elements|setViewOffset|fitWidth/);
 assert.match(rig,/floorCam\.fov=s\.fov/);
});
test('all venues use the approved rounded follow-camera preset',()=>{
 assert.deepEqual(defaults,{tilt:-20,height:130,fov:45,follow:true,distance:260});
});
test('all courts inherit the same follow view, even when we add a new venue',()=>{
 const {gameplayView}=require('../src/render/camera-pose.js');
 for(const venue of [undefined,'park','rec','future-venue']){
   assert.equal(gameplayView('',venue),'follow');
   assert.equal(gameplayView('?cam=overhead',venue),'overhead');
   assert.equal(gameplayView('?cam=follow',venue),'follow');
   assert.equal(gameplayView('?cam=typo',venue),'follow');
 }
 assert.equal(gameplayView('?recCam=low','rec'),'low');
 assert.equal(gameplayView('?recCam=normal','rec'),'overhead');
 assert.equal(gameplayView('?recCam=low','park'),'follow');
 assert.equal(gameplayView('?cam=follow&recCam=low','rec'),'follow');
});

test('the follow camera only sees Rec-specific meshes inside The Rec',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/render/gl3d.js'),'utf8');
 const view=source.split('function setView(rec)')[1].split('// One small two-lobe')[0];
 assert.match(view,/if\(rec\)\{cam\.layers\.enable\(2\);floorCam\.layers\.enable\(1\);floorCam\.layers\.enable\(2\);\}/);
 assert.match(view,/else\{cam\.layers\.disable\(2\);floorCam\.layers\.disable\(1\);floorCam\.layers\.disable\(2\);\}/);
});
