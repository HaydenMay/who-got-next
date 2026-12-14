'use strict';
// Rebound-lane hash marks, mirrored on both sides of the lane. lane = COURT.lines.lane [x,y,w,h]; returns [x0,y,x1,y] segments.
function recLaneHashes(lane,hash){const [lx,ly,lw]=lane,out=[];
  for(const d of hash.at){const y=ly+d;out.push([lx-hash.len,y,lx,y],[lx+lw,y,lx+lw+hash.len,y]);}return out;}
// ===== The Rec gym set for the 3D layer (render-only). Built once inside makeGL and shown or hidden per venue. =====
// Everything sits outside the playable area or on the floor texture. Court lines come from COURT.lines like The Park's,
// so the paint registers with the sim. The rim and net are shared with The Park, so the rim never moves.
// o: {W,H,sinP,cosP,rimC,bz,boardY,rimY,K,h,arc,aniso}
function buildGymSet(T,o){
  const V=WGN.venues.rec,{W,H,sinP,cosP,K}=o,set=new T.Group();set.name='gym';
  const L=(col,opt={})=>new T.MeshLambertMaterial(Object.assign({color:col},opt));
  const lit=(col,opt={})=>{const m=L(col,opt);m.emissive.set(opt.map?'#ffffff':col).multiplyScalar(V.wall.lift);if(opt.map)m.emissiveMap=opt.map;return m;};   // walls and pads
  let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const tone=(hex,k)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))));return `rgb(${c})`;};
  const canvasTex=(w,hh,draw,s=4)=>{const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(hh*s);const x=c.getContext('2d');x.scale(s,s);draw(x);
    const t=new T.CanvasTexture(c);t.anisotropy=o.aniso;return t;};
  // --- floor: staggered maple strips, light grain, satin, painted border and key, then the same lines as The Park
  const F=V.floor,P=V.paint,Wl=V.wall,Pd=V.pads;
  const floorTex=canvasTex(W,H,x=>{
    x.fillStyle=F.maple;x.fillRect(0,0,W,H);
    for(let bx=0;bx<W;bx+=F.boardW){let by=-rnd()*F.boardMax;
      while(by<H){const len=F.boardMin+rnd()*(F.boardMax-F.boardMin);
        x.fillStyle=tone(F.maple,1+(rnd()*2-1)*F.mapleVar);x.fillRect(bx,by,F.boardW,len);
        x.globalAlpha=F.grainA;x.strokeStyle=F.grain;x.lineWidth=.28;
        for(let k=0;k<F.grainPerBoard;k++){const gx=bx+.5+rnd()*(F.boardW-1);x.beginPath();x.moveTo(gx,by);
          x.bezierCurveTo(gx+(rnd()-.5)*.8,by+len*.33,gx+(rnd()-.5)*.8,by+len*.66,gx+(rnd()-.5)*.6,by+len);x.stroke();}
        x.globalAlpha=F.endA;x.fillStyle=F.seam;x.fillRect(bx,by+len-.3,F.boardW,.35);x.globalAlpha=1;by+=len;}
      x.globalAlpha=F.seamA;x.fillStyle=F.seam;x.fillRect(bx,0,.28,H);x.globalAlpha=1;}
    const bw2=W*F.sheenW/2,sb=x.createLinearGradient(W/2-bw2,0,W/2+bw2,0);sb.addColorStop(0,'rgba(255,247,234,0)');sb.addColorStop(.5,F.sheen);sb.addColorStop(1,'rgba(255,247,234,0)');
    x.globalAlpha=F.sheenA;x.fillStyle=sb;x.fillRect(0,0,W,H);
    const sh=x.createRadialGradient(o.h.x,o.h.y+40,6,o.h.x,o.h.y+40,120);sh.addColorStop(0,F.sheen);sh.addColorStop(1,'rgba(255,247,234,0)');
    x.globalAlpha=F.sheenA*.8;x.fillStyle=sh;x.fillRect(0,0,W,H);
    const rf=x.createLinearGradient(0,Wl.y,0,Wl.y+F.reflectLen);rf.addColorStop(0,F.reflect);rf.addColorStop(1,'rgba(34,52,76,0)');
    x.globalAlpha=F.reflectA;x.fillStyle=rf;x.fillRect(0,Wl.y,W,F.reflectLen);x.globalAlpha=1;
    const [ox,oy,ow,oh]=K.outer;x.globalAlpha=P.borderA;x.fillStyle=P.border;                       // out-of-bounds band
    x.fillRect(0,0,W,oy);x.fillRect(0,oy+oh,W,H-oy-oh);x.fillRect(0,oy,ox,oh);x.fillRect(ox+ow,oy,W-ox-ow,oh);
    x.globalAlpha=F.reflectA*.8;x.fillStyle=rf;x.fillRect(0,Wl.y,W,F.reflectLen);                    // the reflection also sits on the paint
    x.globalAlpha=P.keyA;x.fillStyle=P.key;x.fillRect(...K.lane);x.globalAlpha=1;                      // painted key
    x.strokeStyle=P.line;x.lineWidth=P.lineW;x.lineCap='butt';
    x.strokeRect(...K.outer);x.strokeRect(...K.lane);x.beginPath();for(const [x0,y0,x1,y1] of recLaneHashes(K.lane,V.laneHash)){x.moveTo(x0,y0);x.lineTo(x1,y1);}x.stroke();x.beginPath();x.arc(o.h.x,o.h.y,o.arc,0,Math.PI);x.stroke();x.beginPath();x.arc(K.ft.x,K.ft.y,K.ft.r,0,Math.PI);x.stroke();});
  const floor=new T.Mesh(new T.PlaneGeometry(W,H/sinP),L('#ffffff',{map:floorTex}));floor.rotation.x=-Math.PI/2;floor.position.set(W/2,0,(H/2)/sinP);set.add(floor);
  // --- back wall: plain painted block behind the pads; at this camera only its lowest strip shows
  const wz=Wl.y/sinP,ww=W+60;
  const blockTex=canvasTex(64,32,x=>{x.fillStyle=Wl.block;x.fillRect(0,0,64,32);x.fillStyle=Wl.mortar;
    for(let r=0;r<4;r++){x.fillRect(0,r*8,64,.6);const off=r%2?8:0;for(let c=-1;c<5;c++)x.fillRect(c*16+off,r*8,.6,8);}},8);
  blockTex.wrapS=blockTex.wrapT=T.RepeatWrapping;blockTex.repeat.set(ww/(Wl.blockW*4),Wl.h/(Wl.blockH*4));
  const wall=new T.Mesh(new T.PlaneGeometry(ww,Wl.h),lit('#ffffff',{map:blockTex}));wall.position.set(W/2,Wl.h/2,wz);set.add(wall);
  // --- wall pads: plain panels with clear seams and a lighter top cap (no lettering: the court clock sits over them)
  const padTex=canvasTex(ww,Pd.h,x=>{x.fillStyle=Pd.color;x.fillRect(0,0,ww,Pd.h);x.fillStyle=Pd.seam;
    for(let px=(ww/2)%Pd.panelW;px<ww;px+=Pd.panelW)x.fillRect(px-Pd.seamW/2,0,Pd.seamW,Pd.h);x.fillRect(0,Pd.h-1.2,ww,1.2);},4);
  const padSide=lit(Pd.color),pads=new T.Mesh(new T.BoxGeometry(ww,Pd.h,Pd.d),[padSide,padSide,padSide,padSide,lit('#ffffff',{map:padTex}),padSide]);
  pads.position.set(W/2,Pd.h/2,wz+Pd.d/2+.2);set.add(pads);
  const cap=new T.Mesh(new T.BoxGeometry(ww,Pd.capH,Pd.d+.6),lit(Pd.cap));cap.position.set(W/2,Pd.h+Pd.capH/2,wz+Pd.d/2+.3);set.add(cap);
  // --- gym hoop: glass board, framed edge and square, bottom pad, two struts back to the wall (rim and net are shared)
  const Hp=V.hoop,bx=o.rimC.x,by=o.boardY,bz=o.bz,bw=36,bh=23,fw=Hp.frameW;
  const glass=new T.Mesh(new T.BoxGeometry(bw,bh,1.2),L(Hp.glass,{transparent:true,opacity:Hp.glassA,depthWrite:false}));
  glass.position.set(bx,by,bz);glass.renderOrder=1;set.add(glass);
  const bar=(w,hh,d,col,px,py,pz)=>{const m=new T.Mesh(new T.BoxGeometry(w,hh,d),L(col));m.position.set(px,py,pz);set.add(m);return m;};
  bar(bw,fw,1.8,Hp.frame,bx,by+bh/2-fw/2,bz);bar(fw,bh,1.8,Hp.frame,bx-bw/2+fw/2,by,bz);bar(fw,bh,1.8,Hp.frame,bx+bw/2-fw/2,by,bz);
  bar(bw+1,2.8,2.8,Hp.pad,bx,by-bh/2+.4,bz+.3);                                                   // padded bottom edge
  const sqW=13,sqH=10,sqY=o.rimY+5,sf=1.1;                                                         // shooter's square (same place as The Park's)
  bar(sqW,sf,.4,Hp.square,bx,sqY+sqH/2,bz+.85);bar(sf,sqH,.4,Hp.square,bx-sqW/2,sqY,bz+.85);bar(sf,sqH,.4,Hp.square,bx+sqW/2,sqY,bz+.85);
  Hp.braces.forEach(([hb,hw])=>{const a=new T.Vector3(bx,hw,wz+Pd.d+.3),b=new T.Vector3(bx,hb,bz-1.4),len=a.distanceTo(b);   // board back -> wall, sloping down
    const s=new T.Mesh(new T.BoxGeometry(2.6,2.6,len),L(Hp.steel));s.position.copy(a).lerp(b,.5);s.lookAt(b);set.add(s);});
  bar(2.4,Hp.braces[1][0]-Hp.braces[0][0],2.4,Hp.steel,bx,(Hp.braces[0][0]+Hp.braces[1][0])/2,bz-1.4);   // upright tying both braces to the board
  return {set};
}
