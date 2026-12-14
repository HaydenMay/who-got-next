'use strict';
const WgnCameraPose=(()=>{
 const defaults=Object.freeze({tilt:30,height:46,fov:72,follow:true,framing:55});
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 function pose(s,p,nearZ,x,z,dt){
   if(!s.follow||!p)return {x:205,y:s.height,z:512,pitch:s.tilt,yaw:0};
   const goalX=clamp(205+(p.x-205)*.65,125,285);
   const goalZ=clamp(Math.max(p.z+215,nearZ+125),406,512);
   const a=1-Math.exp(-7*Math.max(0,dt));
   return {x:x+(goalX-x)*a,y:s.height,z:z+(goalZ-z)*a,pitch:s.tilt,yaw:0};
 }
 return {defaults,pose};
})();
if(typeof module!=='undefined')module.exports=WgnCameraPose;
