'use strict';
// 2D canvas layer: always drawn on top (overlays, labels, shot meter, HUD line). When the 3D layer is off it also
// draws the court, players and ball (2D fallback). Sizes: LAYOUT (src/config/layout.js). Colors: COLORS.
const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);};
function checkBall2D(ck){const A=g.p[ck.checker],B=g.p[ck.handler],K=LAYOUT.check,d=Math.hypot(B.x-A.x,B.y-A.y)||1,ax=A.x+(B.x-A.x)/d*K.lead,ay=A.y+(B.y-A.y)/d*K.lead;if(!ck.toss)return {x:ax,y:ay};
  return {x:ax+(B.x+CFG.handOffset.x-ax)*ck.k,y:ay+(B.y+CFG.handOffset.y-ay)*ck.k-K.arc*Math.sin(Math.PI*ck.k)};}
function label(text,x,y,font,fill,stroke,strokeW){c.font=font;c.textAlign='center';if(stroke){c.lineWidth=strokeW;c.strokeStyle=stroke;c.strokeText(text,x,y);}c.fillStyle=fill;c.fillText(text,x,y);c.textAlign='left';}
// The timing track and DOM carrier badge use the same screen-space meter anchor.
function shotMeterPosition(p){
  const M=LAYOUT.meter,k=GL?.groundScale||1,floorView=GL?.floorView;
  const [ax,ay]=floorView?GL.projectGround(p.x,p.y):[p.x,k===1?p.y:H/2+(p.y-H/2)*k];
  return [clamp(ax+M.dx,M.minX,W-M.rightPad),clamp(ay+(floorView?18:M.dy),M.minY,H-M.bottomPad)];
}
function draw(){
const K2=COLORS.court2d,CU=COLORS.cues,Lc=LAYOUT.court,F=LAYOUT.fonts,LN=COURT.lines;
if(GL)c.clearRect(0,0,W,H);else{c.fillStyle=K2.floor;c.fillRect(0,0,W,H);c.strokeStyle=K2.grain;c.lineWidth=1;for(let i=0;i<W;i+=Lc.grainStep){c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.stroke();}}
// stick zone hint
if(g.active&&!g.win&&!(ptr&&!ptr.dead)&&!fixedStick()){const r=canvas.getBoundingClientRect();if(r.width){const zx=clamp((innerWidth*CFG.stickZoneW-r.left)*W/r.width,0,W),zy=H*CFG.stickZoneTop;c.fillStyle=COLORS.stick.zone;c.fillRect(0,zy,zx,H-zy);c.fillStyle=COLORS.stick.zoneText;c.font=F.medium;c.fillText(TEXT.canvas.zone,LAYOUT.zoneText.x,H-LAYOUT.zoneText.bottom);}}   // fixed stick: no tint/label, the anchored base is the cue (touch zone unchanged, see inZone)
// Only ground cues follow the court transform. Screen HUD and text sizes stay fixed.
const kGround=GL&&GL.groundScale||1;
const screenY=y=>kGround===1?y:H/2+(y-H/2)*kGround;
const courtside=GL&&GL.floorView;
const anchor=(x,y)=>courtside?GL.projectGround(x,y):[x,screenY(y)];
const floorArc=(x,y,r,start,end)=>{
  if(!courtside){c.arc(x,y,r,start,end);return;}
  for(let i=0;i<=48;i++){const t=start+(end-start)*i/48,q=GL.projectGround(x+Math.cos(t)*r,y+Math.sin(t)*r);
    if(i)c.lineTo(...q);else c.moveTo(...q);}
};
if(kGround!==1){c.save();c.translate(0,screenY(0));c.scale(1,kGround);}
// court lines (2D) / clear-the-arc highlight (both)
if(!GL){c.strokeStyle=K2.lines;c.lineWidth=Lc.lineW;c.strokeRect(...LN.outer);c.strokeRect(...LN.lane);if(g.mustClear&&!g.wait){c.strokeStyle=CU.clear;c.lineWidth=Lc.clearLineW;}c.beginPath();c.arc(h.x,h.y,arc,0,Math.PI);c.stroke();c.strokeStyle=K2.lines;c.lineWidth=Lc.lineW;c.beginPath();c.arc(LN.ft.x,LN.ft.y,LN.ft.r,0,Math.PI);c.stroke();}
else if(g.mustClear&&!g.wait){c.strokeStyle=CU.clear;c.lineWidth=Lc.clearLineW;c.beginPath();floorArc(h.x,h.y,arc,0,Math.PI);c.stroke();}
if(!GL){c.strokeStyle=K2.board;c.lineWidth=Lc.boardLineW;c.beginPath();c.moveTo(LN.board[0],LN.board[2]);c.lineTo(LN.board[1],LN.board[2]);c.stroke();c.strokeStyle=K2.rim;c.lineWidth=Lc.rimLineW;circle(h.x,h.y,LN.rimR);c.stroke();}
// Red corner read
if(!courtside&&g.active&&!g.win&&!g.wait&&g.mode!=='drill'&&g.possession===1&&g.carry!==cornerRead().wi&&!(g.flight&&g.flight.kind==='pass'&&g.kicked)){const rd=cornerRead(),Lk=LAYOUT.corner,col=rd.cornerOpen?CU.open:CU.covered;c.strokeStyle=col;c.lineWidth=Lk.lineW;c.setLineDash(Lk.dash);circle(rd.spot.x,rd.spot.y,Lk.r);c.stroke();c.setLineDash([]);c.fillStyle=col;c.font=F.small;c.textAlign='center';c.fillText(rd.cornerOpen?TEXT.canvas.open:TEXT.canvas.corner,rd.spot.x+(rd.spot.x<h.x?Lk.labelDx:-Lk.labelDx),rd.spot.y+Lk.labelDy);c.textAlign='left';}
// pass aim
if(g.target!==null){const P=LAYOUT.passLane,a0=g.p[g.carry],b0=g.p[g.target],[ax,ay]=courtside?anchor(a0.x,a0.y):[a0.x,a0.y],[bx,by]=courtside?anchor(b0.x,b0.y):[b0.x,b0.y],a={x:ax,y:ay},b={x:bx,y:by},angle=Math.atan2(b.y-a.y,b.x-a.x),x=b.x-P.stopShort*Math.cos(angle),y=b.y-P.stopShort*Math.sin(angle);c.strokeStyle=CU.lane;c.lineWidth=P.lineW;c.setLineDash(P.dash);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);c.stroke();c.setLineDash([]);c.fillStyle=CU.lane;c.beginPath();c.moveTo(x,y);c.lineTo(x-P.head*Math.cos(angle-P.headAngle),y-P.head*Math.sin(angle-P.headAngle));c.lineTo(x-P.head*Math.cos(angle+P.headAngle),y-P.head*Math.sin(angle+P.headAngle));c.fill();}
const Wu=LAYOUT.windup;
if(!courtside&&g.windup){const s=g.p[g.carry],rd=aiShotRead(g.carry),open=rd.open,col=open?CU.open:CU.contest;c.strokeStyle=col;c.lineWidth=Wu.lineW;c.setLineDash(Wu.dash);circle(s.x,s.y+Wu.ringDy,rd.reach);c.stroke();c.setLineDash([]);}
// 2D players
if(!GL){const Pl=LAYOUT.player;g.p.forEach((p,i)=>{if(p.off)return;const a=i===g.control; c.fillStyle=K2.shadow;c.beginPath();c.ellipse(p.x,p.y+Pl.shadowDy,Pl.shadowRx,Pl.shadowRy,0,0,7);c.fill();if(a||g.target===i){c.strokeStyle=a?CU.controlRing:CU.targetRing;c.lineWidth=Pl.ringW;circle(p.x,p.y+Pl.ringDy,Pl.ringR);c.stroke();}c.fillStyle=p.team?COLORS.team2d.red:COLORS.team2d.blue;c.fillRect(p.x-Pl.bodyW/2,p.y+Pl.bodyDy,Pl.bodyW,Pl.bodyH);circle(p.x,p.y+Pl.headDy,Pl.headR);c.fill();});}
if(!courtside&&g.windup){const s=g.p[g.carry],open=aiShotRead(g.carry).open,col=open?CU.open:CU.contest;c.strokeStyle=col;c.lineWidth=Wu.arcW;c.beginPath();c.arc(s.x,s.y+Wu.arcDy,Wu.arcR,-Math.PI/2,-Math.PI/2+2*Math.PI*clamp(g.windup.t/g.windup.need,0,1));c.stroke();c.fillStyle=col;c.font=F.medium;c.textAlign='center';c.fillText(g.windup.corner?TEXT.canvas.closeOut:TEXT.canvas.shooting,clamp(s.x,Wu.labelClamp,W-Wu.labelClamp),s.y+Wu.labelDy);c.textAlign='left';}
if(!courtside&&g.flight&&g.flight.kind==='shot'&&g.possession===1&&'open' in g.flight){const As=LAYOUT.aiShot,s=g.p[g.carry],col=g.flight.open?CU.open:CU.contest;c.strokeStyle=col;c.lineWidth=As.lineW;circle(s.x,s.y+As.dy,As.r);c.stroke();c.fillStyle=col;c.font=F.medium;c.textAlign='center';c.fillText(g.flight.open?TEXT.canvas.open:TEXT.canvas.contested,clamp(s.x,As.labelClamp,W-As.labelClamp),s.y+As.labelDy);c.textAlign='left';}
// 2D ball
const Bl=LAYOUT.ball;
if(!GL&&!g.wait&&!g.win&&checkPhase()){const q=checkBall2D(checkPhase());c.fillStyle=K2.ball;circle(q.x,q.y,Bl.r);c.fill();c.strokeStyle=K2.ballLine;c.lineWidth=Bl.outlineW;c.stroke();}
else if(!GL&&!g.wait&&!g.win){const a=g.flight||g.p[g.carry],up=!g.flight&&g.pickedUp,cd=g.possession===0?g.p[g.carry+3]:g.p[g.control],dl=Math.hypot(a.x-cd.x,a.y-cd.y)||1,ox=g.flight?0:up?(a.x-cd.x)/dl*Bl.pickedDist:CFG.handOffset.x,oy=g.flight?0:up?(a.y-cd.y)/dl*Bl.pickedDist+Bl.pickedDy:CFG.handOffset.y;c.fillStyle=K2.ball;circle(a.x+ox,a.y+oy,Bl.r);c.fill();c.strokeStyle=K2.ballLine;c.lineWidth=Bl.outlineW;c.stroke();}
if(kGround!==1)c.restore();
c.fillStyle=GL&&(GL.parkCircuit||GL.venue?.()==='underpass')?'#fff3dd':GL&&GL.venue&&GL.venue()==='rec'?WGN.venues.rec.hudInk:K2.hudText;c.font=F.hud;c.fillText(TEXT.hud.ballClock(g.possession,Math.ceil(Math.max(0,g.clock))),LAYOUT.hudText.x,LAYOUT.hudText.y);
// shot meter: dark track, ONLY the exact hittable interval green (true width), ticks outside tiny windows
if(g.shot){const M=LAYOUT.meter,MC=COLORS.meter,a=g.p[g.carry],s=windowFor(a,g.shot.cls),[x,y]=shotMeterPosition(a);c.fillStyle=MC.frame;c.fillRect(x-M.frame,y-M.frame,M.w+2*M.frame,M.h+2*M.frame);
  {const gx=x+M.w*(s.center-s.width),gw=2*M.w*s.width,hard=s.far||s.cutoff||gw<M.hardMinPx;c.fillStyle=hard?MC.trackHard:MC.track;c.fillRect(x,y,M.w,M.h);
   c.fillStyle=MC.green;c.fillRect(gx,y,gw,M.h);
   if(hard){const tl=gx-M.tickGap-M.tickW,tr=gx+gw+M.tickGap;c.fillStyle=MC.tick;c.fillRect(tl,y-M.tickH,M.tickW,M.tickH);c.fillRect(tr,y-M.tickH,M.tickW,M.tickH);c.fillRect(tl,y+M.h,M.tickW,M.tickH);c.fillRect(tr,y+M.h,M.tickW,M.tickH);}}
  {const ht=holdTime(g.shot,typeof performance!=='undefined'?performance.now():null);g.meterR=ht/CFG.meterTime;g.meterWin=[s.center,s.width];c.fillStyle=MC.marker;c.fillRect(x+clamp(ht/CFG.meterTime,0,1)*M.w-(M.markerW-1)/2,y-M.frame,M.markerW,M.h+2*M.frame);}
  label(qText(s)+clsText(g.shot.cls),x+M.w/2,y+M.labelDy,F.small,qCol(s),MC.labelStroke,M.labelStroke);}
