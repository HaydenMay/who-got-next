'use strict';
// Match flow: new game, lineups, checks, dead balls, live changes of possession, passes, teammate picks.
function fresh(mode='game'){if(typeof clearFake==='function')clearFake();ptr=null;taps.clear();hideStick();Object.assign(g,{mode,deadTurn:0,drill:{stops:0,buckets:0,cuts:0},score:[0,0],active:false,win:false,msg:TEXT.msg.intro(), possession:0, carry:0, control:0,target:null,flight:null,shot:null,turn:0,wait:0,ready:0,goFlash:0,clock:CFG.shotClock,think:0,boost:null,canBurst:0,stick:null,windup:null,mustClear:false,kicked:false,pressureDone:false,pickedUp:false,cutHold:0,cutT:0,cutFx:null,cPrev:null});if(typeof matchLedger==='function')LED=matchLedger();delete g.poolTurn;delete g.poolPick;delete g.scrLast;lineup(mode==='drill'?1:0);renderHud();}
function lineup(team){if(typeof clearFake==='function')clearFake();g.recov=null;if(g.scr)g.scr=null;if(g.scrTail)g.scrTail=null;if(g.catchRamp)g.catchRamp=null;if(g.trap)g.trap=null;if(g.rp)g.rp=null;if(g.rx)g.rx=null;if(g.ps)g.ps=null;if(g.psDone!==undefined)g.psDone=null;if(g.pc)g.pc=null;if(g.pcCool)g.pcCool=null;if(g.pcGap)g.pcGap=0;if(g.pcHold)g.pcHold=0;if(g.pcTries)g.pcTries=0;if(g.pcCarry!==undefined)g.pcCarry=null;if(g.rh)g.rh=null;if(g.rr)g.rr=null;if(g.outlet)g.outlet=null;if(g.stopperPassed)g.stopperPassed=false;if(g.passFirst)g.passFirst=false;g.possession=team;g.carry=team*3;g.control=0;g.target=null;g.flight=null;g.shot=null;shotPointer=null;g.boost=null;g.canBurst=0;g.clock=CFG.shotClock;g.think=0;g.windup=null;g.mustClear=false;g.kicked=false;g.pressureDone=false;g.ready=CFG.readyTime;g.goFlash=0;g.pickedUp=false;g.cutHold=0;g.cutT=0;g.cutFx=null;g.cPrev=null;g.rCutHold=0;g.obsV={x:0,y:0};g.obsFor=-1;g.aPrev=null;g.dPrev=null;g.dLast=null;g.drv=null;g.cv={x:0,y:0};g.p=Array.from({length:6},(_,i)=>{const z=bases[i%3],shift=i<3&&team===1||i>=3&&team===0;return {x:z.x,y:z.y-(shift?CFG.defenseStartUp:0),team:Math.floor(i/3),off:g.mode==='drill'&&i%3!==0};});}
function reset(mode='game'){fresh(mode);if(mode==='game')decNewGame();if(mode==='game'&&CFG.gamePlans)latchGamePlan();g.active=true;g.msg=mode==='drill'?TEXT.msg.drillStart:TEXT.msg.check(0);renderHud();}
// Dead-ball check (presentation of the Ready window): the carrier's matchup holds the ball at the top, then tosses it in. Catch = g.ready hits 0.
function checkPhase(){if(!(g.ready>0)||g.wait||g.win)return null;const e=CFG.readyTime-g.ready,hold=CFG.checkHold,checker=g.carry<3?g.carry+3:g.carry-3;if(g.p[checker].off)return null;
  return {checker,handler:g.carry,toss:e>hold,k:e<=hold?0:Math.min(1,(e-hold)/(CFG.readyTime-hold))};}
