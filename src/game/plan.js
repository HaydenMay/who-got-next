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
function latchGamePlan(){g.plan=Object.freeze(sanitizeGamePlan(gamePlanPicks));if(CFG.redPlans)g.redPlan=pickRedPlan();}
const planOn=()=>CFG.gamePlans&&g.mode==='game'&&!!g.plan;
const planOff=k=>planOn()&&g.plan.offense===k,planDef=k=>planOn()&&g.plan.defense===k;
// ---- Red's hidden plan (CFG.redPlans, with gamePlans). Same options as Blue's picker; locked once per matchup at the same latch
// (reset('game')), never shown in the UI. Roster-weighted draw: each option's weight = redPlanFloor + how far the team stat named in
// CFG.redPlanBias sits above redPlanPivot (per redPlanScale). Stats: Red's average 'three' / 'rebounding' / 'defense', or 'oppThree' =
// Blue's average three. planRandom is the draw (tests and the capture hook swap it); setRedPlanOverride(x) forces one (dev console only).
let planRandom=Math.random,redPlanOverride=null;
function setRedPlanOverride(x){redPlanOverride=x?sanitizeGamePlan(x):null;return redPlanOverride&&{...redPlanOverride};}
const redPlanOn=()=>CFG.redPlans===true&&planOn()&&!!g.redPlan;
const redPlanOff=k=>redPlanOn()&&g.redPlan.offense===k,redPlanDef=k=>redPlanOn()&&g.redPlan.defense===k;
function redPlanStat(k){const avg=(ids,r)=>ids.reduce((t,i)=>t+PR(i,r),0)/ids.length;return k==='oppThree'?avg([0,1,2],'three'):avg([3,4,5],k);}
// A Circuit place's opponent may lean these weights (hidden, bounded multipliers: circuitLean); Quick Game and The Park have none.
const circuitLean=(side,id)=>{const t=typeof circuitTendency==='function'?circuitTendency():null,v=t&&t[side]&&t[side][id];return Number.isFinite(v)?clamp(v,CFG.recLeanMin,CFG.recLeanMax):1;};
function redPlanWeights(side){return GAME_PLAN_OPTIONS[side].map(id=>({id,w:(CFG.redPlanFloor+Math.max(0,(redPlanStat(CFG.redPlanBias[id])-CFG.redPlanPivot)/CFG.redPlanScale))*circuitLean(side,id)}));}
function pickRedPlan(){if(redPlanOverride)return Object.freeze({...redPlanOverride});const out={};
  for(const side of ['offense','defense']){const ws=redPlanWeights(side),tot=ws.reduce((t,o)=>t+o.w,0);let r=planRandom()*tot;out[side]=ws[ws.length-1].id;for(const o of ws){if((r-=o.w)<0){out[side]=o.id;break;}}}
  return Object.freeze(out);}
// Team-generic helpers: the same action definitions run for Blue (team 0, state on g, unchanged) and Red (team 1, state on g.rp).
const planAtk=T=>[T*3,T*3+1,T*3+2],planDefIdx=T=>(1-T)*3,planDefOf=i=>i<3?i+3:i-3;

// ---- Space the Floor: while the handler draws help on a credible drive (beaten + driving at the rim, or a Red helper committed), ONE
// off-ball teammate lifts to a nearby spot past the arc chosen ONCE by a short look-ahead from real positions: he moves at planSpaceSpeed,
// his defender either follows his deny spot at denySpeed or (if he is the helper) keeps going to his help spot; score = how long the
// handler->spot lane stays clear of that defender (and every other Red where he stands). The other teammate keeps his spot.
// Ends when the drive stops drawing help (planSpaceLose), the ball moves or possession changes. No pass is made for the human.
function planSpacePick(a,T=0){const ids=planAtk(T).filter(k=>k!==g.carry&&!g.p[k].off),D=planDefIdx(T),R=arc+CFG.planSpaceRingPad,dt=1/30,skip=CFG.laneSkip;let best=null,bs=-1e9;
  for(const m of ids){const other=ids.find(k=>k!==m),p=g.p[m],gd=g.p[planDefOf(m)],helping=T===0&&g.rh&&g.rh.helper===m+3;
    for(let k=0;k<=24;k++){const ang=Math.PI*k/24,s={x:h.x+Math.cos(ang)*R,y:h.y+Math.sin(ang)*R};if(s.x<BND.minX||s.x>BND.maxX||s.y>BND.maxY)continue;const len=dist(p,s);
      if(len>CFG.planSpaceReach||(other!==undefined&&dist(g.p[other],s)<CFG.planSpacing))continue;
      const c={x:p.x,y:p.y},q={x:gd.x,y:gd.y};let win=0;
      for(let t=0;t<CFG.planSpaceLook;t+=dt){stepTo(c,s.x,s.y,CFG.planSpaceSpeed*dt);if(helping)stepTo(q,g.rh.tx,g.rh.ty,CFG.denySpeed*dt);else{const d=dist(c,h)||1;stepTo(q,c.x+(h.x-c.x)*CFG.denyGap/d,c.y+(h.y-c.y)*CFG.denyGap/d,CFG.denySpeed*dt);}
        let lane=segDist(q,a,c,skip);for(let j=D;j<D+3;j++)if(j!==planDefOf(m)&&!g.p[j].off)lane=Math.min(lane,segDist(g.p[j],a,c,skip));if(lane>=CFG.planSpaceLane)win+=dt;}
      const v=win-CFG.planSpaceDistCost*len/100;if(v>bs){bs=v;best={i:m,x:s.x,y:s.y,win};}}}
  return best&&best.win>0?best:null;}
