const test=require('node:test'),assert=require('node:assert/strict');
const {defaults,pose}=require('../src/render/camera-pose.js');
test('upward tilt keeps the previous camera height and fixed heading',()=>{
  const p=pose(defaults,{x:205,z:320},360,205,512,1);
  assert.equal(p.y,46);
  assert.equal(p.pitch,30);
  assert.equal(p.yaw,0);
});
test('follow slides toward the new player and leaves space behind the group',()=>{
  const p=pose(defaults,{x:75,z:135},325,205,510,.1);
  assert.ok(p.x<205&&p.x>75);
  assert.ok(p.z<510&&p.z>=425);
  assert.deepEqual(pose({...defaults,follow:false},{x:75,z:15},100,75,420,.1),
    {x:205,y:46,z:512,pitch:30,yaw:0});
});
test('the player is the settled camera pivot, even outside the old horizontal clamp',()=>{
 const p=pose(defaults,{x:47,z:220},280,205,512,10);
 assert.equal(p.pivotX,47);
 assert.equal(p.pivotZ,220);
 assert.equal(p.x,77); // small fixed shoulder offset from the player pivot.
 assert.equal(p.yaw,0);
});
test('follow tracks court depth even if another player is nearer the entry',()=>{
 const a=pose(defaults,{x:205,z:343},425,205,512,10);
 const b=pose(defaults,{x:205,z:151},425,205,512,10);
 assert.equal(a.pivotZ,343);
 assert.equal(b.pivotZ,151);
 assert.ok(a.z>b.z,'moving toward the hoop moves the camera with you');
 assert.ok(b.z>425,'the deepest player remains in front of the camera');
});

test('wide wings fit without changing the locked heading',()=>{
 const {fitWidth}=require('../src/render/camera-pose.js');
 for(const points of [[0,.6,1.9],[-1.8,-1.6,0],[-.6,0,.7]]){
   const f=fitWidth(points);
   assert.ok(points.every(x=>Math.abs(x/f.zoom-f.shift)<=.8400001));
 }
 assert.deepEqual(fitWidth([-.6,0,.7]),{zoom:1,shift:0});
});
