'use strict';
// ============================================================================================================================
// Pregame game plan (gameplay only; the picker UI belongs to the face-off screen). Contract shared with the UI:
//   { offense: 'space' | 'cut', defense: 'balanced' | 'no-threes' }   defaults { offense: 'space', defense: 'balanced' }
// UI seam:   setGamePlan(picks)  any time before Play (sanitized; unknown values fall back to the default for that side)
//            getGamePlan()       the current picks (a copy)
// Latch:     reset('game') (with CFG.gamePlans on) copies the sanitized picks into g.plan. That is the one match-start path (quick-play Play, Restart and
//            every circuit matchup's Play all call it). Nothing changes g.plan until the next reset('game'): not setGamePlan midgame,
//            not check balls (lineup), not possession changes. Effects run only when CFG.gamePlans is on (player-roles).
// Plans move AI teammates only; never the human-controlled player, never a pass, shot or pickup decision.
// ============================================================================================================================
const GAME_PLAN_DEFAULTS=Object.freeze({offense:'space',defense:'balanced'});
const GAME_PLAN_OPTIONS=Object.freeze({offense:['space','cut'],defense:['balanced','no-threes']});
function sanitizeGamePlan(x){const o=x&&typeof x==='object'?x:{};return {offense:GAME_PLAN_OPTIONS.offense.includes(o.offense)?o.offense:GAME_PLAN_DEFAULTS.offense,defense:GAME_PLAN_OPTIONS.defense.includes(o.defense)?o.defense:GAME_PLAN_DEFAULTS.defense};}
let gamePlanPicks={...GAME_PLAN_DEFAULTS};
function setGamePlan(x){gamePlanPicks=sanitizeGamePlan({...gamePlanPicks,...(x&&typeof x==='object'?x:{})});return {...gamePlanPicks};}
function getGamePlan(){return {...gamePlanPicks};}
function latchGamePlan(){g.plan=Object.freeze(sanitizeGamePlan(gamePlanPicks));}
const planOn=()=>CFG.gamePlans&&g.mode==='game'&&!!g.plan;
const planOff=k=>planOn()&&g.plan.offense===k,planDef=k=>planOn()&&g.plan.defense===k;

// ---- Space the Floor: while the handler draws help on a credible drive (beaten + driving at the rim, or a Red helper committed), ONE
// off-ball teammate lifts to a nearby spot past the arc chosen ONCE by a short look-ahead from real positions: he moves at planSpaceSpeed,
// his defender either follows his deny spot at denySpeed or (if he is the helper) keeps going to his help spot; score = how long the
// handler->spot lane stays clear of that defender (and every other Red where he stands). The other teammate keeps his spot.
// Ends when the drive stops drawing help (planSpaceLose), the ball moves or possession changes. No pass is made for the human.
function planSpacePick(a){const ids=[0,1,2].filter(k=>k!==g.carry&&!g.p[k].off),R=arc+CFG.planSpaceRingPad,dt=1/30,skip=CFG.laneSkip;let best=null,bs=-1e9;
  for(const m of ids){const other=ids.find(k=>k!==m),p=g.p[m],gd=g.p[m+3],helping=g.rh&&g.rh.helper===m+3;
    for(let k=0;k<=24;k++){const ang=Math.PI*k/24,s={x:h.x+Math.cos(ang)*R,y:h.y+Math.sin(ang)*R};if(s.x<BND.minX||s.x>BND.maxX||s.y>BND.maxY)continue;const len=dist(p,s);
      if(len>CFG.planSpaceReach||(other!==undefined&&dist(g.p[other],s)<CFG.planSpacing))continue;
      const c={x:p.x,y:p.y},q={x:gd.x,y:gd.y};let win=0;
      for(let t=0;t<CFG.planSpaceLook;t+=dt){stepTo(c,s.x,s.y,CFG.planSpaceSpeed*dt);if(helping)stepTo(q,g.rh.tx,g.rh.ty,CFG.denySpeed*dt);else{const d=dist(c,h)||1;stepTo(q,c.x+(h.x-c.x)*CFG.denyGap/d,c.y+(h.y-c.y)*CFG.denyGap/d,CFG.denySpeed*dt);}
        let lane=segDist(q,a,c,skip);for(let j=3;j<6;j++)if(j!==m+3&&!g.p[j].off)lane=Math.min(lane,segDist(g.p[j],a,c,skip));if(lane>=CFG.planSpaceLane)win+=dt;}
      const v=win-CFG.planSpaceDistCost*len/100;if(v>bs){bs=v;best={i:m,x:s.x,y:s.y,win};}}}
  return best&&best.win>0?best:null;}
