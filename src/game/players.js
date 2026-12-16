'use strict';
// Player attributes + role tendencies (EXPERIMENTAL, CFG.playerRatings). Off: every helper returns the neutral value, so the game is
// byte-identical to the shared baseline. Data: ROSTER[i].ratings {three, defense, rebounding} and ROSTER[i].role (src/config/roster.js).
// New six-stat Circuit games use their ratings even on the default preset. Other modes keep the preset setting.
let draftSixRatingsActive=false;
const prOn=()=>CFG.playerRatings===true||draftSixRatingsActive;
const PR=(i,k)=>{const r=ROSTER[i]&&ROSTER[i].ratings;return r&&Number.isFinite(r[k])?r[k]:CFG.ratingNeutral;};
const roleOf=i=>prOn()&&ROSTER[i]?ROSTER[i].role||null:null;
function curveAt(pts,x){if(x<=pts[0][0])return pts[0][1];for(let k=1;k<pts.length;k++)if(x<=pts[k][0])return pts[k-1][1]+(pts[k][1]-pts[k-1][1])*(x-pts[k-1][0])/(pts[k][0]-pts[k-1][0]);return pts[pts.length-1][1];}
const shootScale=i=>prOn()?curveAt(CFG.shootWinCurve,PR(i,'three')):1;      // Blue green window
const defPressure=i=>prOn()?curveAt(CFG.defenseCurve,PR(i,'defense')):1;   // contest strength (both teams)
const defCut=i=>prOn()?curveAt(CFG.defCutCurve,PR(i,'defense')):1;         // cut-off lane coverage
const defSpeed=i=>prOn()?curveAt(CFG.defSpeedCurve,PR(i,'defense')):1;     // AI on-ball defender speed
// ---- Six-rating draft players (draft.js schema 3: ratings also carry finishing, speed and dribbling). Only they take these paths;
// every other player (Quick Game, authored and older saved players, ratings off) gets exactly the shipped values.
const sixOn=i=>{if(!prOn())return false;const r=ROSTER[i]&&ROSTER[i].ratings;return !!r&&Number.isFinite(r.finishing)&&Number.isFinite(r.speed)&&Number.isFinite(r.dribbling);};
// ---- Speed + IQ draft players (draft.js schema 4: ratings carry finishing, speed and iq, no dribbling). Only they take these paths.
const iqOn=i=>{if(!prOn())return false;const r=ROSTER[i]&&ROSTER[i].ratings;return !!r&&Number.isFinite(r.finishing)&&Number.isFinite(r.speed)&&Number.isFinite(r.iq)&&!Number.isFinite(r.dribbling);};
// A rim finish: any layup, or a planted shot within rimFinishDist. Pull-ups and fades are always jumpers. The shot type is the
// player's own input (human) or the AI's own decision; the rating only sizes the result.
const rimFinish=(cls,range)=>cls==='layup'||(cls==='planted'&&range<=CFG.rimFinishDist);
// IQ is for the AI only: never the human-controlled Blue (whoever that is this frame). Red has no human player.
const iqAI=i=>iqOn(i)&&!(i<3&&i===g.control);
const iqRead=i=>iqAI(i)?curveAt(CFG.iqReadCurve,PR(i,'iq')):1;     // x reaction time of an AI read (1 = shipped)
const iqEdge=i=>iqAI(i)?(PR(i,'iq')-50)/50:0;                        // ranking credit for an AI read (0 = shipped)
// 1 = a finish (any layup, or any shot from closeFinishDist or closer, planted included), 0 = a jumper (closeBlendDist or farther).
const closeWeight=(cls,range)=>cls==='layup'?1:clamp((CFG.closeBlendDist-range)/Math.max(1,CFG.closeBlendDist-CFG.closeFinishDist),0,1);
// Blue green-window scale for player i's shot: Finishing on finishes, Jump Shooting on jumpers, blended only in between.
function shotScale(i,cls,range){if(iqOn(i))return rimFinish(cls,range)?curveAt(CFG.finishWinCurve,PR(i,'finishing')):curveAt(CFG.shootWinCurve,PR(i,'three'));
  if(!sixOn(i))return shootScale(i);const w=closeWeight(cls,range);
  return w*curveAt(CFG.finishWinCurve,PR(i,'finishing'))+(1-w)*curveAt(CFG.shootWinCurve,PR(i,'three'));}