function planSpaceTick(dt,T=0,H=g){const S=H.ps;if(g.possession!==T||g.flight){if(S&&g.possession!==T)H.ps=null;return;}const a=g.p[g.carry];
  if(S&&S.carry!==g.carry){H.ps=null;return;}
  const L=dist(a,h)||1,v=T===0?g.cv||{x:0,y:0}:H.v||{x:0,y:0},toward=(v.x*(h.x-a.x)+v.y*(h.y-a.y))/L;
  const threat=T===0?(g.rh&&g.rh.helper>=0)||(L<CFG.planSpaceRange&&toward>CFG.driveMinSpeed&&redBeatenOnBall()):L<CFG.planSpaceRange&&toward>CFG.driveMinSpeed&&onBallBeaten();
  if(!threat){if(S){S.lost+=dt;if(S.lost>=CFG.planSpaceLose)H.ps=null;}return;}
  if(S){S.lost=0;return;}if(H.psDone===g.carry)return;   // one relocation per handler, chosen once (no back-and-forth)
  const pick=planSpacePick(a,T);H.psDone=g.carry;if(pick&&!(T===0&&(g.outlet&&g.outlet.i===pick.i||trapMate(pick.i))))H.ps={i:pick.i,carry:g.carry,x:pick.x,y:pick.y,lost:0};}

// ---- Cut to the Rim: one read. An off-ball Blue AI teammate whose defender is NOT between him and the rim (trailing after a give-and-go,
// helping, sagging to the nail) cuts to a rim-front spot on his side, if the cutting lane is clear and the handler is not already there.
// The lane is re-read every frame: a Red stepping into it ends the cut (back to spacing). One cutter at a time, a cool-down per player.
// Speed + IQ, AI only: a cut starts once the handler has held the ball iqCutRead x iqReadCurve (a sharper cutter reads it sooner).
// Everyone else: no wait, as shipped.
const iqCutWait=i=>iqAI(i)?CFG.iqCutRead*iqRead(i):0;
function planCutSpot(i){const p=g.p[i],a=g.p[g.carry],side=Math.abs(p.x-h.x)<8?(a.x<h.x?1:-1):Math.sign(p.x-h.x);return {x:h.x+side*CFG.planCutDx,y:h.y+CFG.planCutDy};}
function planCutLaneOpen(from,to,T=0){const D=planDefIdx(T);for(let j=D;j<D+3;j++){const o=g.p[j];if(o.off)continue;if(segDist(o,from,to,0)<CFG.planCutLane&&((o.x-from.x)*(to.x-from.x)+(o.y-from.y)*(to.y-from.y))>0)return false;}return true;}
function planDefHome(i){const p=g.p[i],d=g.p[planDefOf(i)],L=dist(p,h)||1,ux=(h.x-p.x)/L,uy=(h.y-p.y)/L,rx=d.x-p.x,ry=d.y-p.y;return rx*ux+ry*uy>=CFG.planCutBeat&&Math.abs(rx*uy-ry*ux)<=CFG.planCutWide;}   // defender between his man and the rim
// Second read (show): when the direct cut is denied (defender home), an off-ball teammate makes a short move along the arc to the spot whose
// handler->spot lane a look-ahead says stays clear the longest (his defender following his deny spot at denySpeed). If the lane gets
// covered on the way, he clears back to spacing. Attempts (cut or show) are one at a time, at least planAttemptGap apart, and only while
// the shot clock has room and the handler is settled outside the paint; either teammate can take the next read. At most
// planTriesPerCatch attempts per catch, cuts and shows together (a new catch starts fresh); a running attempt is never cut short by it.
// T/H: team and state holder (Red: g.rp). mv: the handler's own path during the look-ahead ({x,y,speed}: Red backing out or driving),
// so the lane is scored from where the ball will be. only: candidate teammates (Red: the blocked receivers first).
// all=true: each teammate's own best qualifying spot, as a list (the selector chooses among them); default: the single best, as before.
function planShowPick(a,T=0,H=g,mv=null,only=null,all=false){const ids=planAtk(T).filter(k=>k!==g.carry&&!g.p[k].off),D=planDefIdx(T),cool=H.pcCool,R=arc+CFG.planSpaceRingPad,dt=1/30,skip=CFG.laneSkip;let best=null,bs=-1e9;const each=[];
  for(const m of ids){if(cool[m%3]>0||(T===0&&(g.outlet&&g.outlet.i===m||trapMate(m)))||(only&&!only.includes(m)))continue;const other=ids.find(k=>k!==m),p=g.p[m],gd=g.p[planDefOf(m)];let mb=null,ms=-1e9;
    for(let k=0;k<=24;k++){const ang=Math.PI*k/24,s={x:h.x+Math.cos(ang)*R,y:h.y+Math.sin(ang)*R};if(s.x<BND.minX||s.x>BND.maxX||s.y>BND.maxY)continue;const len=dist(p,s);
      if(len<CFG.planShowMin||len>CFG.planShowReach||dist(a,s)<CFG.planCutCrowd||(other!==undefined&&dist(g.p[other],s)<CFG.planSpacing))continue;
      const c={x:p.x,y:p.y},q={x:gd.x,y:gd.y},b={x:a.x,y:a.y};let win=0;const react=T===0?CFG.redReactTime||0:0;   // the reaction beat is Red's (on Blue moves) only
      const d0=dist(p,h)||1,hold={x:p.x+(h.x-p.x)*CFG.denyGap/d0,y:p.y+(h.y-p.y)*CFG.denyGap/d0};for(let t=0;t<CFG.planShowLook;t+=dt){stepTo(c,s.x,s.y,CFG.planShowSpeed*dt);if(mv)stepTo(b,mv.x,mv.y,mv.speed*dt);const d=dist(c,h)||1;if(t<react)stepTo(q,hold.x,hold.y,CFG.denySpeed*dt);else stepTo(q,c.x+(h.x-c.x)*CFG.denyGap/d,c.y+(h.y-c.y)*CFG.denyGap/d,CFG.denySpeed*dt);
        if(t<CFG.planShowFrom)continue;let lane=segDist(q,b,c,skip);for(let j=D;j<D+3;j++)if(j!==planDefOf(m)&&!g.p[j].off)lane=Math.min(lane,segDist(g.p[j],b,c,skip));if(lane>=CFG.planShowLane)win+=dt;}
      const v=win-CFG.planSpaceDistCost*len/100;if(v>bs){bs=v;best={i:m,x:s.x,y:s.y,win};}if(v>ms){ms=v;mb={i:m,x:s.x,y:s.y,win};}}
    if(mb&&mb.win>=CFG.planShowMinWindow)each.push(mb);}
  if(all)return each;return best&&best.win>=CFG.planShowMinWindow?best:null;}
