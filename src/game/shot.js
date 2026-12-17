'use strict';
// Blue shooting: window size from distance + contest (windowFor), hold/release timing on the sim clock, shot class, post-shot recovery.
// A release is a make exactly when |meter position - center| <= half-width (meter position = hold seconds / CFG.meterTime).
function shotBand(range){const a=CFG.shotNearDist,c=CFG.shotMaxRange;if(range<=a)return CFG.shotWinNear;if(range<=arc)return CFG.shotWinNear+(CFG.shotWinMid-CFG.shotWinNear)*(range-a)/(arc-a);if(range<=c)return CFG.shotWinMid+(CFG.shotWinDeep-CFG.shotWinMid)*(range-arc)/(c-arc);const P=[[c,CFG.shotWinDeep],...CFG.heaveBand];for(let i=1;i<P.length;i++)if(range<=P[i][0])return P[i-1][1]+(P[i][1]-P[i-1][1])*(range-P[i-1][0])/(P[i][0]-P[i-1][0]);return P[P.length-1][1];}
function contestOf(p){const L=dist(p,h)||1,ux=(h.x-p.x)/L,uy=(h.y-p.y)/L;let best=0;for(const o of g.p){if(o.off||o.team===p.team)continue;const rx=o.x-p.x,ry=o.y-p.y,d=Math.hypot(rx,ry)||1e-6,prox=clamp((CFG.contestRange-d)/(CFG.contestRange-CFG.contestFullDist),0,1);if(!prox)continue;
  const cs=(rx*ux+ry*uy)/d,w=cs>=0?CFG.contestSide+(1-CFG.contestSide)*cs**1.5:CFG.contestSide*(1+cs);best=Math.max(best,prOn()?Math.min(1,w*prox*defPressure(g.p.indexOf(o))):w*prox);}return best;} // opponents only; teammates never contest; defense rating scales a contest (experimental)
function pressureBy(p,o){if(!o||o.off||o.team===p.team)return 0;const L=dist(p,h)||1,ux=(h.x-p.x)/L,uy=(h.y-p.y)/L,rx=o.x-p.x,ry=o.y-p.y,d=Math.hypot(rx,ry)||1e-6,prox=clamp((CFG.contestRange-d)/(CFG.contestRange-CFG.contestFullDist),0,1),cs=(rx*ux+ry*uy)/d;const v=prox*(cs>=0?CFG.contestSide+(1-CFG.contestSide)*cs**1.5:CFG.contestSide*(1+cs));return prOn()?Math.min(1,v*defPressure(g.p.indexOf(o))):v;}
function windowFor(p,cls){let nearest=Math.min(...g.p.filter(o=>o.team!==p.team&&!o.off).map(o=>dist(o,p))),range=dist(p,h);const pressure=contestOf(p),far=range>CFG.shotMaxRange,cutoff=!far&&g.possession===0&&g.pickedUp&&p===g.p[g.carry]&&pressureBy(p,g.p[g.carry+3])>=CFG.cutContestPressure;
  const moving=cls==='pull'||cls==='fade',tier=far?'heave':cutoff?'cutoff':pressure>=CFG.contestedPressure?'contested':'open',trim=cls==='layup'?1:1-CFG.openJumperTrim*Math.max(0,1-pressure/CFG.openTrimFade);const floor=cls==='planted'&&!far&&!cutoff?CFG.shotWinMin+(CFG.deepContestFloor-CFG.shotWinMin)*clamp((pressure-CFG.deepContestKnee)/(1-CFG.deepContestKnee),0,1):CFG.shotWinMin;   // deep contest (planted jumpers)
  return {center:CFG.shotCenter,moving,width:Math.max(floor,trim*shotBand(range)*shotScale(g.p.indexOf(p),cls,range)*(1-(prOn()?CFG.contestShrinkRated:CFG.contestShrink)*pressure)*(moving?(1-CFG.movingJumperPenalty)*(1-CFG.moveContestStack*pressure):1)*(cutoff?CFG.cutoffMult:1)),nearest,range,pressure,far,cutoff,tier,label:TEXT.tier[tier],band:TEXT.band[range<=CFG.shotNearDist?'close':range<arc?'mid':'deep']};}