else if(g.active&&!g.win&&!g.wait&&!g.ready&&g.passFirst&&!g.flight){const Q=LAYOUT.cue,a=g.p[g.carry],[ax,ay]=anchor(a.x,a.y);label(TEXT.canvas.passFirst,clamp(ax,Q.clampX,W-Q.clampX),clamp(ay+Q.dy+25,12,H-5),F.check,CU.check,CU.checkInk,LAYOUT.check.stroke);}   // pass-first gate (either team), same style as CHECK BALL
{const ck=checkPhase();if(g.active&&ck){const K=LAYOUT.check,A=g.p[ck.checker],B=g.p[ck.handler],[ax,ay]=anchor((A.x+B.x)/2,Math.min(A.y,B.y)),x=clamp(ax+K.labelDx,K.labelClampX,W-K.labelClampX),y=clamp(ay+K.labelDy,K.labelMinY,H-K.labelBottom);c.globalAlpha=ck.toss?1-ck.k*K.fadeTo:1;label(TEXT.canvas.check,x,y,F.check,CU.check,CU.checkInk,K.stroke);c.globalAlpha=1;}}
if(g.cutFx&&!g.wait&&!g.shot){const X=LAYOUT.cutFx,k=clamp(g.cutFx.t/CFG.cutFx,0,1),[ax,ay]=anchor(g.cutFx.x,g.cutFx.y),x=clamp(ax,X.clampX,W-X.clampX),y=clamp(ay,X.minY,H-X.bottom);c.globalAlpha=Math.min(1,k*X.fade);c.strokeStyle=CU.cut;c.lineWidth=X.lineW;circle(ax,ay+X.rise,X.ringR+X.ringGrow*(1-k));c.stroke();label(TEXT.canvas.cutOff,x,y,F.cut,CU.cut,CU.cutInk,X.stroke);c.globalAlpha=1;}
}