const planShowLaneClear=(a,c,i,T=0)=>{const D=planDefIdx(T);for(let j=D;j<D+3;j++){const o=g.p[j];if(!o.off&&segDist(o,a,g.p[i],CFG.laneSkip)<CFG.planShowLane)return false;}return true;};
// start=false (Red on a Space plan): keep a running action (a handler-asked show) going and ending, start nothing new.
function planCutTick(dt,T=0,H=g,start=true){if(g.possession!==T){H.pc=null;H.pcCool=null;H.pcGap=0;H.pcHold=0;return;}if(g.flight)return;const cool=H.pcCool||(H.pcCool=[0,0,0]);for(let k=0;k<3;k++)cool[k]=Math.max(0,cool[k]-dt);
  if(H.pcCarry!==g.carry){H.pcCarry=g.carry;H.pcHold=0;H.pcTries=0;}else H.pcHold=(H.pcHold||0)+dt;H.pcGap=Math.max(0,(H.pcGap||0)-dt);
  const end=i=>{cool[i%3]=CFG.planCutCool;H.pcGap=CFG.planAttemptGap;H.pc=null;};
  const c=H.pc;if(c){if(c.i===g.carry||g.p[c.i].off){H.pc=null;return;}c.t+=dt;
    if(c.kind==='show'){if(c.t>=CFG.planShowCheck&&!planShowLaneClear(g.p[g.carry],c,c.i,T)){end(c.i);return;}   // covered: clear back to spacing
      if(c.arrived?c.t-c.arrivedAt>=CFG.planShowHold:c.t>=CFG.planCutTime)end(c.i);return;}
    if(!c.arrived&&!planCutLaneOpen(g.p[c.i],c,T)){end(c.i);return;}   // lane closed: fall back to spacing
    if(c.arrived?c.t-c.arrivedAt>=CFG.planCutHold:c.t>=CFG.planCutTime)end(c.i);return;}
  if(!start||H.pcGap>0||(H.pcTries||0)>=CFG.planTriesPerCatch)return;const a=g.p[g.carry];let best=null,bd=1e9;   // one shared allowance for cuts and shows
  if(T===1&&decOn()){planCutDecide(T,H,a,cool);return;}   // Red with the selector: same gates, chosen by decSelect
  for(const i of planAtk(T)){if(i===g.carry||g.p[i].off||cool[i%3]>0||(T===0&&(g.outlet&&g.outlet.i===i||trapMate(i)))||planDefHome(i)||H.pcHold<iqCutWait(i))continue;const s=planCutSpot(i);
    if(dist(a,s)<CFG.planCutCrowd||!planCutLaneOpen(g.p[i],s,T))continue;const d=dist(g.p[i],s);if(d<bd){bd=d;best={i,x:s.x,y:s.y,t:0,arrived:false,kind:'cut'};}}
  if(best){H.pc=best;H.pcTries=(H.pcTries||0)+1;if(T===0)redReactStart(best.i);return;}
  // direct cut denied: a show, only with room on the clock, a settled handler outside the paint who is not driving, and the check pass made
  const L=dist(a,h)||1,v=T===0?g.cv||{x:0,y:0}:H.v||{x:0,y:0},toward=(v.x*(h.x-a.x)+v.y*(h.y-a.y))/L;
  if(g.passFirst||g.clock<CFG.planShowMinClock||H.pcHold<CFG.planReadDelay||L<CFG.planShowHandlerMin||toward>CFG.driveMinSpeed||(T===0?g.shot:g.windup)||g.pickedUp)return;
  const sh=planShowPick(a,T,H);if(sh){H.pc={i:sh.i,x:sh.x,y:sh.y,t:0,arrived:false,kind:'show'};H.pcTries=(H.pcTries||0)+1;if(T===0)redReactStart(sh.i);}}
