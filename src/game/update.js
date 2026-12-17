'use strict';
// One simulation step of dt seconds. The only place game state advances.
function update(dt){if(!g.active||g.win)return;if(typeof LED!=='undefined'&&LED)LED.tick(dt);killIfStale();
if(g.wait){g.wait=Math.max(0,g.wait-dt);if(!g.wait){lineup(nextPoss());g.msg=g.mode==='drill'?TEXT.msg.nextRep:TEXT.msg.check(g.possession);killIfStale();renderHud();}return;}
if(g.ready){g.ready=Math.max(0,g.ready-dt);if(!g.ready){g.goFlash=CFG.goFlash;g.msg=TEXT.msg.live;if(CFG.passFirst&&g.mode!=='drill'){g.passFirst=true;g.msg=TEXT.msg.passFirst(g.possession);}renderHud();}return;}   // pass-first gate opens with the ball-in
g.goFlash=Math.max(0,g.goFlash-dt);if(g.cutFx){g.cutFx.t-=dt;if(g.cutFx.t<=0)g.cutFx=null;}const cc=g.p[g.control];g.cPrev={x:cc.x,y:cc.y};if(g.possession===0){const ca=g.p[g.carry],cr=g.p[g.carry+3];g.aPrev={x:ca.x,y:ca.y};g.dPrev={x:cr.x,y:cr.y};if(g.obsFor!==g.carry){g.obsFor=g.carry;g.obsV={x:0,y:0};g.cv={x:0,y:0};g.rCutHold=0;g.dLast=null;}}
g.clock-=dt;if(g.clock<=0&&!g.flight&&(!g.windup||(CFG.redReads&&g.possession===1))){next(TEXT.msg.shotClock);return;}g.think+=dt;g.canBurst=Math.max(0,g.canBurst-dt);if(g.shot){g.shot.time+=dt;if(g.shot.time>CFG.shotAutoFire)fire();}
const a=g.p[g.carry];
if(g.recov){if(g.recov.i!==g.control||g.recov.t>CFG.landTime+CFG.recoverTime)g.recov=null;else g.recov.t+=dt;}
if(g.catchRamp&&(g.possession!==0||g.catchRamp.i!==g.control||g.catchRamp.t>=CFG.catchRampTime))g.catchRamp=null;   // aim preview: catch ease-in ends
{g.drv=null;const sv=ptr&&!ptr.dead&&g.stick?g.stick:keyVec();if(g.faked&&sv&&g.possession===0&&g.control===g.carry){const d=Math.hypot(sv.dx,sv.dy);if(d>CFG.stickDead)g.pivot={x:sv.dx/d,y:sv.dy/d};}   // pump-fake pivot: turn, never move
if(sv&&!(g.possession===0&&(g.shot||g.pickedUp||g.passFirst||(g.faked&&g.control===g.carry)))){const {dx,dy}=sv,d=Math.hypot(dx,dy);if(d>CFG.stickDead){if(g.possession===0)g.drv={ux:dx/d,uy:dy/d}; // same stick model on offense and defense
  const m=clamp((d-CFG.stickDead)/(CFG.stickRadius-CFG.stickDead),0,1)**CFG.stickCurve,ramp=g.catchRamp?CFG.catchRampStart+(1-CFG.catchRampStart)*g.catchRamp.t/CFG.catchRampTime:1;
  // six-rating: his own pace (Speed), with the ball a share of it through turns (Dribbling); everyone else exactly as shipped
  const six=sixOn(g.control)||iqOn(g.control),ball=six&&g.possession===0&&g.control===g.carry&&!g.flight,top=six?sixPaced(g.control,CFG.stickMaxSpeed,1,ball,ball?sixTurn(g.control,dx/d,dy/d,dt):1):CFG.stickMaxSpeed,
    v=(six?(g.recov&&g.recov.i===g.control?Math.min(top*m,recovCap(sixPaced(g.control,CFG.stickMaxSpeed))):top*m):(g.recov&&g.recov.i===g.control?Math.min(CFG.stickMaxSpeed*m,recovCap()):CFG.stickMaxSpeed*m))*ramp*dt,p=g.p[g.control],nx=clamp(p.x+dx/d*v,BND.minX,BND.maxX),ny=clamp(p.y+dy/d*v,BND.minY,BND.maxY);
  if(g.possession!==0||!g.p.slice(3).some(o=>!o.off&&Math.hypot(o.x-nx,o.y-ny)<CFG.bodyRadius&&dist(o,p)>Math.hypot(o.x-nx,o.y-ny))){p.x=nx;p.y=ny;}}}}
if(g.catchRamp)g.catchRamp.t+=dt;
if(g.possession===0&&g.shot&&g.shot.mv){const s=g.shot,m=s.mv,a2=g.p[g.carry];   // gather momentum: decays, capped, blocked by bodies/lines, never steered
  const T=CFG.gatherTime,t0=s.mt||0,t1=Math.min(T,s.time),D=t=>1-Math.pow(1-t/T,3),v0=Math.hypot(m.x,m.y);s.mt=t1;   // smooth ease-out: exact distance between t0 and t1
  if(t0>=T||s.drift>=CFG.gatherMaxDist||!v0)s.mv=null;else{const L0=v0*T/3*(D(t1)-D(t0));let sx=m.x/v0*L0,sy=m.y/v0*L0,L=L0;if(s.drift+L>CFG.gatherMaxDist){const k=(CFG.gatherMaxDist-s.drift)/L;sx*=k;sy*=k;L*=k;}
    const nx=a2.x+sx,ny=a2.y+sy,inB=nx>=BND.minX&&nx<=BND.maxX&&ny>=BND.minY&&ny<=BND.maxY,blk=g.p.slice(3).some(o=>!o.off&&Math.hypot(o.x-nx,o.y-ny)<CFG.bodyRadius&&dist(o,a2)>Math.hypot(o.x-nx,o.y-ny));
    if(!inB||blk)s.mv=null;else{a2.x=nx;a2.y=ny;s.drift+=L;}}}
if(g.possession===0&&g.aPrev&&dt>0){const ka=Math.min(1,dt*CFG.handlerVelSmooth);g.cv=g.cv||{x:0,y:0};g.cv.x+=((a.x-g.aPrev.x)/dt-g.cv.x)*ka;g.cv.y+=((a.y-g.aPrev.y)/dt-g.cv.y)*ka;}else if(g.possession!==0)g.cv={x:0,y:0};
if(g.possession===0&&g.aPrev&&dt>0){const k=Math.min(1,dt/CFG.redReadLag);g.obsV.x+=((a.x-g.aPrev.x)/dt-g.obsV.x)*k;g.obsV.y+=((a.y-g.aPrev.y)/dt-g.obsV.y)*k;}
if(g.possession===0&&g.mustClear&&dist(a,h)>=arc+COURT.clearPad){g.mustClear=false;g.msg=TEXT.msg.clearedBlue;renderHud();}
if(g.outlet){const o=g.outlet;if(g.possession!==0||g.carry===o.i)g.outlet=null;else{o.t+=dt;if(o.t>CFG.outletTime+CFG.outletHold||(o.arrived&&o.t>o.arrivedAt+CFG.outletHold))g.outlet=null;}}   // outlet cut: one cut, then normal spacing
if(g.trap)trapTick(dt);
if(CFG.redHelp&&g.possession===0)redHelpTick(dt);
if(CFG.gamePlans)planTick(dt);
if(!g.flight){const l=laneFor(),wi=weakIdx(l),spot=cornerSpot(l),beat=g.possession===1&&onBallBeaten(),nailI=CFG.redHelp&&g.possession===0&&g.rh&&g.rh.threat?redNailSlot():-1;
for(let i=0;i<3;i++){
let oi=g.possession*3+i,off=g.p[oi],def=g.p[(1-g.possession)*3+i];if(off.off){if(g.possession===0&&g.rx)g.rx[3+i]=null;continue;}
if(off!==a){const rs=roleSpot(oi),oc=g.possession===0&&(g.outlet&&g.outlet.i===oi?g.outlet:trapMate(oi)?g.trap.show:null)||null,pt=!oc&&!(g.possession===0&&g.trap&&g.trap.show)&&(g.possession===0||CFG.redPlans)&&CFG.gamePlans?planOffTarget(oi):null;if(oc){stepTo(off,oc.x,oc.y,sixPaced(oi,CFG.outletSpeed)*dt);if(!oc.arrived&&dist(off,oc)<1){oc.arrived=true;oc.arrivedAt=oc.t;}}else if(pt)stepTo(off,pt.x,pt.y,sixPaced(oi,pt.speed)*dt);else if(g.possession===1&&oi===wi&&!g.mustClear&&roleOf(oi)!=='stretch')stepTo(off,spot.x,spot.y,sixPaced(oi,CFG.cornerCutSpeed)*dt);else if(rs)stepTo(off,rs.x,rs.y,sixPaced(oi,rs.speed)*dt);else{let z=bases[i];stepTo(off,z.x,z.y-CFG.swayUp+CFG.swayAmp*Math.sin(g.think*CFG.swayRate+i*CFG.swayPhase+g.turn),sixPaced(oi,CFG.offBallSpeed)*dt);}}
if(g.possession===1&&i===g.control)continue;
const dPrev=(H=>H&&(H.scr||H.scrTail))(scrH())?{x:def.x,y:def.y}:null,di=(1-g.possession)*3+i;   // di: this defender (pace by his own Speed)
if(g.possession===0&&g.rh&&g.rh.helper===3+i&&off!==a){if(g.rx)g.rx[3+i]=null;stepTo(def,g.rh.tx,g.rh.ty,sixPaced(di,CFG.denySpeed)*dt);continue;}   // Red help: one defender in the lane
if(off===a){let d=dist(h,off)||1,bx=(h.x-off.x)/d,by=(h.y-off.y)/d;if(g.possession===0&&g.obsV){const v=g.obsV,vs=Math.hypot(v.x,v.y);if(vs>CFG.driveMinSpeed){const mx=v.x/vs,my=v.y/vs;if(mx*bx+my*by>CFG.redShadeMinDot){const w=CFG.redShade;bx=bx*(1-w)+mx*w;by=by*(1-w)+my*w;const n=Math.hypot(bx,by)||1;bx/=n;by/=n;}}}// A defender chasing from behind can sprint at the same base pace as the human.
  // Keep the original guard/closeout pace once in position, and for all legacy runs.
  const behind=g.possession===0&&iqOn(di)&&iqOn(g.carry)&&
    (def.x-off.x)*bx+(def.y-off.y)*by<0&&dist(def,off)>CFG.onBallGap+CFG.bodyRadius;
  const pace=behind?Math.max(CFG.onBallSpeed,CFG.stickMaxSpeed):g.possession===1&&g.kicked&&oi===wi?CFG.aiCloseoutSpeed:CFG.onBallSpeed;
  stepTo(def,off.x+bx*CFG.onBallGap,off.y+by*CFG.onBallGap,sixPaced(di,pace,defSpeed(di))*dt);}
else if(CFG.gamePlans&&planStay(off)){let d=dist(h,off)||1,sg=previewOffBall()?CFG.previewNoThreeGap:CFG.planNoThreeGap;stepTo(def,off.x+(h.x-off.x)*sg/d,off.y+(h.y-off.y)*sg/d,sixPaced(di,CFG.denySpeed)*dt);}   // No Threes: stay home on the shooter
else if(g.possession===1&&oi===wi&&!g.mustClear&&beat&&dist(a,h)<CFG.helpRange*(iqAI(di)?curveAt(CFG.iqHelpCurve,PR(di,'iq')):1)){stepTo(def,a.x+(h.x-a.x)*CFG.helpDepth,a.y+(h.y-a.y)*CFG.helpDepth,sixPaced(di,CFG.helpSpeed)*dt);} // help only when the ball is beating its man
else if(dist(a,h)<CFG.nailRange&&Math.abs(off.x-a.x)<CFG.nailWidth&&(nailI>=0?i===nailI:i===(a.x<h.x?1:2))){if(g.possession===0&&g.rx)g.rx[3+i]=null;stepTo(def,a.x+(off.x-a.x)*CFG.nailDepth,a.y-CFG.nailUp,sixPaced(di,CFG.nailSpeed)*dt);}
else if(g.possession===0&&g.rx&&g.rx[3+i]&&g.rx[3+i].t>0){const r=g.rx[3+i];r.t-=dt;stepTo(def,r.x,r.y,sixPaced(di,CFG.denySpeed)*dt);}   // Red reaction: still on his old deny line for a beat
else if(CFG.offBallCushion){const s=offBallSpot(off,oi);stepTo(def,s.x,s.y,sixPaced(di,CFG.denySpeed)*dt);}   // cushion by ball distance and danger
else{let d=dist(h,off)||1;stepTo(def,off.x+(h.x-off.x)*CFG.denyGap/d,off.y+(h.y-off.y)*CFG.denyGap/d,sixPaced(di,CFG.denySpeed)*dt);}
if(dPrev)screenRoute((1-g.possession)*3+i,def,dPrev);
}
if(g.possession===0&&!g.pickedUp&&!g.shot&&redCutCheck(dt)){const d=g.p[g.carry+3];g.pickedUp=true;g.rCutHold=0;g.goFlash=0;g.cutFx={x:(a.x+d.x)/2,y:Math.min(a.y,d.y)-LAYOUT.cutFx.rise,t:CFG.cutFx};g.msg=TEXT.msg.blueCutOff;renderHud();}
if(g.possession===0){const cr=g.p[g.carry+3];g.dLast={x:cr.x,y:cr.y};}
if(g.possession===1){
  if(g.passFirst){if(g.think>=CFG.passFirstAiDelay){const o=CFG.redReads?redFirstPass():firstPassTarget();if(o!==null){pass(o);g.msg=TEXT.msg.redFirstPass;renderHud();}}}   // Red receiver stands, then makes the first pass
  else if(g.windup){g.windup.t+=dt;if(g.windup.t>=g.windup.need)aiRelease();}
  else if(g.mustClear){const d=dist(a,h)||1,k=(arc+CFG.clearMargin)/d;stepBall(a,g.carry,h.x+(a.x-h.x)*k,h.y+(a.y-h.y)*k,CFG.clearSpeed,dt);if(dist(a,h)>=arc+COURT.clearPad){g.mustClear=false;g.think=0;g.msg=TEXT.msg.clearedRed;renderHud();}}
  else if(CFG.redReads){if(!(g.carry===wi&&g.kicked))redOffense(dt,a,l,wi,beat);}
  else if(g.pickedUp){g.cutT+=dt;if(g.cutT>=CFG.cutReact){const o=bestOutlet();if(o!==null){if(o===wi)g.kicked=true;g.pickedUp=false;pass(o);g.msg=TEXT.msg.redOutlet;renderHud();}else{g.pickedUp=false;startWindup(false,TEXT.msg.redForced);}}}
  else if(!(g.carry===wi&&g.kicked)){const tgt=beat?{x:h.x+l*CFG.beatenDrive.dx,y:CFG.beatenDrive.y}:{x:h.x+l*CFG.attackDrive.dx,y:CFG.attackDrive.y};
    if(cutCheck(a,tgt,dt)){const c=g.p[g.control];g.pickedUp=true;g.cutT=0;g.cutHold=0;g.drill.cuts++;g.goFlash=0;g.cutFx={x:(a.x+c.x)/2,y:Math.min(a.y,c.y)-LAYOUT.cutFx.rise,t:CFG.cutFx};g.msg=TEXT.msg.redCutOff;renderHud();}
    else{stepBall(a,g.carry,tgt.x,tgt.y,CFG.redDriveSpeed,dt);const rd=cornerRead();
    if(g.think>=CFG.attackTime&&g.think<CFG.aiShotTime&&dist(a,h)<CFG.attackRange&&rd.open){g.kicked=true;pass(wi);g.msg=TEXT.msg.redKick;renderHud();}
    else if(beat&&dist(a,h)<CFG.finishRange)startWindup(false,TEXT.msg.redBeat);
    else if(!g.pressureDone&&g.carry===3&&g.think>CFG.pressureCheck){g.pressureDone=true;if(windowFor(a).nearest<CFG.pressureDist&&!g.p[strongIdx(l)].off)pass(strongIdx(l));}
    else if(g.think>CFG.aiShotTime){const so=stopperOutlet();if(so!==null&&!g.stopperPassed){g.stopperPassed=true;pass(so);g.msg=TEXT.msg.redStopperPass;renderHud();}else startWindup(false,TEXT.msg.redPullUp);}}}}
}else{let f=g.flight;f.elapsed+=dt;if(f.kind==='pass'){let p=g.p[f.to];stepTo(f,p.x,p.y,CFG.passSpeed*dt);const thief=f.elapsed>CFG.stealGrace?g.p.findIndex(o=>!o.off&&o.team!==g.possession&&dist(o,f)<CFG.stealRadius):-1;if(thief>=0){if(typeof LED!=='undefined'&&LED)LED.stolen(g.possession);liveFlip(1-g.possession,thief,g.possession?TEXT.msg.blueSteal:TEXT.msg.redSteal,g.mode==='drill'||!CFG.rimClearOnly);}else if(dist(p,f)<CFG.catchRadius){if(typeof LED!=='undefined'&&LED)LED.caught(f);if(g.possession===0){handoffAimStick(f.to);startCatchRamp(f.to);}g.flight=null;g.carry=f.to;if(g.possession===0&&g.rx)g.rx=null;if(g.passFirst)g.passFirst=false;if(g.possession===0)g.control=f.to;g.msg=g.possession?TEXT.msg.redCatch:TEXT.msg.blueCatch;g.think=0;g.pickedUp=false;g.cutT=0;g.cutHold=0;killIfStale();if(g.possession===1&&g.kicked&&f.to===weakIdx(laneFor()))startWindup(true,TEXT.msg.cornerCatch);renderHud();}}
else if(f.kind==='reb'){const p=g.p[f.to],tx=p.x+CFG.handOffset.x,ty=p.y+CFG.handOffset.y,k=clamp(f.elapsed/f.duration,0,1);f.x=f.sx+(tx-f.sx)*k;f.y=f.sy+(ty-f.sy)*k-(f.loose?CFG.looseArc:CFG.rebArc)*Math.sin(k*Math.PI);if(k===1){const was=g.possession;if(typeof LED!=='undefined'&&LED)LED.board(f,was);liveFlip(f.team,f.to,f.msg,f.loose?!CFG.rimClearOnly:true,!!f.loose&&f.team===g.possession);if(CFG.trapOutlet&&was===1&&f.team===0&&g.mode!=='drill')g.trap={reb:f.to,show:null,n:0,cool:0,wait:0};if(CFG.outletCut&&was===1&&f.team===0&&g.mode!=='drill')startOutlet();}}
else{iqBoardTick(f,dt);let k=clamp(f.elapsed/f.duration,0,1);const ex=rimless(f)?f.ax:h.x,ey=rimless(f)?f.ay:h.y;f.x=f.ox+(ex-f.ox)*k;f.y=f.oy+(ey-f.oy)*k-(rimless(f)?CFG.airballArc:CFG.shotArc)*Math.sin(k*Math.PI);if(k===1){const t=g.possession;if(typeof LED!=='undefined'&&LED)LED.land(f);if(f.make)next(TEXT.msg.scores(f.tag||'',t,f.points),f.points);else if(rimless(f))looseBall(TEXT.msg.misses(f.why,t),f);else rebound(TEXT.msg.misses(f.why,t),f);}}}}
