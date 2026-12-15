'use strict';
const WgnCameraPose=(()=>{
 const defaults=Object.freeze({tilt:-20,height:130,fov:45,follow:true,distance:260});
 function pose(s,p,points,x,z,dt,aspect=1){
   if(!s.follow||!p)return {x:205,y:s.height,z:512,pitch:s.tilt,yaw:0};
   const group=points.length?points:[p];
   const xs=group.map(q=>q.x);
   const left=Math.min(p.x,...xs),right=Math.max(p.x,...xs),middle=(left+right)/2;
   // A wide formation gives more weight to the passing lanes, without changing FOV.
   const teamWeight=.22+.52*Math.min(1,(right-left)/280);
   const goalX=p.x+(middle-p.x)*teamWeight;
   const a=1-Math.exp(-8*Math.max(0,dt));
   const cameraX=x+(goalX-x)*a;
   const horizontal=Math.tan(s.fov*Math.PI/360)*aspect;
   const required=Math.max(...group.map(q=>q.z+(Math.abs(q.x-cameraX)+17)/(horizontal*.86)));
   const goalZ=Math.max(p.z+s.distance,required,340);
   // Keep outward adjustments ahead of clipping; ease closer again as the play develops.
   const cameraZ=Math.max(required,z+(goalZ-z)*a);
   const lift=Math.min(40,Math.max(0,cameraZ-530)*.22);
   return {x:cameraX,y:s.height+lift,z:cameraZ,pitch:s.tilt,yaw:0};
 }
 // Venue art does not choose the live gameplay camera. Older Rec URLs
 // remain usable for comparisons; new venues inherit Follow automatically.
 function gameplayView(search,venue){
   const query=new URLSearchParams(search);
   const mode=query.get('cam');
   if(mode==='follow'||mode==='overhead')return mode;
   if(venue==='rec'){
     if(query.get('recCam')==='low')return 'low';
     if(query.get('recCam')==='normal')return 'overhead';
   }
   return 'follow';
 }
 return {defaults,pose,gameplayView};
})();
if(typeof module!=='undefined')module.exports=WgnCameraPose;