// Red reaction (CFG.redReactTime): when a Blue teammate starts a Cut move (cut or show) his Red keeps to the deny spot of where the
// man WAS for redReactTime, then tracks normally (denySpeed, as always). One beat per move; moves are already bounded per catch.
function redReactStart(i){if(!(CFG.redReactTime>0))return;const m=g.p[i],d=dist(m,h)||1;(g.rx||(g.rx=[]))[i+3]={t:CFG.redReactTime,x:m.x+(h.x-m.x)*CFG.denyGap/d,y:m.y+(h.y-m.y)*CFG.denyGap/d};}
// Target for a Blue off-ball AI teammate this frame (null = normal spacing). Outlet cut keeps priority (checked by the caller first).
function planOffTarget(i){if(i>=3)return redPlanOffTarget(i);if(g.scr){const t=OFFBALL_POOL.screen.target(i,g);if(t)return t;}if(planOff('space')&&g.ps&&g.ps.i===i)return {x:g.ps.x,y:g.ps.y,speed:CFG.planSpaceSpeed};
  if(planOff('cut')&&g.pc&&g.pc.i===i){const c=g.pc;if(!c.arrived&&dist(g.p[i],c)<1){c.arrived=true;c.arrivedAt=c.t;}return {x:c.x,y:c.y,speed:c.kind==='show'?CFG.planShowSpeed:CFG.planCutSpeed};}return null;}
function redPlanOffTarget(i){const H=g.rp;if(!redPlanOn()||!H)return null;if(H.scr){const t=OFFBALL_POOL.screen.target(i,H);if(t)return t;}if(H.ps&&H.ps.i===i)return {x:H.ps.x,y:H.ps.y,speed:CFG.planSpaceSpeed};
  if(H.pc&&H.pc.i===i){const c=H.pc;if(!c.arrived&&dist(g.p[i],c)<1){c.arrived=true;c.arrivedAt=c.t;}return {x:c.x,y:c.y,speed:c.kind==='show'?CFG.planShowSpeed:CFG.planCutSpeed};}return null;}
function planTick(dt){if(!planOn())return;if(previewScreen()||g.scr)poolTick(dt,0,g);if(g.plan.offense==='space')planSpaceTick(dt);else if(g.ps)g.ps=null;if(g.plan.offense==='cut')planCutTick(dt,0,g,!g.scr);else if(g.pc)g.pc=null;if(redPlanOn())redPlanTick(dt);}
// Red ball: the same actions on Red's own state (g.rp). Space: the lift on a drive that beats its man. Cut: direct cut, else a show.
// Either plan: a show the handler asks for when his best pass is blocked (redPlanAngle), kept going and ended by the same rules.
// Red Cut plan through the selector (CFG.redDecide). Legality = the existing gates; cut if any cut is legal, a show only when every cut is
// denied (with the existing show gates). Value = the mover's read at his spot (decSpot) minus decCutCost; shooting pulls only a show spot at
// jumper range (never a rim cut). One keyed 'plan' draw only when an action actually starts; then the existing movement and end rules.
// In normal starts only one mover has been legal at a time (shared plumbing, not a second randomized play).
function planCutDecide(T,H,a,cool){const cuts=[];
  for(const i of planAtk(T)){if(i===g.carry||g.p[i].off||cool[i%3]>0||planDefHome(i)||H.pcHold<iqCutWait(i))continue;const s=planCutSpot(i);if(dist(a,s)<CFG.planCutCrowd||!planCutLaneOpen(g.p[i],s,T))continue;
    const r=decSpot(T,i,s);cuts.push({key:'cut'+i,i,x:s.x,y:s.y,kind:'cut',v:r.v-CFG.decCutCost,pull:null});}   // rim cut: no rating stands in for finishing
  let cands=cuts,ev='cut';
  if(!cands.length){const L=dist(a,h)||1,v=H.v||{x:0,y:0},toward=(v.x*(h.x-a.x)+v.y*(h.y-a.y))/L;
    if(g.passFirst||g.clock<CFG.planShowMinClock||H.pcHold<CFG.planReadDelay||L<CFG.planShowHandlerMin||toward>CFG.driveMinSpeed||g.windup||g.pickedUp)return;
    cands=planShowPick(a,T,H,null,null,true).map(s=>{const r=decSpot(T,s.i,s);return {key:'show'+s.i,i:s.i,x:s.x,y:s.y,kind:'show',v:r.v-CFG.decCutCost,pull:r.clean&&dist(s,h)>=CFG.decJumperMin?{kind:'receive',i:s.i}:null};});ev='show';}
  if(!cands.length)return;const idx=++decCount.plan,res=decSelect(cands,'plan',idx),x=res.pick;decLog(H.dlog||(H.dlog=[]),'plan',ev,g.carry,res,idx);
  H.pc={i:x.i,x:x.x,y:x.y,t:0,arrived:false,kind:x.kind};H.pcTries=(H.pcTries||0)+1;}