// Dead ball (make / violation): pause, then a check-ball lineup (see checkPhase).
function next(msg,points=0){if(typeof clearFake==='function')clearFake();let t=g.possession;if(g.mode==='drill'){if(points)g.drill.buckets++;else g.drill.stops++;}else if(points)g.score[t]+=points;g.msg=msg;g.shot=null;shotPointer=null;g.flight=null;g.target=null;g.boost=null;g.windup=null;g.pickedUp=false;if(g.mode!=='drill'&&matchWon(t)){g.win=true;g.msg=TEXT.msg.win(t);}else{g.turn++;g.wait=CFG.deadBallPause;}g.deadTurn++;killIfStale();renderHud();}
// Match end: the scoring team has winScore or more AND leads by winBy or more (no cap: 7-6, 8-7 ... play on). Only a basket can end it.
function matchWon(t){return g.score[t]>=CFG.winScore&&g.score[t]-g.score[1-t]>=CFG.winBy;}
// Live change (rebound / steal / loose ball): no pause, players stay where they are.
// clear: whether a change of possession inside the arc must clear it (v0.17: always). keepClock: same-team rimless recovery keeps the shot clock.
function liveFlip(team,idx,msg,clear=true,keepClock=false){if(typeof clearFake==='function')clearFake();if(g.scr)g.scr=null;if(g.scrTail)g.scrTail=null;if(g.catchRamp)g.catchRamp=null;const changed=team!==g.possession;if(g.rp)g.rp=null;if(g.rx)g.rx=null;if(g.ps)g.ps=null;if(g.psDone!==undefined)g.psDone=null;if(g.pc)g.pc=null;if(g.rh)g.rh=null;if(g.rr)g.rr=null;if(g.outlet)g.outlet=null;if(g.trap)g.trap=null;if(g.passFirst)g.passFirst=false;g.possession=team;g.carry=idx;if(team===0)g.control=idx;g.target=null;g.flight=null;g.shot=null;shotPointer=null;g.boost=null;g.canBurst=0;g.windup=null;if(!keepClock)g.clock=CFG.shotClock;g.think=0;g.kicked=false;g.pressureDone=false;g.pickedUp=false;g.cutHold=0;g.cutT=0;g.rCutHold=0;g.turn++;g.mustClear=changed&&clear&&dist(g.p[idx],h)<arc+COURT.clearPad;g.msg=msg+(g.mustClear?TEXT.msg.mustClear:'');killIfStale();renderHud();}
const live=()=>g.active&&!g.win&&!g.wait&&!g.ready;
function pick(i){if(!live()||g.flight||g.shot||i<0||i>2)return;if(g.possession===1){switchDef(i);return;}if(i===g.carry){g.target=null;return;}if(g.target===i){pass(i);return;}g.target=i;g.msg=TEXT.msg.passConfirm;renderHud();}
function switchDef(i){if(!g.active||g.win||g.wait||i<0||i>2||g.p[i].off)return;g.control=i;g.boost=null;}
function pass(i){if(typeof clearFake==='function')clearFake();if(g.possession===0&&g.outlet)g.outlet=null;if(g.trap)g.trap=null;g.pickedUp=false;g.rCutHold=0;const p=g.p[g.carry];g.flight={kind:'pass',x:p.x,y:p.y,to:i,elapsed:0};if(typeof LED!=='undefined'&&LED)LED.pass(g.flight);g.target=null;g.boost=null;g.msg=g.possession===0?TEXT.msg.passBlue:TEXT.msg.passRed;g.think=0;renderHud();}
const nextPoss=()=>g.mode==='drill'?1:1-g.possession, gestPoss=()=>g.wait>0&&!g.win?nextPoss():g.possession;
// Outlet cut (CFG.outletCut): chosen ONCE when Blue secures a defensive board. For each teammate and each reachable spot on a ring just past
// the arc, look ahead: the cutter runs at outletSpeed, his guard chases his deny point (denyGap toward the rim) at denySpeed. Score = how long
// the guard stays at least outletLaneMin off the rebounder->cutter pass line (the steal-check part of it). Longest window wins; a window
// shorter than outletMinWindow (or none) = no cut. The guard is never slowed: the window comes from the cut outrunning him, then it closes.
// opt.minWin (trap show: trapMinWindow, room for a human read + the throw); opt.all: every OTHER Red, where he stands now, must also stay
// outletLaneMin off the line (not only the cutter's guard).
function outletPlan(opt={}){const r=g.p[g.carry],mates=[0,1,2].filter(i=>i!==g.carry&&!g.p[i].off);if(!mates.length)return null;const R=arc+CFG.outletRingPad,n=CFG.outletSpots,reach=CFG.outletSpeed*CFG.outletTime,dt=1/30,skip=CFG.passSpeed*CFG.stealGrace;let best=null,bs=-1e9;
  for(const m of mates){const other=mates.find(o=>o!==m),gd=g.p[m+3];if(!gd||gd.off)continue;for(let k=0;k<n;k++){const ang=Math.PI*(.04+.92*k/(n-1)),s={x:h.x+Math.cos(ang)*R,y:h.y+Math.sin(ang)*R};
    if(s.x<BND.minX||s.x>BND.maxX||s.y<BND.minY||s.y>BND.maxY)continue;const len=dist(g.p[m],s);if(len>reach||dist(r,s)<CFG.outletMinPass||(other!==undefined&&dist(g.p[other],s)<CFG.outletSpacing))continue;
    const c={x:g.p[m].x,y:g.p[m].y},q={x:gd.x,y:gd.y};let win=0;
    for(let t=0;t<CFG.outletTime+CFG.outletHold;t+=dt){stepTo(c,s.x,s.y,CFG.outletSpeed*dt);const d=dist(c,h)||1;stepTo(q,c.x+(h.x-c.x)*CFG.denyGap/d,c.y+(h.y-c.y)*CFG.denyGap/d,CFG.denySpeed*dt);
      if(segDist(q,r,c,skip)>=CFG.outletLaneMin&&(!opt.all||[3,4,5].every(j=>j===m+3||g.p[j].off||segDist(g.p[j],r,c,skip)>=CFG.outletLaneMin)))win+=dt;}
    const v=win-CFG.outletDistCost*len/100+CFG.iqOutletWeight*iqEdge(m);if(win>=(opt.minWin??CFG.outletMinWindow)&&v>bs){bs=v;best={i:m,x:s.x,y:s.y,win};}}}   // IQ ranks qualifying cuts only
  return best;}
