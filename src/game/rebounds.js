'use strict';
// Missed shots: deterministic landing spot, then the best-placed player on either team catches it.
function rebLanding(f){const o={x:f.ox,y:f.oy},range=dist(o,h),d=range||1,ux=(o.x-h.x)/d,uy=(o.y-h.y)/d;   // from the rim back toward the shooter
  if(range<=CFG.rebShortRange)return {kind:'short',x:h.x+ux*CFG.rebShortDist,y:h.y+Math.abs(uy)*CFG.rebShortDist};
  const L=Math.min(CFG.rebLongMax,range*CFG.rebLongFrac);return {kind:'long',x:clamp(h.x-ux*L,BND.minX,BND.maxX),y:clamp(h.y+Math.abs(uy)*L,BND.minY,BND.maxY)};}   // long: mirrored to the far side
function rebCost(i,L){const p=g.p[i];let c=dist(p,L);
  if(L.kind==='short'&&dist(p,L)<=CFG.rebShortArea&&dist(p,h)<=dist(L,h))c-=CFG.rebInsideBonus;            // inside position, only in the short-board area
  const len=dist(p,L)||1,ux=(L.x-p.x)/len,uy=(L.y-p.y)/len;
  if(g.p.some(o=>{if(o.off||o.team===p.team)return false;const t=(o.x-p.x)*ux+(o.y-p.y)*uy;return t>0&&t<len&&Math.abs((o.x-p.x)*uy-(o.y-p.y)*ux)<CFG.rebBlockLane;}))c+=CFG.rebBlockPenalty; // an opponent BETWEEN you and the spot
  return c;}
function rebound(msg,f){if(g.mode==='drill'){next(TEXT.msg.stopped(msg));return;}const L=rebLanding(f),def=1-g.possession;
  const i=[0,1,2,3,4,5].filter(i=>!g.p[i].off).map(i=>({i,c:rebCost(i,L),d:g.p[i].team===def?0:1})).sort((a,b)=>a.c-b.c||a.d-b.d||a.i-b.i)[0].i,t=g.p[i].team;
  g.target=null;g.msg=msg;g.rebL=L;g.flight={kind:'reb',sx:h.x,sy:h.y,x:h.x,y:h.y,elapsed:0,duration:CFG.rebTime,team:t,to:i,msg:TEXT.msg.rebound(msg,t,t===g.possession)};renderHud();} // possession flips (or stays) on the catch
