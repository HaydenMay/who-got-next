'use strict';
// Red reads: corner kick-out, beaten on-ball defender, cutoffs (both directions), outlets, windup + release.
const laneFor=()=>g.turn%CFG.laneFlipEvery===CFG.laneFlipAt?-1:1, weakIdx=l=>l>0?4:5, strongIdx=l=>l>0?5:4, cornerSpot=l=>({x:l>0?CFG.cornerInset:W-CFG.cornerInset,y:CFG.cornerY});
function cornerRead(){const l=laneFor(),wi=weakIdx(l),spot=cornerSpot(l),p=g.p[wi],car=g.p[g.carry],blues=g.p.slice(0,3).filter(o=>!o.off);
  const nearest=Math.min(...blues.map(o=>dist(o,p))),laneGap=Math.min(...blues.map(o=>segDist(o,car,p,CFG.laneSkip))),arrived=dist(p,spot)<=CFG.cornerArriveDist;
  return {wi,spot,arrived,nearest,laneGap,cornerOpen:arrived&&nearest>CFG.cornerOpenDist,open:g.mode!=='drill'&&g.possession===1&&g.carry!==wi&&arrived&&nearest>CFG.cornerOpenDist&&laneGap>CFG.laneClearDist};}
function onBallBeaten(){const a=g.p[g.carry],d=g.p[g.carry-3],L=dist(a,h)||1,ux=(h.x-a.x)/L,uy=(h.y-a.y)/L,rx=d.x-a.x,ry=d.y-a.y,along=rx*ux+ry*uy,lat=Math.abs(rx*uy-ry*ux);
  return !(along>CFG.beatAlongMin&&along<L+CFG.beatAlongPad&&lat<CFG.beatLateral&&Math.hypot(rx,ry)<CFG.beatDist);}
function cutCheck(a,tgt,dt){const c=g.p[g.control],L=dist(a,tgt);if(L<CFG.cutMinLen||c.off){g.cutHold=0;return false;}const ux=(tgt.x-a.x)/L,uy=(tgt.y-a.y)/L,rx=c.x-a.x,ry=c.y-a.y,along=rx*ux+ry*uy,lat=Math.abs(rx*uy-ry*ux);
  const pc=g.cPrev||c,slide=Math.abs((c.x-pc.x)*uy-(c.y-pc.y)*ux)/Math.max(dt,1e-6);
  const m=defCut(g.control);if(along>CFG.cutAlongMin&&along<CFG.cutAlongMax*m&&lat<CFG.cutLateral*m&&slide<=CFG.cutSetSpeed)g.cutHold+=dt;else g.cutHold=0;return g.cutHold>=CFG.cutHold-1e-9;}
function bestOutlet(){const a=g.p[g.carry],blues=g.p.slice(0,3).filter(o=>!o.off);let best=null,bd=CFG.cutPassOpenDist;for(const i of [3,4,5]){const p=g.p[i];if(i===g.carry||p.off)continue;const near=Math.min(...blues.map(o=>dist(o,p))),gap=Math.min(...blues.map(o=>segDist(o,a,p,CFG.laneSkip)));if(near>bd&&gap>CFG.laneClearDist){bd=near;best=i;}}return best;}
function redCutCheck(dt){const a=g.p[g.carry],d=g.p[g.carry+3],dp=g.dLast||g.dPrev,v=g.drv;if(!v||!dp||d.off||!(dt>0)){g.rCutHold=0;return false;}
  const sp=Math.hypot(a.x-g.aPrev.x,a.y-g.aPrev.y)/dt,blocked=sp<CFG.blockedSpeed;if(!blocked&&sp<CFG.driveMinSpeed){g.rCutHold=0;return false;} // blocked = pushing into the defender
  const ux=v.ux,uy=v.uy,rx=d.x-a.x,ry=d.y-a.y,along=rx*ux+ry*uy,lat=Math.abs(rx*uy-ry*ux),slide=Math.abs((d.x-dp.x)*uy-(d.y-dp.y)*ux)/dt;
  const m=defCut(g.carry+3);if(along>CFG.cutAlongMin&&along<CFG.cutAlongMax*m&&lat<CFG.cutLateral*m&&slide<=CFG.cutSetSpeed)g.rCutHold+=dt;else g.rCutHold=0;return g.rCutHold>=CFG.cutHold-1e-9;}