function planSpaceTick(dt){const S=g.ps;if(g.possession!==0||g.flight){if(S&&g.possession!==0)g.ps=null;return;}const a=g.p[g.carry];
  if(S&&S.carry!==g.carry){g.ps=null;return;}
  const L=dist(a,h)||1,v=g.cv||{x:0,y:0},toward=(v.x*(h.x-a.x)+v.y*(h.y-a.y))/L;
  const threat=(g.rh&&g.rh.helper>=0)||(L<CFG.planSpaceRange&&toward>CFG.driveMinSpeed&&redBeatenOnBall());
  if(!threat){if(S){S.lost+=dt;if(S.lost>=CFG.planSpaceLose)g.ps=null;}return;}
  if(S){S.lost=0;return;}if(g.psDone===g.carry)return;   // one relocation per handler, chosen once (no back-and-forth)
  const pick=planSpacePick(a);g.psDone=g.carry;if(pick&&!(g.outlet&&g.outlet.i===pick.i))g.ps={i:pick.i,carry:g.carry,x:pick.x,y:pick.y,lost:0};}

// ---- Cut to the Rim: one read. An off-ball Blue AI teammate whose defender is NOT between him and the rim (trailing after a give-and-go,
// helping, sagging to the nail) cuts to a rim-front spot on his side, if the cutting lane is clear and the handler is not already there.
// The lane is re-read every frame: a Red stepping into it ends the cut (back to spacing). One cutter at a time, a cool-down per player.
function planCutSpot(i){const p=g.p[i],a=g.p[g.carry],side=Math.abs(p.x-h.x)<8?(a.x<h.x?1:-1):Math.sign(p.x-h.x);return {x:h.x+side*CFG.planCutDx,y:h.y+CFG.planCutDy};}
function planCutLaneOpen(from,to){for(let j=3;j<6;j++){const o=g.p[j];if(o.off)continue;if(segDist(o,from,to,0)<CFG.planCutLane&&((o.x-from.x)*(to.x-from.x)+(o.y-from.y)*(to.y-from.y))>0)return false;}return true;}
function planDefHome(i){const p=g.p[i],d=g.p[i+3],L=dist(p,h)||1,ux=(h.x-p.x)/L,uy=(h.y-p.y)/L,rx=d.x-p.x,ry=d.y-p.y;return rx*ux+ry*uy>=CFG.planCutBeat&&Math.abs(rx*uy-ry*ux)<=CFG.planCutWide;}   // defender between his man and the rim
// Second read (show): when the direct cut is denied (defender home), an off-ball teammate makes a short move along the arc to the spot whose
// handler->spot lane a look-ahead says stays clear the longest (his defender following his deny spot at denySpeed). If the lane gets
// covered on the way, he clears back to spacing. Attempts (cut or show) are one at a time, at least planAttemptGap apart, and only while
// the shot clock has room and the handler is settled outside the paint; either teammate can take the next read. At most
// planTriesPerCatch attempts per catch, cuts and shows together (a new catch starts fresh); a running attempt is never cut short by it.
function planShowPick(a){const ids=[0,1,2].filter(k=>k!==g.carry&&!g.p[k].off),cool=g.pcCool,R=arc+CFG.planSpaceRingPad,dt=1/30,skip=CFG.laneSkip;let best=null,bs=-1e9;
  for(const m of ids){if(cool[m]>0||(g.outlet&&g.outlet.i===m))continue;const other=ids.find(k=>k!==m),p=g.p[m],gd=g.p[m+3];
    for(let k=0;k<=24;k++){const ang=Math.PI*k/24,s={x:h.x+Math.cos(ang)*R,y:h.y+Math.sin(ang)*R};if(s.x<BND.minX||s.x>BND.maxX||s.y>BND.maxY)continue;const len=dist(p,s);
      if(len<CFG.planShowMin||len>CFG.planShowReach||dist(a,s)<CFG.planCutCrowd||(other!==undefined&&dist(g.p[other],s)<CFG.planSpacing))continue;
      const c={x:p.x,y:p.y},q={x:gd.x,y:gd.y};let win=0;
      const d0=dist(p,h)||1,hold={x:p.x+(h.x-p.x)*CFG.denyGap/d0,y:p.y+(h.y-p.y)*CFG.denyGap/d0};for(let t=0;t<CFG.planShowLook;t+=dt){stepTo(c,s.x,s.y,CFG.planShowSpeed*dt);const d=dist(c,h)||1;if(t<(CFG.redReactTime||0))stepTo(q,hold.x,hold.y,CFG.denySpeed*dt);else stepTo(q,c.x+(h.x-c.x)*CFG.denyGap/d,c.y+(h.y-c.y)*CFG.denyGap/d,CFG.denySpeed*dt);
        if(t<CFG.planShowFrom)continue;let lane=segDist(q,a,c,skip);for(let j=3;j<6;j++)if(j!==m+3&&!g.p[j].off)lane=Math.min(lane,segDist(g.p[j],a,c,skip));if(lane>=CFG.planShowLane)win+=dt;}
      const v=win-CFG.planSpaceDistCost*len/100;if(v>bs){bs=v;best={i:m,x:s.x,y:s.y,win};}}}
  return best&&best.win>=CFG.planShowMinWindow?best:null;}