function startOutlet(){const o=outletPlan();g.outlet=o?{i:o.i,x:o.x,y:o.y,t:0,arrived:false}:null;}
// Trap outlet (CFG.trapOutlet): the human-controlled Blue rebounder is cut off (picked up: pass or shoot) and no teammate has a safe lane
// (every Red at least outletLaneMin off the line). One AI teammate shows to the spot outletPlan({all:true}) finds (reachable, a predicted
// window of trapMinWindow against his chasing guard, clear of the other Reds now); the other keeps normal spacing. The show runs like an
// outlet cut (outletSpeed, outletHold). If it ends with the trap still on, one more after trapCooldown, up to trapMaxShows per pickup.
// No spot = no move (covered lanes stay covered). Never moves, passes for or switches the human; Red reacts and steals exactly as before.
const trapLane=i=>Math.min(...[3,4,5].filter(j=>!g.p[j].off).map(j=>segDist(g.p[j],g.p[g.carry],g.p[i],CFG.passSpeed*CFG.stealGrace)));
const trapOn=()=>{const T=g.trap;return !!T&&g.possession===0&&g.carry===T.reb&&g.control===g.carry&&g.pickedUp&&!g.flight&&!g.shot&&!g.outlet;};
const trapMate=i=>!!(g.trap&&g.trap.show&&g.trap.show.i===i);
function trapTick(dt){const T=g.trap;if(!T)return;if(g.possession!==0||g.carry!==T.reb){g.trap=null;return;}
  const S=T.show;if(S){S.t+=dt;if(!S.arrived&&dist(g.p[S.i],S)<1){S.arrived=true;S.arrivedAt=S.t;}if(S.t>CFG.outletTime+CFG.outletHold||(S.arrived&&S.t>S.arrivedAt+CFG.outletHold)){T.show=null;T.cool=CFG.trapCooldown;}return;}
  if(!g.pickedUp){T.n=0;T.cool=0;T.wait=0;return;}   // a new pickup gets its own allowance
  if(T.cool>0){T.cool-=dt;return;}if(!trapOn())return;T.wait+=dt;if(T.wait<CFG.trapRead)return;
  if(T.n>=CFG.trapMaxShows||[0,1,2].some(i=>i!==g.carry&&!g.p[i].off&&trapLane(i)>=CFG.outletLaneMin))return;   // a safe pass exists: hold spacing
  const o=outletPlan({all:true,minWin:CFG.trapMinWindow});if(o){T.show={i:o.i,x:o.x,y:o.y,t:0,arrived:false};T.n++;}else T.cool=CFG.trapCooldown;}