// Pass-first rule (CFG.passFirst): the Red receiver of a check stands and makes the first pass: an open outlet if there is one, else the teammate with the most room.
function firstPassTarget(){const o=bestOutlet();if(o!==null)return o;const blues=g.p.slice(0,3).filter(q=>!q.off);let best=null,bd=-1;for(const i of [3,4,5]){if(i===g.carry||g.p[i].off)continue;const d=Math.min(...blues.map(q=>dist(q,g.p[i])));if(d>bd){bd=d;best=i;}}return best;}
function startWindup(corner,msg){const need=corner?CFG.cornerWindup:CFG.shotWindup;if(CFG.redReads&&g.possession===1&&g.clock<=need)return;g.windup={t:0,need,corner};g.msg=msg;renderHud();}
function aiRelease(){const corner=g.windup.corner;g.windup=null;let p=g.p[g.carry],q=windowFor(p);const rd=aiShotRead(g.carry),open=rd.open,inRange=rd.inRange,make=open&&inRange,air=g.mode!=='drill'&&CFG.airballs&&!make&&q.range>rd.makeRange+CFG.airballRangePad;
g.flight={kind:'shot',x:p.x,y:p.y,ox:p.x,oy:p.y,elapsed:0,duration:CFG.shotFlightTime,make,why:air?TEXT.why.airballRed:!inRange?TEXT.why.tooFar:corner?TEXT.why.closedOut:TEXT.why.contested,points:q.range>=arc?CFG.pointsOutside:CFG.pointsInside,open,tag:corner&&make?TEXT.msg.openCornerTag:''};classifyMiss(g.flight,air);g.msg=open?TEXT.msg.redShootsOpen:TEXT.msg.redShootsContested;renderHud();}
// ---- Red reads (CFG.redReads). Sight-lines only: current positions, no Blue input prediction. Bounded: redMaxSwings, redMaxResets, redMaxLook, clock.
let redRandom=Math.random;   // tie-breaks only; tests swap in a seeded generator
const redCanPass=()=>g.clock>CFG.redLastPassClock;   // deadline for ANY Red pass after the check: leaves time to catch, gather and release
const redLane=(a,p)=>Math.min(...g.p.slice(0,3).filter(o=>!o.off).map(o=>segDist(o,a,p,CFG.laneSkip)));
function redOpp(i){const p=g.p[i],room=Math.min(CFG.redRoomCap,...g.p.slice(0,3).filter(o=>!o.off).map(o=>dist(o,p))),r=aiShotRead(i);return room+(r.open&&r.inRange?CFG.redOpenBonus:0);}
function redPick(cands){if(!cands.length)return null;const top=Math.max(...cands.map(c=>c.v)),near=cands.filter(c=>c.v>=top-CFG.redTieEps);return near[Math.min(near.length-1,Math.floor(redRandom()*near.length))].i;}
// First pass after a check (the rule requires one): best opportunity among safe lanes; if no lane is safe, the safest lane.
function redFirstPass(){const a=g.p[g.carry],ids=[3,4,5].filter(i=>i!==g.carry&&!g.p[i].off);if(!ids.length)return null;
  const safe=ids.filter(i=>redLane(a,g.p[i])>=CFG.redLaneSafe).map(i=>({i,v:redOpp(i)}));return safe.length?redPick(safe):redPick(ids.map(i=>({i,v:redLane(a,g.p[i])})));}
// Swing: a safe lane to a teammate whose opportunity beats the handler's by redSwingGain (cut off: any safe lane with more room).
// No pass straight back to the man who just passed to you unless he is open; open-only when the clock is low.
function redSwing(cut,openOnly){const R=g.rr,a=g.p[g.carry];if(R.swings>=CFG.redMaxSwings||!redCanPass())return null;const easy=cut||!aiShotRead(g.carry).inRange,mine=easy?0:redOpp(g.carry);   // out of his range (e.g. a stopper): any safe, roomier teammate
  const c=[3,4,5].filter(i=>i!==g.carry&&!g.p[i].off&&redLane(a,g.p[i])>=CFG.redLaneSafe).map(i=>{const r=aiShotRead(i);return {i,v:redOpp(i),open:r.open&&r.inRange};})
    .filter(c=>(!openOnly||c.open)&&(c.i!==R.from||c.open)&&c.v>=mine+(easy?0:CFG.redSwingGain));return redPick(c);}
