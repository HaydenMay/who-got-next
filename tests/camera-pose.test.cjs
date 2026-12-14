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
