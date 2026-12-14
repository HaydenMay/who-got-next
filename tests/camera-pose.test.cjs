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
 const rig=source.split('function updateStudio(dt)')[1].split('floorCam.layers.enable')[0];
 assert.doesNotMatch(rig,/projectionMatrix\.elements|setViewOffset|fitWidth/);
 assert.match(rig,/floorCam\.fov=s\.fov/);
});
test('Rec uses the approved rounded follow-camera preset',()=>{
 assert.deepEqual(defaults,{tilt:-20,height:130,fov:45,follow:true,distance:260});
});