function redPass(i,msg,count=true){const R=g.rr;if(count)R.swings++;R.from=g.carry;R.stall=0;R.lastD=null;R.reset=null;if(R.looked!==undefined){R.looked=false;R.asked=false;R.hold=0;R.side=0;R.stalled=0;R.seen=null;}pass(i);g.msg=msg;renderHud();}
// ---- Red plan reads (CFG.redPlans: Red's hidden plan is on). Defined events only: the catch look, a stalled drive, the end of a reset,
// the end of a teammate's action (arrived, or an asked show ending). Each read: a safe pass whose receiver value (redOpp - redPassCost)
// beats the handler's own look (0 out of his range); near-equal options (redTieEps) a seeded tie. If the valuable pass is blocked
// (lane under redLaneSafe), ask ONE teammate per catch for a new angle (redPlanAngle) instead of throwing through it or re-driving.
function redPassSplit(){const R=g.rr,a=g.p[g.carry],base=aiShotRead(g.carry).inRange?redOpp(g.carry):0,safe=[],blocked=[];if(R.swings>=CFG.redMaxSwings||!redCanPass())return {safe,blocked};
  for(const i of [3,4,5]){if(i===g.carry||g.p[i].off)continue;const r=aiShotRead(i);if(i===R.from&&!(r.open&&r.inRange))continue;const v=redOpp(i)-CFG.redPassCost;if(v<=base)continue;(redLane(a,g.p[i])>=CFG.redLaneSafe?safe:blocked).push({i,v});}
  return {safe,blocked};}
function redPlanRead(mv){const R=g.rr;if(R.reads>=CFG.redMaxReads)return '';R.reads++;const {safe,blocked}=redPassSplit();
  if(safe.length){redPass(redPick(safe),TEXT.msg.redSwing);return 'pass';}
  if(blocked.length&&!R.asked&&redPlanAngle(blocked.map(o=>o.i),mv)){R.asked=true;return 'angle';}return '';}