function redPlanTick(dt){if(g.possession!==1||g.mustClear||g.passFirst){if(g.rp&&g.possession!==1)g.rp=null;return;}const H=g.rp||(g.rp={}),a=g.p[g.carry];
  if(!g.flight&&H.aPrev&&H.vCarry===g.carry&&dt>0){const k=Math.min(1,dt*CFG.handlerVelSmooth);H.v=H.v||{x:0,y:0};H.v.x+=((a.x-H.aPrev.x)/dt-H.v.x)*k;H.v.y+=((a.y-H.aPrev.y)/dt-H.v.y)*k;}else if(H.vCarry!==g.carry)H.v={x:0,y:0};
  H.aPrev={x:a.x,y:a.y};H.vCarry=g.carry;
  if(previewScreen()||H.scr)poolTick(dt,1,H);   // the same tagged pool, Red's hidden plan
  if(g.redPlan.offense==='space')planSpaceTick(dt,1,H);else H.ps=null;planCutTick(dt,1,H,g.redPlan.offense==='cut'&&!H.scr);}
// Handler asks for a new angle: one show (cut-plan allowance not used) by a blocked receiver first, else the other teammate, scored
// from where the ball will be (mv). False when an action is already running or no spot keeps a lane clear long enough.
function redPlanAngle(blocked,mv){const H=g.rp;if(!redPlanOn()||!H||H.pc||H.ps||H.scr)return false;const a=g.p[g.carry];H.pcCool=H.pcCool||[0,0,0];
  const sh=planShowPick(a,1,H,mv,blocked)||planShowPick(a,1,H,mv);if(!sh)return false;H.pc={i:sh.i,x:sh.x,y:sh.y,t:0,arrived:false,kind:'show',ask:true};return true;}

// ---- No Threes (Blue AI defense): a Blue AI defender whose Red man is a perimeter shooter (at or beyond arc - planPerimPad) stays with
// him: tighter deny (planNoThreeGap), no weak-side help, no nail sag. The trade: less help at the rim and fewer bodies near the boards.
const planPerim=o=>dist(o,h)>=arc-CFG.planPerimPad;
const planStay=off=>g.possession===1?planDef('no-threes')&&planPerim(off):redPlanDef('no-threes')&&planPerim(off);   // Red: the same rule on Red's hidden plan

// ---- Off-ball play pool. Named entries carry explicit plan tags; a team whose selected offense plan (Blue g.plan, Red's hidden g.redPlan)
// matches a tag may use the entry (eligible, never mandatory). One keyed 'pool' draw per team and possession picks among viable entries and
// none. Team-generic: T = the team with the ball, H = its state holder (Blue g, Red g.rp). Aim preview only (previewScreen).
// screen (tags space + cut): an AI teammate (S) reaches a legal spot on the trailing defender's route and PLANTS (scrPlantTime); the other
// (C) then takes a read: Space prefers a wing pop, Cut to the Rim a tight curl toward the basket (scrPrefBonus). Only legal, credible routes
// are scored (bounds, reach, lane, the cutter's path clear of the screener and of his defender, his defender not there first). If the read is
// covered: one other credible angle, else back to ordinary spacing. Never touches the human; Red's own decisions may read the open man.
const previewScreen=()=>typeof aimPassOn!=='undefined'&&aimPassOn&&CFG.screenPlay===true;
const planOffense=T=>T===0?(planOn()?g.plan.offense:null):(redPlanOn()?g.redPlan.offense:null);
const poolMatches=(e,tag)=>!!tag&&e.tags.includes(tag);
const SCR_PREF=Object.freeze({space:'pop',cut:'curl'});
// Candidate reads for cutter c. Pops: an angle on the ring or at his own depth. Curls: around the screen DOWN THE LANE to a waypoint w at
// scrCurlR from the rim, then out to a catch angle on the ring (a set on-ball defender always covers a catch at the rim itself: no lob).
function scrSpots(c){const R0=arc+CFG.planSpaceRingPad,out=[],on=p=>p.x>=BND.minX&&p.x<=BND.maxX&&p.y<=BND.maxY,at=(R,k)=>({x:h.x+Math.cos(Math.PI*k/24)*R,y:h.y+Math.sin(Math.PI*k/24)*R});
  for(const R of [R0,Math.max(R0,dist(c,h))])for(let k=0;k<=24;k++){const P={...at(R,k),kind:'pop'};if(on(P))out.push(P);}
  for(let kw=0;kw<=24;kw+=2){const w=at(CFG.scrCurlR,kw);if(!on(w))continue;const ux=w.x-c.x,uy=w.y-c.y,ul=Math.hypot(ux,uy)||1;
    for(let k=0;k<=24;k+=2){const P=at(R0,k);if(!on(P))continue;const vx=P.x-w.x,vy=P.y-w.y,vl=Math.hypot(vx,vy)||1;if((ux*vx+uy*vy)/(ul*vl)<CFG.scrCurlTurn)continue;   // keeps going through, no U-turn
      out.push({...P,kind:'curl',w});}}
  return out;}
