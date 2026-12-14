'use strict';
const WgnCameraPose=(()=>{
 const shoulder=30;
 const defaults=Object.freeze({tilt:30,height:46,fov:72,follow:true,framing:55});
 // Track a player-space pivot, not a fraction of the distance to midcourt.
 function pose(s,p,nearZ,x,z,dt,lastPivotZ){
   if(!s.follow||!p)return {x:205,y:s.height,z:512,pitch:s.tilt,yaw:0};
   const a=1-Math.exp(-9*Math.max(0,dt));
   const originX=x-shoulder;
   const pivotX=originX+(p.x-originX)*a,pivotZ=(lastPivotZ??p.z)+(p.z-(lastPivotZ??p.z))*a;
   const goalZ=Math.max(pivotZ+235,nearZ+100);
   const cameraZ=Math.max(nearZ+86,z+(goalZ-z)*a);
   return {x:pivotX+shoulder,y:s.height,z:cameraZ,pitch:s.tilt,yaw:0,pivotX,pivotZ};
 }
 // Fit both passing options with lens shift first; only widen when the
 // whole span cannot fit. This moves framing without turning the camera.
 function fitWidth(points,margin=.84){
   const left=Math.min(...points),right=Math.max(...points);
   const zoom=Math.max(1,(right-left)/(2*margin));
   const min=right/zoom-margin,max=left/zoom+margin;
   return {zoom,shift:Math.max(min,Math.min(0,max))};
 }
 return {defaults,pose,fitWidth,shoulder};
})();
if(typeof module!=='undefined')module.exports=WgnCameraPose;