// Red make-rule scales for player i at a given range: range from Jump Shooting (a long-range read never uses Finishing);
// the space he needs from Finishing at the rim, Jump Shooting on jumpers.
function aiShotScales(i,range){if(!prOn())return {rs:1,os:1};const rs=curveAt(CFG.aiRangeCurve,PR(i,'three'));
  if(iqOn(i))return {rs,os:range<=CFG.rimFinishDist?curveAt(CFG.aiFinishOpenCurve,PR(i,'finishing')):curveAt(CFG.aiOpenCurve,PR(i,'three'))};   // a finish at the rim, else a jumper
  if(!sixOn(i))return {rs,os:curveAt(CFG.aiOpenCurve,PR(i,'three'))};
  const w=closeWeight(null,range);return {rs,os:w*curveAt(CFG.aiFinishOpenCurve,PR(i,'finishing'))+(1-w)*curveAt(CFG.aiOpenCurve,PR(i,'three'))};}
// Pace. Speed sets his own off-ball pace; Dribbling the share of it he keeps with the ball, and how much a turn costs him with it.
// speed: the base speed of this movement (px/s); extra: an existing factor (on-ball defense speed). Others: speed x extra, unchanged.
// Speed + IQ: one Speed pace for chasing, defending, cutting and handling; the ball costs everyone the same share (iqBallShare);
// no Defense bonus to movement (extra is ignored) and no turn model.
function sixPaced(i,speed,extra=1,withBall=false,turn=1){if(iqOn(i)){const [lo,hi]=CFG.sixPaceClamp;return speed*clamp(curveAt(CFG.sixSpeedCurve,PR(i,'speed')),lo,hi)*(withBall?CFG.iqBallShare:1);}
  if(!sixOn(i))return speed*extra;const [lo,hi]=CFG.sixPaceClamp;
  const own=clamp(extra*curveAt(CFG.sixSpeedCurve,PR(i,'speed')),lo,hi);
  return speed*own*(withBall?Math.min(1,curveAt(CFG.sixDribbleCurve,PR(i,'dribbling')))*turn:1);}
// With-ball turn: compares this step's direction with the last one for the same handler; a sharp change drops pace by up to
// sixTurnLoss x sixTurnCurve(dribbling), then it eases back at sixTurnRecover. Never above 1; resets when the handler changes.
function sixTurn(i,ux,uy,dt){if(!sixOn(i))return 1;const T=g.sixTurn||(g.sixTurn={i:-1});if(T.i!==i){T.i=i;T.ux=ux;T.uy=uy;T.f=1;}
  const cos=clamp(T.ux*ux+T.uy*uy,-1,1),loss=CFG.sixTurnLoss*curveAt(CFG.sixTurnCurve,PR(i,'dribbling'))*(1-cos)/2;
  T.f=Math.min(T.f,1-loss);T.f+=(1-T.f)*Math.min(1,dt*CFG.sixTurnRecover);T.ux=ux;T.uy=uy;return T.f;}
// The ball handler steps toward (tx, ty) at speed: unchanged for others; a six-rating handler at his with-ball pace, through turns.
function stepBall(p,i,tx,ty,speed,dt){if(iqOn(i)){stepTo(p,tx,ty,sixPaced(i,speed,1,true)*dt);return;}if(!sixOn(i)){stepTo(p,tx,ty,speed*dt);return;}const L=Math.hypot(tx-p.x,ty-p.y);if(!(L>0))return;
  stepTo(p,tx,ty,sixPaced(i,speed,1,true,sixTurn(i,(tx-p.x)/L,(ty-p.y)/L,dt))*dt);}
// Red make rule: in range (aiMakeRange x his range scale) and no Blue within contestDist x his space need x that Blue's reach.
function aiShotRead(i){const p=g.p[i],range=dist(p,h),{rs,os}=aiShotScales(i,range);
  const reach=CFG.contestDist*os;let open=true;for(let j=0;j<6;j++){const o=g.p[j];if(o.off||o.team===p.team)continue;if(dist(o,p)<=reach*defPressure(j))open=false;}
  return {open,inRange:range<CFG.aiMakeRange*rs,makeRange:CFG.aiMakeRange*rs,reach,range};}
