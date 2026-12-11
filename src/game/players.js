'use strict';
// Player attributes + role tendencies (EXPERIMENTAL, CFG.playerRatings). Off: every helper returns the neutral value, so the game is
// byte-identical to the shared baseline. Data: ROSTER[i].ratings {three, defense, rebounding} and ROSTER[i].role (src/config/roster.js).
const prOn=()=>CFG.playerRatings===true;
const PR=(i,k)=>{const r=ROSTER[i]&&ROSTER[i].ratings;return r&&Number.isFinite(r[k])?r[k]:CFG.ratingNeutral;};
const roleOf=i=>prOn()&&ROSTER[i]?ROSTER[i].role||null:null;
function curveAt(pts,x){if(x<=pts[0][0])return pts[0][1];for(let k=1;k<pts.length;k++)if(x<=pts[k][0])return pts[k-1][1]+(pts[k][1]-pts[k-1][1])*(x-pts[k-1][0])/(pts[k][0]-pts[k-1][0]);return pts[pts.length-1][1];}
const shootScale=i=>prOn()?curveAt(CFG.shootWinCurve,PR(i,'three')):1;      // Blue green window
const defPressure=i=>prOn()?curveAt(CFG.defenseCurve,PR(i,'defense')):1;   // contest strength (both teams)
const defCut=i=>prOn()?curveAt(CFG.defCutCurve,PR(i,'defense')):1;         // cut-off lane coverage
const defSpeed=i=>prOn()?curveAt(CFG.defSpeedCurve,PR(i,'defense')):1;     // AI on-ball defender speed
// Red make rule: in range (aiMakeRange x his range scale) and no Blue within contestDist x his space need x that Blue's reach.
function aiShotRead(i){const p=g.p[i],rs=prOn()?curveAt(CFG.aiRangeCurve,PR(i,'three')):1,os=prOn()?curveAt(CFG.aiOpenCurve,PR(i,'three')):1;
  const reach=CFG.contestDist*os;let open=true;for(let j=0;j<6;j++){const o=g.p[j];if(o.off||o.team===p.team)continue;if(dist(o,p)<=reach*defPressure(j))open=false;}
  const range=dist(p,h);return {open,inRange:range<CFG.aiMakeRange*rs,makeRange:CFG.aiMakeRange*rs,reach,range};}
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
    const cur=g.reloc[i];if(cur&&score(cur)+CFG.relocateStick>=bs)best=cur;g.reloc[i]=best;return {x:best.x,y:best.y,speed:CFG.relocateSpeed};}
  return null;}
// Stopper with the ball past the pull-up time and out of his range: give it to the best shooter on his team instead of forcing it.
function stopperOutlet(){if(roleOf(g.carry)!=='stopper'||aiShotRead(g.carry).inRange)return null;let best=null,bt=-1;for(const i of [3,4,5]){if(i===g.carry||g.p[i].off)continue;const t=PR(i,'three');if(t>bt){bt=t;best=i;}}return best;}