const redDriveTo=(s,beat)=>beat?{x:h.x+s*CFG.beatenDrive.dx,y:CFG.beatenDrive.y}:{x:h.x+s*CFG.attackDrive.dx,y:CFG.attackDrive.y};
function redDriveRoom(a,T){const L=dist(a,T)||1,ux=(T.x-a.x)/L,uy=(T.y-a.y)/L;let m=CFG.redRoomCap;for(let j=0;j<3;j++){const p=g.p[j];if(p.off||(p.x-a.x)*ux+(p.y-a.y)*uy<0)continue;m=Math.min(m,segDist(p,a,T));}return m;}
// After a reset: attack the side with more room; a side that already stalled this catch pays redRedrivePenalty (not the same drive twice
// unless the other side is clearly worse).
function redRedriveSide(a,beat,l){const R=g.rr,sc=s=>redDriveRoom(a,redDriveTo(s,beat))-(R.stalled&(s<0?1:2)?CFG.redRedrivePenalty:0);const u=sc(-1),v=sc(1);return u>v?-1:v>u?1:l;}
function redOffense(dt,a,l,wi,beat){const R=g.rr||(g.rr={swings:0,resets:0,from:-1,stall:0,lastD:null,reset:null});const rp=CFG.redPlans===true&&redPlanOn();
  if(rp&&R.looked===undefined){R.looked=false;R.asked=false;R.hold=0;R.side=0;R.stalled=0;R.reads=0;R.seen=null;}
  const rd=aiShotRead(g.carry),clean=rd.open&&rd.inRange,low=g.clock<=CFG.redLowClock;
  if(g.pickedUp){g.cutT+=dt;if(g.cutT<CFG.cutReact)return;if(!redCanPass()){g.pickedUp=false;startWindup(false,clean?TEXT.msg.redOpenLook:TEXT.msg.redLateClock);return;}   // past the pass deadline: the legal shot, now
    const o=bestOutlet();
    if(o!==null){if(o===wi)g.kicked=true;g.pickedUp=false;redPass(o,TEXT.msg.redOutlet,false);return;}   // human left his man: the kick stays
    const s=low?null:redSwing(true,false);if(s!==null){g.pickedUp=false;redPass(s,TEXT.msg.redSwing);return;}
    if(clean||low||g.cutT>=CFG.cutReact+CFG.redCutHold){g.pickedUp=false;startWindup(false,clean?TEXT.msg.redOpenLook:low?TEXT.msg.redLateClock:TEXT.msg.redForced);}return;}
  if(R.reset){R.reset.t+=dt;stepTo(a,R.reset.x,R.reset.y,CFG.redDriveSpeed*dt);if(clean&&g.think>=CFG.redMinLook){R.reset=null;startWindup(false,TEXT.msg.redOpenLook);return;}
    if(dist(a,R.reset)<2||R.reset.t>=CFG.redResetTime){R.reset=null;R.stall=0;R.lastD=null;g.think=0;
      if(rp&&!low){R.looked=true;const c=g.rp&&g.rp.pc;if(!(c&&c.ask&&!c.arrived)&&redPlanRead(null)==='pass')return;R.side=redRedriveSide(a,beat,R.side||l);}}return;}   // plan: read from the perimeter, then pick the drive
  if(rp&&R.hold){if(clean&&g.think>=CFG.redMinLook){R.hold=0;startWindup(false,TEXT.msg.redOpenLook);return;}R.hold+=dt;const c=g.rp&&g.rp.pc;if(c&&c.ask&&!c.arrived&&R.hold<CFG.redAngleWait&&!low)return;R.hold=0;if(!low&&redPlanRead(null)==='pass')return;}   // holding for the asked angle, then read once
  const side=rp&&R.side?R.side:l,tgt=redDriveTo(side,beat);
  if(cutCheck(a,tgt,dt)){const c=g.p[g.control];g.pickedUp=true;g.cutT=0;g.cutHold=0;g.drill.cuts++;g.goFlash=0;g.cutFx={x:(a.x+c.x)/2,y:Math.min(a.y,c.y)-LAYOUT.cutFx.rise,t:CFG.cutFx};g.msg=TEXT.msg.redCutOff;renderHud();return;}
  stepTo(a,tgt.x,tgt.y,CFG.redDriveSpeed*dt);const d=dist(a,tgt);if(R.lastD!==null&&(R.lastD-d)<CFG.redStallSpeed*dt||d<4)R.stall+=dt;else R.stall=0;R.lastD=d;
  const cr=cornerRead();if(redCanPass()&&g.think>=CFG.attackTime&&dist(a,h)<CFG.attackRange&&cr.open){g.kicked=true;redPass(wi,TEXT.msg.redKick,false);return;}
  if(beat&&dist(a,h)<CFG.finishRange){startWindup(false,TEXT.msg.redBeat);return;}
  if(g.think<CFG.redMinLook)return;
  if(clean){startWindup(false,TEXT.msg.redOpenLook);return;}
  if(low){const s=redSwing(false,true);if(s!==null)redPass(s,TEXT.msg.redSwing);else startWindup(false,TEXT.msg.redLateClock);return;}
  if(rp&&!R.looked){R.looked=true;if(redPlanRead({x:tgt.x,y:tgt.y,speed:CFG.redDriveSpeed})==='pass')return;}   // catch look (scored along his drive)
  if(rp){const H=g.rp,c=H&&H.pc,ps=H&&H.ps,done=c&&c.arrived?c:ps&&dist(g.p[ps.i],ps)<2?ps:null;if(done&&R.seen!==done){R.seen=done;if(redPlanRead(null)==='pass')return;}}   // a teammate's action got there
  if(R.stall>=CFG.redStallTime||g.think>=CFG.redMaxLook){const L=dist(a,h)||1,k=(arc+CFG.redResetPad)/L,spot={x:clamp(h.x+(a.x-h.x)*k,BND.minX,BND.maxX),y:clamp(h.y+(a.y-h.y)*k,BND.minY,BND.maxY)},canReset=R.resets<CFG.redMaxResets;
    if(rp){R.stalled|=side<0?1:2;const r=redPlanRead(canReset?{...spot,speed:CFG.redDriveSpeed}:null);if(r==='pass')return;if(r==='angle'&&!canReset){R.hold=dt;R.stall=0;return;}}   // asked angle: back out with it, or hold for it
    else{const s=redSwing(false,false);if(s!==null){redPass(s,TEXT.msg.redSwing);return;}}
    if(canReset){R.resets++;R.reset={t:0,x:spot.x,y:spot.y};R.stall=0;g.msg=TEXT.msg.redReset;renderHud();return;}
    startWindup(false,TEXT.msg.redPullUp);}}