const qText=q=>q.cutoff||q.far?q.label:q.label+TEXT.sep+q.band;
const qCol=q=>q.far||q.cutoff?COLORS.cues.qCut:q.tier==='contested'?COLORS.cues.qCont:COLORS.cues.qOpen;
// Shot timing on the SIM clock with sub-frame precision: hold = sim time accumulated since the press, minus the part of the first step before the press,
// plus the part of the current step before the release (from event timestamps, scaled by the last step's sim/real ratio). Exact at full frame rate.
const evTS=ts=>typeof ts==='number'&&simTS.t!=null&&Math.abs(ts-simTS.t)<CFG.timestampMaxSkewMs?ts:null;
const subFrame=ts=>{const v=evTS(ts);return v==null?0:clamp((v-simTS.t)/1000*simTS.scale,0,CFG.maxStep);};
function holdTime(s,ts){return Math.max(0,s.time-(s.pressOff||0)+subFrame(ts));}
function beginShot(ts){if(sb.disabled||g.shot)return;const a=g.p[g.carry],v=g.cv||{x:0,y:0},sp=Math.hypot(v.x,v.y),dx=h.x-a.x,dy=h.y-a.y,d=Math.hypot(dx,dy)||1,dot=sp?(v.x*dx+v.y*dy)/(sp*d):0;
  // A slower ball handler can still gather a layup from the same fraction of his own running pace.
  const ratedDrive=(sixOn(g.carry)||iqOn(g.carry))&&d<=CFG.layupRange&&dot>=CFG.forwardDot,pace=ratedDrive?sixPaced(g.carry,1,1,true):1;
  const moving=!g.pickedUp&&sp>=CFG.gatherMinSpeed*pace,cls=!moving?'planted':dot>=CFG.forwardDot?(d<=CFG.layupRange&&sp>=CFG.layupMinSpeed*pace?'layup':'pull'):'fade';
  g.shot={time:0,cls,mv:moving?{x:v.x*CFG.gatherCarry,y:v.y*CFG.gatherCarry}:null,drift:0,pressOff:subFrame(ts),press:{x:a.x,y:a.y,sp:+sp.toFixed(1),dot:+dot.toFixed(2),d:+d.toFixed(1),picked:!!g.pickedUp}};g.target=null;g.boost=null;}
function recovCap(top=CFG.stickMaxSpeed){const r=g.recov,L=CFG.landTime,v1=Math.max(r.v,CFG.landCap);if(r.t<L)return r.v+(v1-r.v)*(r.t/L);const k=clamp((r.t-L)/CFG.recoverTime,0,1);return v1+(top-v1)*k*k*(3-2*k);}   // top: a six-rating shooter recovers to his own pace
const clsText=c=>TEXT.cls[c]||'';
// Miss classification (CFG.airballs). Make/miss is decided first and is never changed here. A rimless miss comes down airballShort
// before the rim on the shooter's line and is recovered as a loose ball (game/rebounds.js looseBall). A future block sets f.miss='block'.
const rimless=f=>f.miss==='airball'||f.miss==='block';
function classifyMiss(f,airball){if(g.mode==='drill'||!CFG.airballs||f.make)return;f.miss=airball?'airball':'rim';if(airball){const d=Math.hypot(f.ox-h.x,f.oy-h.y)||1,s=Math.min(CFG.airballShort,d);f.ax=h.x+(f.ox-h.x)/d*s;f.ay=h.y+(f.oy-h.y)/d*s;}}
// Pump fake (opt-in prototype, src/config/prototypes.js): a release this early cancels the shot instead of throwing an airball. No flight,
// no ledger release, no recovery; the handler has picked up his dribble (g.faked) until a fresh catch or possession.
function pumpFake(ts){if(!(PROTO.pumpFake&&g.shot&&g.mode!=='drill'&&g.possession===0&&holdTime(g.shot,ts)<PROTO.pumpFakeMs/1000))return false;
  g.shot=null;g.faked=true;g.pivot=null;g.target=null;g.boost=null;g.msg=TEXT.msg.pumpFake;renderHud();return true;}
const clearFake=()=>{if(g.faked!==undefined){delete g.faked;delete g.pivot;}};
function fire(ts){if(!g.shot)return;if(pumpFake(ts))return;clearFake();const time=holdTime(g.shot,ts),cls=g.shot.cls;{const s=g.shot,T=CFG.gatherTime,m=s.mv;g.recov={i:g.control,t:0,v:m?Math.hypot(m.x,m.y)*Math.pow(1-Math.min(T,s.time)/T,2):0};}g.shot=null;let p=g.p[g.carry], q=windowFor(p,cls),r=time/CFG.meterTime;g.pickedUp=false;g.rCutHold=0;const far=q.far,make=Math.abs(r-q.center)<=q.width,air=g.mode!=='drill'&&CFG.airballs&&!make&&Math.abs(r-q.center)>=CFG.airballError,why=air?TEXT.why.airball(r<q.center):TEXT.why.miss(r<q.center,q.tier);
g.flight={kind:'shot',x:p.x,y:p.y,ox:p.x,oy:p.y,elapsed:0,duration:CFG.shotFlightTime,make,why,points:q.range>=arc?CFG.pointsOutside:CFG.pointsInside,r,w:q.width,c:q.center,meterR:g.meterR,meterWin:g.meterWin};if(typeof LED!=='undefined'&&LED)LED.release(g.flight,g.carry);classifyMiss(g.flight,air);g.meterR=null;g.meterWin=null;g.msg=TEXT.msg.shotUp;renderHud();}