const planShowLaneClear=(a,c,i)=>{for(let j=3;j<6;j++){const o=g.p[j];if(!o.off&&segDist(o,a,g.p[i],CFG.laneSkip)<CFG.planShowLane)return false;}return true;};
function planCutTick(dt){if(g.possession!==0){g.pc=null;g.pcCool=null;g.pcGap=0;g.pcHold=0;return;}if(g.flight)return;const cool=g.pcCool||(g.pcCool=[0,0,0]);for(let k=0;k<3;k++)cool[k]=Math.max(0,cool[k]-dt);
  if(g.pcCarry!==g.carry){g.pcCarry=g.carry;g.pcHold=0;g.pcTries=0;}else g.pcHold=(g.pcHold||0)+dt;g.pcGap=Math.max(0,(g.pcGap||0)-dt);
  const end=i=>{cool[i]=CFG.planCutCool;g.pcGap=CFG.planAttemptGap;g.pc=null;};
  const c=g.pc;if(c){if(c.i===g.carry||g.p[c.i].off){g.pc=null;return;}c.t+=dt;
    if(c.kind==='show'){if(c.t>=CFG.planShowCheck&&!planShowLaneClear(g.p[g.carry],c,c.i)){end(c.i);return;}   // covered: clear back to spacing
      if(c.arrived?c.t-c.arrivedAt>=CFG.planShowHold:c.t>=CFG.planCutTime)end(c.i);return;}
    if(!c.arrived&&!planCutLaneOpen(g.p[c.i],c)){end(c.i);return;}   // lane closed: fall back to spacing
    if(c.arrived?c.t-c.arrivedAt>=CFG.planCutHold:c.t>=CFG.planCutTime)end(c.i);return;}
  if(g.pcGap>0||(g.pcTries||0)>=CFG.planTriesPerCatch)return;const a=g.p[g.carry];let best=null,bd=1e9;   // one shared allowance for cuts and shows
  for(let i=0;i<3;i++){if(i===g.carry||g.p[i].off||cool[i]>0||(g.outlet&&g.outlet.i===i)||planDefHome(i))continue;const s=planCutSpot(i);
    if(dist(a,s)<CFG.planCutCrowd||!planCutLaneOpen(g.p[i],s))continue;const d=dist(g.p[i],s);if(d<bd){bd=d;best={i,x:s.x,y:s.y,t:0,arrived:false,kind:'cut'};}}
  if(best){g.pc=best;g.pcTries=(g.pcTries||0)+1;redReactStart(best.i);return;}
  // direct cut denied: a show, only with room on the clock, a settled handler outside the paint who is not driving, and the check pass made
  const L=dist(a,h)||1,v=g.cv||{x:0,y:0},toward=(v.x*(h.x-a.x)+v.y*(h.y-a.y))/L;
  if(g.passFirst||g.clock<CFG.planShowMinClock||g.pcHold<CFG.planReadDelay||L<CFG.planShowHandlerMin||toward>CFG.driveMinSpeed||g.shot||g.pickedUp)return;
  const sh=planShowPick(a);if(sh){g.pc={i:sh.i,x:sh.x,y:sh.y,t:0,arrived:false,kind:'show'};g.pcTries=(g.pcTries||0)+1;redReactStart(sh.i);}}
// Red reaction (CFG.redReactTime): when a Blue teammate starts a Cut move (cut or show) his Red keeps to the deny spot of where the
// man WAS for redReactTime, then tracks normally (denySpeed, as always). One beat per move; moves are already bounded per catch.
function redReactStart(i){if(!(CFG.redReactTime>0))return;const m=g.p[i],d=dist(m,h)||1;(g.rx||(g.rx=[]))[i+3]={t:CFG.redReactTime,x:m.x+(h.x-m.x)*CFG.denyGap/d,y:m.y+(h.y-m.y)*CFG.denyGap/d};}
// Target for a Blue off-ball AI teammate this frame (null = normal spacing). Outlet cut keeps priority (checked by the caller first).
function planOffTarget(i){if(planOff('space')&&g.ps&&g.ps.i===i)return {x:g.ps.x,y:g.ps.y,speed:CFG.planSpaceSpeed};
  if(planOff('cut')&&g.pc&&g.pc.i===i){const c=g.pc;if(!c.arrived&&dist(g.p[i],c)<1){c.arrived=true;c.arrivedAt=c.t;}return {x:c.x,y:c.y,speed:c.kind==='show'?CFG.planShowSpeed:CFG.planCutSpeed};}return null;}
function planTick(dt){if(!planOn())return;if(g.plan.offense==='space')planSpaceTick(dt);else if(g.ps)g.ps=null;if(g.plan.offense==='cut')planCutTick(dt);else if(g.pc)g.pc=null;}

// ---- No Threes (Blue AI defense): a Blue AI defender whose Red man is a perimeter shooter (at or beyond arc - planPerimPad) stays with
// him: tighter deny (planNoThreeGap), no weak-side help, no nail sag. The trade: less help at the rim and fewer bodies near the boards.
const planPerim=o=>dist(o,h)>=arc-CFG.planPerimPad;
const planStay=off=>planDef('no-threes')&&g.possession===1&&planPerim(off);
