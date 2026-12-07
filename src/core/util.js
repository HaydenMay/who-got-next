'use strict';
// Small math helpers shared by the sim and the renderers.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function stepTo(p,x,y,n){const d=Math.hypot(x-p.x,y-p.y);if(d>0.1){p.x+=((x-p.x)/d)*Math.min(n,d);p.y+=((y-p.y)/d)*Math.min(n,d);}}
function segDist(p,a,b,skip=0){const L=dist(a,b);if(L<1e-6)return dist(p,a);const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;const t=clamp((p.x-a.x)*ux+(p.y-a.y)*uy,Math.min(skip,L),L);return Math.hypot(p.x-(a.x+ux*t),p.y-(a.y+uy*t));}
