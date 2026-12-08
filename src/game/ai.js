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
function startWindup(corner,msg){g.windup={t:0,need:corner?CFG.cornerWindup:CFG.shotWindup,corner};g.msg=msg;renderHud();}
function aiRelease(){const corner=g.windup.corner;g.windup=null;let p=g.p[g.carry],q=windowFor(p);const rd=aiShotRead(g.carry),open=rd.open,inRange=rd.inRange,make=open&&inRange,air=g.mode!=='drill'&&CFG.airballs&&!make&&q.range>rd.makeRange+CFG.airballRangePad;
g.flight={kind:'shot',x:p.x,y:p.y,ox:p.x,oy:p.y,elapsed:0,duration:CFG.shotFlightTime,make,why:air?TEXT.why.airballRed:!inRange?TEXT.why.tooFar:corner?TEXT.why.closedOut:TEXT.why.contested,points:q.range>=arc?CFG.pointsOutside:CFG.pointsInside,open,tag:corner&&make?TEXT.msg.openCornerTag:''};classifyMiss(g.flight,air);g.msg=open?TEXT.msg.redShootsOpen:TEXT.msg.redShootsContested;renderHud();}
