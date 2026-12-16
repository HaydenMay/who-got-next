'use strict';
// Missed shots: deterministic landing spot, then the best-placed player on either team catches it.
function rebLanding(f){const o={x:f.ox,y:f.oy},range=dist(o,h),d=range||1,ux=(o.x-h.x)/d,uy=(o.y-h.y)/d;   // from the rim back toward the shooter
  if(range<=CFG.rebShortRange)return {kind:'short',x:h.x+ux*CFG.rebShortDist,y:h.y+Math.abs(uy)*CFG.rebShortDist};
  const L=Math.min(CFG.rebLongMax,range*CFG.rebLongFrac);return {kind:'long',x:clamp(h.x-ux*L,BND.minX,BND.maxX),y:clamp(h.y+Math.abs(uy)*L,BND.minY,BND.maxY)};}   // long: mirrored to the far side
function rebCost(i,L,out){const p=g.p[i];let c=dist(p,L);
  if(L.kind==='short'&&dist(p,L)<=CFG.rebShortArea&&dist(p,h)<=dist(L,h))c-=CFG.rebInsideBonus;            // inside position, only in the short-board area
  const len=dist(p,L)||1,ux=(L.x-p.x)/len,uy=(L.y-p.y)/len;
  if(g.p.some(o=>{if(o.off||o.team===p.team)return false;const t=(o.x-p.x)*ux+(o.y-p.y)*uy;return t>0&&t<len&&Math.abs((o.x-p.x)*uy-(o.y-p.y)*ux)<CFG.rebBlockLane;})){c+=CFG.rebBlockPenalty;if(out)out.blocked=true;} // an opponent BETWEEN you and the spot
  return c;}
// ---- Rebounding rating (experiment). Position decides first: the lowest rebound cost (distance, short-board inside bonus,
// box-out penalty) is the leader, exactly as before. A contender can take the board from him only if ALL hold:
//   within CFG.rebContestWindow of the leader's cost (genuinely close), NOT boxed out on the way, and a HIGHER rating.
// Then one roll: chance = min(rebUpsetMax, ratingEdge*rebUpsetPerPoint) * (1 - costGap/rebContestWindow). Same rule for Blue and Red.
// Equal ratings (incl. everyone neutral) => no roll => identical to the baseline. No movement, no reach change, no button.
let rebRandom=Math.random, rebLog=null;   // rebRandom: tests swap in a seeded generator; rebLog: last decision (diagnostics only, not game state)
const rebRating=i=>{const r=ROSTER[i]&&ROSTER[i].ratings;return r&&Number.isFinite(r.rebounding)?r.rebounding:CFG.rebRatingNeutral;};
function rebPick(ranked){const lead=ranked[0],rl=rebRating(lead.i),log={lead:lead.i,winner:lead.i,tries:[]};
  for(const o of ranked.slice(1)){const gap=o.c-lead.c;if(gap>CFG.rebContestWindow)break;const edge=rebRating(o.i)-rl;if(edge<=0||o.blocked)continue;
    const p=Math.min(CFG.rebUpsetMax,edge*CFG.rebUpsetPerPoint)*(1-gap/CFG.rebContestWindow),roll=rebRandom();log.tries.push({i:o.i,gap:+gap.toFixed(2),edge,p:+p.toFixed(3),roll:+roll.toFixed(3)});
    if(roll<p){log.winner=o.i;break;}}
  rebLog=log;return log.winner;}
// Speed + IQ, AI only: while a shot is up, each AI Speed + IQ player moves for the board after a reaction that IQ sets (iqBoardReact x
// iqReadCurve), at his Speed pace, to a spot iqBoardNear short of where a miss comes off the rim, on his side of it. Everyone else holds,
// as shipped (the human-controlled Blue moves by the stick). This is positioning only: rebPick still decides the grab from position, box-outs
// and Rebounding.
function iqBoardTick(f,dt){if(f.kind!=='shot')return;let L=null;
  for(let i=0;i<6;i++){const p=g.p[i];if(p.off||!iqAI(i)||f.elapsed<CFG.iqBoardReact*iqRead(i))continue;L=L||rebLanding(f);
    const d=dist(p,L);if(d<=CFG.iqBoardNear)continue;stepTo(p,L.x+(p.x-L.x)*CFG.iqBoardNear/d,L.y+(p.y-L.y)*CFG.iqBoardNear/d,sixPaced(i,CFG.iqBoardSpeed)*dt);}}
// Rimless miss (airball now; a future block uses the same path): a loose ball, not a rebound. Nearest player to where it came down gets it
// (ties: defense, then index); no rebound rating, no box-out. Recovered by the other team = live turnover: no clear (CFG.rimClearOnly).
// Recovered by the shooting team: they keep it and the shot clock keeps running (nothing hit the rim).
function looseBall(msg,f){if(g.mode==='drill'){next(TEXT.msg.stopped(msg));return;}const def=1-g.possession,L={x:f.ax,y:f.ay};
  const i=[0,1,2,3,4,5].filter(i=>!g.p[i].off).map(i=>({i,c:dist(g.p[i],L),d:g.p[i].team===def?0:1})).sort((a,b)=>a.c-b.c||a.d-b.d||a.i-b.i)[0].i,t=g.p[i].team;
  g.target=null;g.msg=msg;g.flight={kind:'reb',loose:true,sx:L.x,sy:L.y,x:L.x,y:L.y,elapsed:0,duration:CFG.looseTime,team:t,to:i,msg:TEXT.msg.loose(msg,t,t===g.possession)};renderHud();}
function rebound(msg,f){if(g.mode==='drill'){next(TEXT.msg.stopped(msg));return;}const L=rebLanding(f),def=1-g.possession;
  const i=rebPick([0,1,2,3,4,5].filter(i=>!g.p[i].off).map(i=>{const o={i,blocked:false};o.c=rebCost(i,L,o);o.d=g.p[i].team===def?0:1;return o;}).sort((a,b)=>a.c-b.c||a.d-b.d||a.i-b.i)),t=g.p[i].team;
  g.target=null;g.msg=msg;g.rebL=L;g.flight={kind:'reb',sx:h.x,sy:h.y,x:h.x,y:h.y,elapsed:0,duration:CFG.rebTime,team:t,to:i,msg:TEXT.msg.rebound(msg,t,t===g.possession)};renderHud();} // possession flips (or stays) on the catch