const scrPathLen=(c,P)=>P.w?dist(c,P.w)+dist(P.w,P):dist(c,P);
const scrDeny=P=>{const L=dist(P,h)||1;return {x:P.x+(h.x-P.x)*CFG.denyGap/L,y:P.y+(h.y-P.y)*CFG.denyGap/L};};
// a credible read for cutter C toward P (screen at X): reachable, spaced, path clear of the screener and of his defender, lane clear of the
// other defenders, and his defender (with the screen's detour while it is in his way) not at the deny spot first. Returns a score or null.
// The ball handler's own defender is judged where he will be when the cut starts (ahead s): stepping toward his on-ball spot at his on-ball
// speed (a closeout in progress finishes; nobody is assumed out of position). Planning only; the live coverage check uses real positions.
function scrOnBallAhead(T,ahead){const a=g.p[g.carry],di=planDefOf(g.carry),q=g.p[di],d=dist(h,a)||1,spot={x:a.x+(h.x-a.x)*CFG.onBallGap/d,y:a.y+(h.y-a.y)*CFG.onBallGap/d};
  const r=Math.min(dist(q,spot),CFG.onBallSpeed*defSpeed(di)*ahead),L=dist(q,spot)||1;return {di,x:q.x+(spot.x-q.x)*r/L,y:q.y+(spot.y-q.y)*r/L};}
function scrRead(T,C,di,X,P,pref,ahead=0,dcAt=null){const a=g.p[g.carry],c=g.p[C],dc=dcAt||g.p[di],cl=scrPathLen(c,P);
  if(cl>(P.w?CFG.scrCurlReach:CFG.scrCutReach)||dist(c,P)<CFG.bodyRadius*2||dist(P,a)<CFG.planSpacing||dist(X,P)<CFG.planSpacing*.6)return null;
  const legs=P.w?[[c,P.w],[P.w,P]]:[[c,P]];if(legs.some(([u,v])=>segDist(X,u,v,0)<CFG.scrBody))return null;   // every leg clears the screener
  if(P.kind==='pop'){const dd=dist(dc,c)||1,l=dist(c,P);if(((P.x-c.x)*(dc.x-c.x)+(P.y-c.y)*(dc.y-c.y))/(l*dd)>CFG.scrAwayDot)return null;}   // a pop leaves his defender
  else{if(legs.some(([u,v])=>segDist(dc,u,v,0)<CFG.scrBody))return null;if(g.p.some((o,j)=>j!==C&&!o.off&&dist(o,P.w)<CFG.bodyRadius))return null;}   // a curl goes around the screen, never through his defender or a body
  if(g.p.some((o,j)=>j!==C&&!o.off&&dist(o,P)<CFG.bodyRadius))return null;
  const Tt=scrDeny(P),td=dist(dc,Tt);if((td+(segDist(X,dc,Tt,0)<CFG.scrBody?CFG.scrDetour:0))/CFG.denySpeed-cl/CFG.scrCutSpeed<CFG.scrEdgeTime)return null;
  const ob=scrOnBallAhead(T,ahead);let lane=1e9;for(let j=planDefIdx(T);j<planDefIdx(T)+3;j++)if(j!==di&&!g.p[j].off)lane=Math.min(lane,segDist(g.p[j],a,P,CFG.laneSkip),j===ob.di?segDist(ob,a,P,CFG.laneSkip):1e9);
  if(lane<CFG.planSpaceLane)return null;
  // score: lane, nearness of the catch angle (straight distance: a curl is not penalised for going down the lane), the plan's preference
  return Math.min(lane,80)/100-dist(c,P)/200+(P.kind===pref?CFG.scrPrefBonus:0);}