// Off-ball cushion (CFG.offBallCushion), both teams' AI defenders on the plain deny path (help, nail, No Threes stay-home, Red reaction keep
// their own spots). Gap from his man = denyGap, plus cushionPerPx for every px the ball is beyond cushionNear from his man, up to cushionMax;
// direction leans cushionBallBias from the rim toward the ball. Danger: the closer his man is to the rim (cushionDangerIn..Out), the more the
// gap returns to denyGap (no free cuts); a man beyond the arc in his own shooting range (aiShotRead) keeps cushionShooterCut less; the ball
// deeper than his man (cushionInsideFade) fades the cushion out (help/nail own the paint; the plain deny guards the kick-out).
// Closing out: everyone holds while a pass is in the air (as always); on the catch the normal on-ball defense closes at onBallSpeed (no boost,
// no read of the passer's selection). Pure function of the frame: no state, so no per-frame role switching.
function offBallSpot(m,oi){const b=g.p[g.carry],rd=dist(m,h)||1,rx=(h.x-m.x)/rd,ry=(h.y-m.y)/rd;
  const bd=dist(m,b)||1,bx=(b.x-m.x)/bd,by=(b.y-m.y)/bd,w=CFG.cushionBallBias;let ux=rx*(1-w)+bx*w,uy=ry*(1-w)+by*w;const n=Math.hypot(ux,uy)||1;ux/=n;uy/=n;
  const pv=previewOffBall();   // aim-pass preview: a wider base gap and a smaller shooter cut (see previewDenyGap / previewShooterCut)
  let safe=clamp((rd-CFG.cushionDangerIn)/Math.max(1,CFG.cushionDangerOut-CFG.cushionDangerIn),0,1);
  safe*=1-clamp((rd-dist(b,h))/Math.max(1,CFG.cushionInsideFade),0,1);   // ball deeper than his man: deny the kick-out, don't sit in its lane
  const base=pv?CFG.denyGap+safe*(CFG.previewDenyGap-CFG.denyGap):CFG.denyGap;   // the wider base fades back to denyGap near the rim / ball inside
  const mr=aiShotRead(oi).makeRange,sh=clamp((rd-arc+CFG.cushionBlend)/CFG.cushionBlend,0,1)*clamp((mr-rd)/CFG.cushionBlend,0,1);
  safe*=1-(pv?CFG.previewShooterCut:CFG.cushionShooterCut)*sh;   // a spot-up threat in his range: stay closer (blended over cushionBlend px at the arc and range edges)
  const gap=base+safe*Math.max(0,Math.min(CFG.cushionMax-base,Math.max(0,bd-CFG.cushionNear)*CFG.cushionPerPx));
  return {x:m.x+ux*gap,y:m.y+uy*gap};}
// Off-ball spot for a Red role (offense only, not while clearing). null = default behavior.
function roleSpot(i){const r=i>=3?roleOf(i):null;if(!r||g.mustClear)return null;const p=g.p[i];   // Red AI only: your Blue teammates keep their normal spots (stable tap/pass targets)
  if(r==='stretch'){const side=bases[i%3].x<h.x?1:bases[i%3].x>h.x?-1:(p.x<h.x?1:-1),a=side>0?Math.PI*.72:Math.PI*.28,R=arc+CFG.popPad;return {x:h.x+Math.cos(a)*R,y:h.y+Math.sin(a)*R,speed:CFG.offBallSpeed};}
  if(r==='shooter'){g.reloc=g.reloc||{};const R=arc+CFG.relocatePad,hand=g.p[g.carry],opp=g.p.filter(o=>!o.off&&o.team!==p.team);
    const score=s=>Math.min(...opp.map(o=>dist(o,s)))-(dist(s,hand)<90?200:0)-g.p.filter((o,k)=>k!==i&&!o.off&&o.team===p.team&&dist(o,s)<60).length*120;
    let best=null,bs=-1e9;for(let k=0;k<=8;k++){const a=Math.PI*(.06+.88*k/8),s={x:h.x+Math.cos(a)*R,y:h.y+Math.sin(a)*R};if(s.x<BND.minX||s.x>BND.maxX||s.y>BND.maxY)continue;const v=score(s);if(v>bs){bs=v;best=s;}}
    // IQ (AI only): a sharper shooter gives up a covered spot sooner (less stickiness); everyone else exactly relocateStick
    const cur=g.reloc[i];if(cur&&score(cur)+CFG.relocateStick*iqRead(i)>=bs)best=cur;g.reloc[i]=best;return {x:best.x,y:best.y,speed:CFG.relocateSpeed};}
  return null;}
// Stopper with the ball past the pull-up time and out of his range: give it to the best shooter on his team instead of forcing it.
function stopperOutlet(){if(roleOf(g.carry)!=='stopper'||aiShotRead(g.carry).inRange)return null;let best=null,bt=-1;for(const i of [3,4,5]){if(i===g.carry||g.p[i].off)continue;const t=PR(i,'three');if(t>bt){bt=t;best=i;}}return best;}