// Nail (existing sag, "nearest wing defender"): with CFG.redHelp, while the help rule sees a lane threat, the sagging defender is the one
// whose man is horizontally nearest the ball among the two off-ball Blues (the baseline rule picks the ball-side wing SLOT, which is the
// handler himself on a wing drive). Without a threat the baseline rule is unchanged (rebounds, outlets, quiet possessions).
function redNailSlot(){const a=g.p[g.carry];let best=-1,bd=1e9;for(let i=0;i<3;i++){if(i===g.carry||g.p[i].off)continue;const d=Math.abs(g.p[i].x-a.x)+dist(g.p[i],a)*1e-3;if(d<bd){bd=d;best=i;}}return best;}
// ---- Red help (CFG.redHelp). Blue ball only. Observable state only: positions and the handler's smoothed velocity (g.cv).
function redBeatenOnBall(){const a=g.p[g.carry],d=g.p[g.carry+3];if(!d||d.off)return true;const L=dist(a,h)||1,ux=(h.x-a.x)/L,uy=(h.y-a.y)/L,rx=d.x-a.x,ry=d.y-a.y,along=rx*ux+ry*uy,lat=Math.abs(rx*uy-ry*ux);
  return !(along>CFG.beatAlongMin&&along<L+CFG.beatAlongPad&&lat<CFG.beatLateral&&Math.hypot(rx,ry)<CFG.beatDist);}   // same test as onBallBeaten, Blue handler
function redHelpTick(dt){const a=g.p[g.carry],H=g.rh||(g.rh={helper:-1,arm:0,lost:0,cool:0,carry:g.carry,tx:0,ty:0});H.cool=Math.max(0,H.cool-dt);
  if(H.carry!==g.carry||g.flight&&g.flight.kind==='pass'){if(H.helper>=0)H.cool=CFG.redHelpCool;H.helper=-1;H.arm=0;H.lost=0;H.carry=g.carry;H.threat=false;return;}   // ball moved: everyone back to his man
  const L=dist(a,h)||1,ux=(h.x-a.x)/L,uy=(h.y-a.y)/L,v=g.cv||{x:0,y:0},toward=v.x*ux+v.y*uy,beaten=redBeatenOnBall(),gap=Math.min(CFG.redHelpGap,L*.5);
  const driving=toward>CFG.redHelpDrive,shooting=!!g.shot,parked=L<CFG.redHelpPaint;   // observable: driving at the rim, gathering a shot, or standing in the paint
  const threat=beaten&&L<CFG.redHelpRange&&(driving||shooting||parked);H.threat=threat;
  // time the defense has: ball to the help spot at his current pace; a shooter's gather can last until the auto-release; a parked handler redHelpHold
  const time=shooting?Math.max(0,CFG.shotAutoFire-g.shot.time):driving?Math.max(0,L-gap)/toward:CFG.redHelpHold;
  const spotFor=p=>{const t=driving?clamp((p.x-a.x)*ux+(p.y-a.y)*uy,gap,Math.max(gap,L-6)):gap;return {x:a.x+ux*t,y:a.y+uy*t};};
  if(H.helper>=0){if(threat)H.lost=0;else H.lost+=dt;if(H.lost>=CFG.redHelpLose){H.helper=-1;H.cool=CFG.redHelpCool;return;}const q=spotFor(g.p[H.helper]);H.tx=q.x;H.ty=q.y;return;}
  if(H.cool>0||g.pickedUp||!threat){H.arm=0;return;}H.arm+=dt;if(H.arm<CFG.redHelpReact)return;
  let best=-1,be=1e9;for(const j of [3,4,5]){if(j===g.carry+3||g.p[j].off||(CFG.gamePlans&&planStay(g.p[j-3])))continue;const p=g.p[j],e=Math.max(0,dist(p,spotFor(p))-CFG.redHelpNear)/CFG.denySpeed;   // close enough to contest = redHelpNear
    if(e<=time+CFG.redHelpSlack&&e<be){be=e;best=j;}}
  if(best<0){H.arm=0;return;}H.helper=best;H.lost=0;H.arm=0;const q=spotFor(g.p[best]);H.tx=q.x;H.ty=q.y;
}