// The cutter holds through the set and plant, so his defender settles where his man-defense puts him (offBallSpot, when the cushion is on):
// the screen spot and the race are planned from there, not from a passing moment. The live checks still use real positions.
const scrDefAt=(C,di)=>CFG.offBallCushion&&typeof offBallSpot==='function'&&!(CFG.gamePlans&&planStay(g.p[C]))?offBallSpot(g.p[C],C):g.p[di];
function screenPlan(T,H){const tag=planOffense(T),pref=SCR_PREF[tag],ids=planAtk(T).filter(k=>k!==g.carry&&!g.p[k].off),B=CFG.bodyRadius,SB=CFG.scrBody;let best=null,bs=-1e9;
  for(const S of ids)for(const C of ids){if(S===C)continue;const s=g.p[S],c=g.p[C],di=planDefOf(C),dc=scrDefAt(C,di);
    for(const P of scrSpots(c)){const Tt=scrDeny(P),td=dist(dc,Tt)||1;if(td<CFG.scrGap+SB)continue;   // the screen sits on the near part of his route
      const X={x:dc.x+(Tt.x-dc.x)*CFG.scrGap/td,y:dc.y+(Tt.y-dc.y)*CFG.scrGap/td};
      if(X.x<BND.minX||X.x>BND.maxX||X.y<BND.minY||X.y>BND.maxY||dist(s,X)>CFG.scrReach)continue;
      if(g.p.some((o,j)=>j!==S&&j!==di&&!o.off&&dist(o,X)<B*2))continue;   // legal: no one standing there
      // ahead: the cut starts after the set and the plant
      const r=scrRead(T,C,di,X,P,pref,dist(s,X)/CFG.scrSpeed+CFG.scrPlantTime,dc);if(r===null)continue;const v=r-dist(s,X)/200;if(v>bs){bs=v;best={S,C,d:di,x:X.x,y:X.y,px:P.x,py:P.y,kind:P.kind,w:P.w||null,tag};}}}
  return best;}
// covered read: one other credible angle for the same planted screen, else null
function screenAlt(T,c){const X={x:c.x,y:c.y},pref=SCR_PREF[c.tag];let best=null,bs=-1e9;
  for(const P of scrSpots(g.p[c.C])){if(Math.hypot(P.x-c.px,P.y-c.py)<=20&&P.kind===c.kind)continue;const r=scrRead(T,c.C,c.d,X,P,pref);if(r!==null&&r>bs){bs=r;best=P;}}return best;}
const OFFBALL_POOL=Object.freeze({
  screen:{tags:Object.freeze(['space','cut']),weight:T=>CFG.scrWeight*(T===1?circuitLean('pool','screen'):1),
    eligible:(T,H)=>previewScreen()&&poolMatches(OFFBALL_POOL.screen,planOffense(T))&&g.possession===T&&!g.passFirst&&!g.mustClear&&!g.pickedUp&&!g.shot&&!g.windup&&!H.ps&&!H.pc&&g.clock>=CFG.scrMinClock
      &&(T===0?g.control===g.carry&&!g.outlet&&!(g.trap&&g.trap.show):true),
    plan:screenPlan,
    start:(T,H,p)=>{H.scr={...p,carry:g.carry,phase:'set',t:0,len:scrPathLen(g.p[p.C],{x:p.px,y:p.py,w:p.w})};},
    tick:screenTick,
    target:(i,H)=>{const c=H.scr;if(!c)return null;if(i===c.S)return {x:c.x,y:c.y,speed:CFG.scrSpeed};if(i===c.C&&c.phase==='cut')return c.w&&!c.wDone?{x:c.w.x,y:c.w.y,speed:CFG.scrCutSpeed}:{x:c.px,y:c.py,speed:CFG.scrCutSpeed};return null;}},
});
function screenEnd(H,why){H.scrLast={...H.scr,why};if(H.scr.phase!=='set')H.scrTail={S:H.scr.S,d:H.scr.d,t:CFG.scrTail};H.scr=null;}   // tail: the same pair keeps the bounded route a moment longer (no walking through as both reset)
function screenTick(dt,T,H){const c=H.scr;if(!c)return;
  if(g.possession!==T)return screenEnd(H,'turnover');if(g.flight||g.shot)return screenEnd(H,g.flight&&g.flight.kind==='pass'?'pass':'shot');
  if(g.carry!==c.carry||g.carry===c.S||g.carry===c.C)return screenEnd(H,'handler');if(g.outlet||(g.trap&&g.trap.show)||H.ps||H.pc||g.pickedUp)return screenEnd(H,'urgent');
  c.t+=dt;const s=g.p[c.S],cu=g.p[c.C],dc=g.p[c.d],P={x:c.px,y:c.py};
  // covered: his defender would reach his deny spot at the angle before the cutter gets there (the screen's detour counts only while it is in his way)
  const Tt=scrDeny(P),a=g.p[g.carry],laneShut=()=>{for(let j=planDefIdx(T);j<planDefIdx(T)+3;j++)if(!g.p[j].off&&(j!==c.d||dist(cu,P)<CFG.scrBody)&&segDist(g.p[j],a,P,CFG.laneSkip)<CFG.planSpaceLane)return true;return false;},   // his own man counts once he is at the angle
    left=()=>c.w&&!c.wDone?dist(cu,c.w)+dist(c.w,P):dist(cu,P),
    covered=()=>laneShut()||(dist(dc,Tt)+(segDist(s,dc,Tt,0)<CFG.scrBody?CFG.scrDetour:0))/CFG.denySpeed<left()/CFG.scrCutSpeed-CFG.scrCoverSlack;   // the race is to the catch angle, along the route left   // or the lane to the angle is shut (any defender)
  const reread=()=>{const A=c.alt?null:screenAlt(T,c);if(!A)return screenEnd(H,'covered');c.px=A.x;c.py=A.y;c.kind=A.kind;c.w=A.w||null;c.len=scrPathLen(cu,A);c.wDone=false;c.alt=true;c.phase='cut';c.t=0;c.arrived=false;};
  if(c.phase==='set'){if(dist(s,c)<1){c.phase='plant';c.t=0;}else if(c.t>CFG.scrSetTime)screenEnd(H,'no plant');return;}
  if(c.phase==='plant'){if(c.t<CFG.scrPlantTime)return;if(covered())return reread();c.phase='cut';c.t=0;return;}
  if(c.w&&!c.wDone&&dist(cu,c.w)<6)c.wDone=true;   // down the lane: now out to the catch angle
  if(!c.arrived&&covered())return reread();
  if(!c.arrived&&dist(cu,P)<1){c.arrived=true;c.at=c.t;}if(c.t>Math.max(CFG.scrCutTime,c.len/CFG.scrCutSpeed+CFG.scrHold)||(c.arrived&&c.t>c.at+CFG.scrHold))screenEnd(H,'done');}   // a longer route gets the time to run it
// One decision per possession (keyed by g.turn): wait until an entry is eligible with a viable plan, then one 'pool' draw among those and none.
function poolTick(dt,T=0,H=g){if(H.scrTail){H.scrTail.t-=dt;if(H.scrTail.t<=0||g.possession!==T)H.scrTail=null;}if(H.scr)return OFFBALL_POOL.screen.tick(dt,T,H);if(g.possession!==T||g.flight||H.poolTurn===g.turn)return;
  const opts=[];for(const [id,e] of Object.entries(OFFBALL_POOL)){if(!e.eligible(T,H))continue;const p=e.plan(T,H);if(p)opts.push({id,e,p,w:e.weight(T)});}
  if(!opts.length)return;H.poolTurn=g.turn;const all=[...opts,{id:'none',w:CFG.scrNoneWeight*(T===1?circuitLean('pool','none'):1)}],tot=all.reduce((t,o)=>t+o.w,0),u=decDraw('pool',++decCount.pool);
  let acc=0,pick=all[all.length-1];for(const o of all){acc+=o.w/tot;if(u<acc){pick=o;break;}}H.poolPick={turn:g.turn,id:pick.id,u};if(pick.e)pick.e.start(T,H,pick.p);}
// Trailing defender only: if his step this frame would pass through the planted screener, the same-length step goes around him instead.
const scrH=()=>g.possession===0?g:g.rp;   // the screen state of the team with the ball
function screenRoute(di,def,prev){const H=scrH();if(!H)return;const c=H.scr&&H.scr.phase!=='set'?H.scr:H.scrTail;if(!c||c.d!==di)return;const s=g.p[c.S],R=CFG.scrBody,mx=def.x-prev.x,my=def.y-prev.y,len=Math.hypot(mx,my);
  if(!len||segDist(s,prev,def,0)>=R)return;const vx=prev.x-s.x,vy=prev.y-s.y,d=Math.hypot(vx,vy)||1,th=Math.atan2(vy,vx);
  if(d-R<len){const rr=Math.max(d,R),ts=(-Math.sin(th)*mx+Math.cos(th)*my)>=0?1:-1,de=ts*len/rr;   // at the body: an arc (chord <= his step), never inside
    def.x=s.x+Math.cos(th+de)*rr;def.y=s.y+Math.sin(th+de)*rr;}
  else{const al=Math.acos(R/d),pick=[th+al,th-al].map(t=>({x:s.x+Math.cos(t)*R,y:s.y+Math.sin(t)*R})).sort((p,q)=>((q.x-prev.x)*mx+(q.y-prev.y)*my)/(Math.hypot(q.x-prev.x,q.y-prev.y)||1)-((p.x-prev.x)*mx+(p.y-prev.y)*my)/(Math.hypot(p.x-prev.x,p.y-prev.y)||1))[0];
    def.x=prev.x;def.y=prev.y;stepTo(def,pick.x,pick.y,len);}   // toward the tangent point on the side he was heading: a straight line that never enters
  if(c===H.scr)c.routed=(c.routed||0)+1;}
