'use strict';
// ===== 3D presentation layer (Three.js r128). READS game state only; the sim stays authoritative. =====
// Camera: fixed orthographic, pitched VIS.pitchDeg down. Ground point (gx,gy) sits exactly where the 2D game draws it;
// a point at height hh is placed so it still projects onto its game screen position (see G()).
const gfx=t=>{const e=document.getElementById('gfx');if(e)e.textContent=TEXT.gfx.prefix+t;};
function startGL(){if(typeof THREE==='undefined'||GL)return false;try{GL=makeGL();document.getElementById('stage').classList.add('gl');gfx(TEXT.gfx.on(THREE.REVISION));return true;}catch(e){console.warn('3D unavailable, using 2D:',e&&e.message);GL=null;gfx(TEXT.gfx.noWebGL);return false;}}
function stopGL(){gfx(TEXT.gfx.lost);const st=document.getElementById('stage');st.classList.remove('gl');const cv=document.getElementById('gl');if(cv)cv.style.display='none';GL=null;}
(function load3D(){let done=false;const s=document.createElement('script');s.src=VIS.threeURL;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';
  const fail=why=>{if(done)return;done=true;gfx(TEXT.gfx.libFail(why));console.warn('Three.js not loaded ('+why+'): 2D fallback');};
  s.onload=()=>{if(done)return;done=true;startGL();};s.onerror=()=>fail('error');setTimeout(()=>fail('timeout'),VIS.loadTimeout);document.head.appendChild(s);})();
function makeGL(){
  const T=THREE,C=COLORS.scene,st=document.getElementById('stage'),cv=document.createElement('canvas');cv.id='gl';
  const renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'}); // throws without WebGL
  st.insertBefore(cv,canvas);renderer.setPixelRatio(Math.min(VIS.maxPixelRatio,window.devicePixelRatio||1));
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stopGL();});
  const pitch=VIS.pitchDeg*Math.PI/180,sinP=Math.sin(pitch),cosP=Math.cos(pitch);
  const G=(x,y,hh=0)=>new T.Vector3(x,hh,(y+hh*cosP)/sinP);   // projects to game screen (x,y) at height hh
  const scene=new T.Scene();scene.background=new T.Color(C.asphalt);
  const cam=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,4000),tgt=new T.Vector3(W/2,0,(H/2)/sinP);
  cam.position.set(tgt.x,1500*sinP,tgt.z+1500*cosP);cam.up.set(0,1,0);cam.lookAt(tgt);
  scene.add(new T.HemisphereLight(C.sky,C.ground,.62));const sun=new T.DirectionalLight(C.light,.95);sun.position.set(-520,300,140);scene.add(sun);
  const mats={};const M=(col,opt={})=>{const k=col+JSON.stringify(opt);return mats[k]||(mats[k]=new T.MeshPhongMaterial(Object.assign({color:col,flatShading:true,shininess:5},opt)));};
  // --- court: one textured plane drawn with the same geometry as the 2D court
  const tc=document.createElement('canvas'),S=4;tc.width=W*S;tc.height=H*S;{const x=tc.getContext('2d');x.scale(S,S);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    x.fillStyle=C.walk;x.fillRect(0,0,W,H);                                           // sidewalk / apron outside the court
    x.fillStyle=C.grass;for(let i=0;i<70;i++){const gx=rnd()<.5?rnd()*7:W-rnd()*7,gy=rnd()*H;x.globalAlpha=.35+rnd()*.4;x.fillRect(gx,gy,1+rnd()*2,1.5+rnd()*3);}x.globalAlpha=1;
    x.strokeStyle=C.walkJoint;x.lineWidth=.6;for(let yy=12;yy<H;yy+=46){x.beginPath();x.moveTo(0,yy);x.lineTo(9,yy);x.moveTo(W-9,yy);x.lineTo(W,yy);x.stroke();}
    x.fillStyle=C.asphalt;x.fillRect(8,30,W-16,H-36);                                // asphalt slab
    for(let i=0;i<26;i++){x.globalAlpha=.10+rnd()*.12;x.fillStyle=rnd()<.5?C.asphaltWarm:C.patch;x.beginPath();x.ellipse(15+rnd()*(W-30),40+rnd()*(H-50),14+rnd()*40,8+rnd()*24,rnd()*3,0,7);x.fill();}
    x.globalAlpha=.55;x.fillStyle=C.patch;x.fillRect(300,300,46,30);x.fillRect(40,250,30,22);x.globalAlpha=1;                   // old patch jobs
    x.fillStyle=C.speck;for(let i=0;i<3200;i++){x.globalAlpha=.2+rnd()*.35;x.fillRect(8+rnd()*(W-16),30+rnd()*(H-36),.5+rnd(),.5+rnd());}x.globalAlpha=1;
    x.strokeStyle=C.crack;x.lineWidth=.7;x.globalAlpha=.45;[[22,360,8],[372,60,7],[330,372,6],[30,90,6]].forEach(([cx,cy,n])=>{x.beginPath();x.moveTo(cx,cy);for(let k=0;k<n;k++){cx+=(rnd()-.5)*22;cy+=(rnd()-.5)*16;x.lineTo(cx,cy);}x.stroke();});x.globalAlpha=1;
    x.globalAlpha=.55;x.fillStyle=C.paint;x.fillRect(...COURT.lines.lane);x.globalAlpha=1;                                             // faded lane paint
    x.strokeStyle=C.line;x.lineWidth=2.2;x.lineCap='butt';const K=COURT.lines,lines=()=>{x.strokeRect(...K.outer);x.strokeRect(...K.lane);x.beginPath();x.arc(h.x,h.y,arc,0,Math.PI);x.stroke();x.beginPath();x.arc(K.ft.x,K.ft.y,K.ft.r,0,Math.PI);x.stroke();};
    lines();   // lines stay crisp; wear is drawn as small asphalt flecks over them
    x.fillStyle=C.asphalt;for(let i=0;i<260;i++){x.globalAlpha=.35+rnd()*.35;const t=rnd();let px,py;
      if(t<.55){const a=rnd()*Math.PI;px=h.x+Math.cos(a)*arc;py=h.y+Math.sin(a)*arc;}else if(t<.8){px=K.outer[0]+rnd()*K.outer[2];py=rnd()<.5?K.outer[1]:K.outer[1]+K.outer[3];}else{px=rnd()<.5?K.lane[0]:K.lane[0]+K.lane[2];py=K.lane[1]+rnd()*K.lane[3];}x.fillRect(px-.8,py-.8,.7+rnd()*1.2,.7+rnd()*1.2);}x.globalAlpha=1;}
  const tex=new T.CanvasTexture(tc);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const floor=new T.Mesh(new T.PlaneGeometry(W,H/sinP),new T.MeshLambertMaterial({map:tex}));floor.rotation.x=-Math.PI/2;floor.position.set(W/2,0,(H/2)/sinP);scene.add(floor);
  // --- neighborhood dressing outside the playable area: chain-link fence behind the baseline, a corner light pole
  {const fc=document.createElement('canvas');fc.width=64;fc.height=64;const x=fc.getContext('2d');x.strokeStyle=C.fenceWire;x.lineWidth=2;for(let k=-64;k<128;k+=16){x.beginPath();x.moveTo(k,0);x.lineTo(k+64,64);x.moveTo(k+64,0);x.lineTo(k,64);x.stroke();}
    const ft=new T.CanvasTexture(fc);ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(W/14,4);const fz=6/sinP,fh=58;
    const mesh=new T.Mesh(new T.PlaneGeometry(W,fh),new T.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false,side:T.DoubleSide,color:C.fence}));mesh.position.set(W/2,fh/2,fz);scene.add(mesh);
    for(let px=4;px<=W;px+=58){const post=new T.Mesh(new T.CylinderGeometry(1.1,1.1,fh+4,5),M(C.post));post.position.set(px,(fh+4)/2,fz);scene.add(post);}
    const rail=new T.Mesh(new T.BoxGeometry(W,1.6,1.6),M(C.post));rail.position.set(W/2,fh+3,fz);scene.add(rail);
    const lp=new T.Mesh(new T.CylinderGeometry(1.6,2.2,150,6),M(C.lamp));lp.position.set(14,75,8/sinP);scene.add(lp);}
  // --- hoop (rim registered to the game rim at (h.x,h.y))
  const rimC=G(h.x,h.y,VIS.rimH);
  const rim=new T.Mesh(new T.TorusGeometry(9,1.2,6,18),M(C.rim));rim.rotation.x=Math.PI/2;rim.position.copy(rimC);scene.add(rim);
  const net=new T.Mesh(new T.CylinderGeometry(8.6,5.4,10,10,1,true),new T.MeshBasicMaterial({color:C.net,wireframe:true,transparent:true,opacity:.75}));net.position.set(rimC.x,rimC.y-5.5,rimC.z);scene.add(net);
  const bz=rimC.z-11,board=new T.Mesh(new T.BoxGeometry(36,23,1.6),M(C.board));board.position.set(rimC.x,VIS.rimH+9,bz);scene.add(board);
  const sq=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(13,10,.2)),new T.LineBasicMaterial({color:C.boardLine}));sq.position.set(rimC.x,VIS.rimH+5,bz+.9);scene.add(sq);
  const edge=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(36,23,1.6)),new T.LineBasicMaterial({color:C.boardLine}));edge.position.copy(board.position);scene.add(edge);
  const poleBase=new T.Vector3(rimC.x,0,14/sinP),ph=VIS.rimH+16,pole=new T.Mesh(new T.CylinderGeometry(2.2,2.6,ph,8),M(C.pole));pole.position.set(poleBase.x,ph/2,poleBase.z);scene.add(pole);
  {const a=new T.Vector3(rimC.x,ph-2,poleBase.z),b=new T.Vector3(rimC.x,VIS.rimH+9,bz-1),L=a.distanceTo(b),arm=new T.Mesh(new T.BoxGeometry(3,3,L),M(C.pole));arm.position.copy(a).lerp(b,.5);arm.lookAt(b);scene.add(arm);}
  // --- one shared modular low-poly body
  const box=(w,hh,d,col,taper)=>{const gm=new T.BoxGeometry(w,hh,d);if(taper){const p=gm.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<0){p.setX(i,p.getX(i)*taper[0]);p.setZ(i,p.getZ(i)*taper[1]);}gm.computeVertexNormals();}return new T.Mesh(gm,M(col));};
  const numTex=n=>{const c2=document.createElement('canvas');c2.width=c2.height=64;const x=c2.getContext('2d');x.fillStyle=C.num;x.font='900 44px system-ui,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),32,36);const t=new T.CanvasTexture(c2);return t;};
  const players=[0,1,2,3,4,5].map(i=>{
    const ro=ROSTER[i],team=i<3?0:1,jer=team?C.red:C.blue,skin=C.skin[ro.skin];
    const root=new T.Group(),hips=new T.Group();root.add(hips);hips.position.y=26;
    const shorts=box(12.6,7.5,7.6,jer,[1.05,1.05]);shorts.position.y=-2.6;hips.add(shorts);
    const legs=[-1,1].map(sd=>{const hip=new T.Group();hip.position.set(sd*3.3,0,0);hips.add(hip);
      const sl=box(5.4,6.5,5.6,jer);sl.position.y=-3.2;hip.add(sl);const th=box(4.1,11,4.3,skin,[.9,.9]);th.position.y=-5.5;hip.add(th);
      const knee=new T.Group();knee.position.y=-11;hip.add(knee);const sh=box(3.6,11,3.8,skin,[.85,.85]);sh.position.y=-5.5;knee.add(sh);
      const sock=box(3.9,4.4,4.1,C.sock);sock.position.y=-9;knee.add(sock);
      const ankle=new T.Group();ankle.position.y=-11;knee.add(ankle);const up=box(5.8,3.4,10.2,jer);up.position.set(0,-1.6,1.9);ankle.add(up);
      const sole=box(6.4,1.7,11.4,C.sole);sole.position.set(0,-3.4,2);ankle.add(sole);return {hip,knee,ankle};});
    const spine=new T.Group();hips.add(spine);
    const chest=box(14.6,17,7.6,jer,[.82,.86]);chest.position.y=9;spine.add(chest);
    const nf=new T.Mesh(new T.PlaneGeometry(6.4,6.4),new T.MeshBasicMaterial({map:numTex(ro.jersey),transparent:true}));nf.position.set(0,9.6,3.95);spine.add(nf);
    const nb=nf.clone();nb.position.set(0,10.6,-3.95);nb.rotation.y=Math.PI;spine.add(nb);
    const nk=box(3.4,3.4,3.4,skin);nk.position.y=18.6;spine.add(nk);
    const head=new T.Group();head.position.y=24.2;spine.add(head);const hd=box(6.6,8,7,skin,[.86,.86]);head.add(hd);
    [-1,1].forEach(sd=>{const e=box(1.2,.7,.3,C.eye);e.position.set(sd*1.5,.9,3.55);head.add(e);const ear=box(1,2,1.6,skin);ear.position.set(sd*3.5,0,0);head.add(ear);});
    const nose=box(1,1.6,1,C.nose);nose.position.set(0,-.4,3.8);head.add(nose);
    if(ro.hair===0){const top=box(7.2,2.4,7.6,C.hair);top.position.y=3.6;head.add(top);const bk=box(7.2,4.5,1.4,C.hair);bk.position.set(0,1.4,-3.5);head.add(bk);}
    else{[[0,4.6,0],[2.4,4,1.4],[-2.4,4,1.4],[2.6,4.2,-1.6],[-2.6,4.2,-1.6],[0,4.4,-2.8],[0,3.8,2.6],[3.3,2.2,-.6],[-3.3,2.2,-.6],[0,2.2,-3.6]].forEach(q=>{const k=new T.Mesh(new T.IcosahedronGeometry(2.1,0),M(C.hair));k.position.set(...q);head.add(k);});}
    const arms=[-1,1].map(sd=>{const sh=new T.Group();sh.position.set(sd*8.1,15.6,0);spine.add(sh);const ua=box(3.7,10,3.9,skin,[.85,.85]);ua.position.y=-5;sh.add(ua);
      const el=new T.Group();el.position.y=-10;sh.add(el);const fa=box(3.3,9,3.5,skin,[.85,.85]);fa.position.y=-4.5;el.add(fa);const hand=box(3.5,3.6,2.8,skin);hand.position.y=-10.4;el.add(hand);return {sh,el,hand};});
    const blob=new T.Mesh(new T.CircleGeometry(10.5,18),new T.MeshBasicMaterial({color:C.shadow,transparent:true,opacity:.3,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.y=.15;scene.add(blob);
    root.scale.setScalar(VIS.scale);scene.add(root);
    return {i,root,hips,spine,head,legs,arms,blob,yaw:team?0:Math.PI,ph:0,dp:i*.7,prev:null,sp:0,vx:0,vy:0,tw:0,hw:0,pose:{c:0,sw:0,out:0,up:0,fwd:0,bend:0,lean:0,hop:0,gat:0,fin:0}};});
  // --- markers
  const ring=(r1,r2,col,op)=>{const m=new T.Mesh(new T.RingGeometry(r1,r2,32),new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=.3;m.renderOrder=2;scene.add(m);return m;};
  const ctrlRing=ring(11,14.5,C.control,.95),tgtRing=ring(11,13.5,C.target,.9);
  const chev=new T.Mesh(new T.ConeGeometry(3.4,6,4),new T.MeshBasicMaterial({color:C.control,depthTest:false}));chev.rotation.x=Math.PI;chev.renderOrder=20;scene.add(chev);
  // --- the one ball
  const ball=new T.Group(),bm=new T.Mesh(new T.IcosahedronGeometry(5.6,1),M(C.ball,{shininess:12}));ball.add(bm);
  [0,1].forEach(k=>{const s2=new T.Mesh(new T.TorusGeometry(5.65,.38,4,18),M(C.seam));s2.rotation[k?'y':'x']=Math.PI/2;ball.add(s2);});scene.add(ball);
  const halo=new T.Mesh(new T.RingGeometry(6.4,7.6,20),new T.MeshBasicMaterial({color:C.halo,transparent:true,opacity:.55,depthTest:false}));halo.renderOrder=19;scene.add(halo); // faint outline keeps the ball findable in a crowd
  const bshadow=new T.Mesh(new T.CircleGeometry(5.5,14),new T.MeshBasicMaterial({color:C.shadow,transparent:true,opacity:.35,depthWrite:false}));bshadow.rotation.x=-Math.PI/2;bshadow.position.y=.2;scene.add(bshadow);
  // --- per-frame
  let last=performance.now(),lastCtrl=-1,ctrlT=9,fl=null,flStart=null,flD0=1,ballPos=new T.Vector3();const v=new T.Vector3(),v2=new T.Vector3();
  const lerpA=(a,b,k)=>{let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*k;};
  const yawTo=(dx,dy)=>Math.atan2(dx,dy/sinP);
  const lay={i:-1,ok:false,rel:false,f:null,snap:null};   // layup selector, decided at gather start, shown at release
  const clampA=(a,m)=>Math.max(-m,Math.min(m,a)),wrapA=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const mix=(a,b,w)=>a+(b-a)*w;
  function pose(P,dt){
    const p=g.p[P.i];P.root.visible=P.blob.visible=!p.off;if(p.off)return;
    if(P.prev&&dt>0){const vx=(p.x-P.prev.x)/dt,vy=(p.y-P.prev.y)/dt,k=Math.min(1,dt*10);P.vx+=(vx-P.vx)*k;P.vy+=(vy-P.vy)*k;}P.prev={x:p.x,y:p.y};
    P.sp=Math.hypot(P.vx,P.vy);const snap=P.sp>400;if(snap){P.sp=0;P.vx=P.vy=0;P.tw=P.hw=0;}   // teleports (resets) are not runs: snap facing, neutral head
    const live=g.active&&!g.win&&!g.wait,carrier=P.i===g.carry&&!g.wait,def=p.team!==g.possession&&g.active&&!g.win,offBall=!carrier&&p.team===g.possession&&g.active&&!g.win&&!g.wait;
    const f=g.flight,shooting=carrier&&(!!g.shot||!!g.windup),follow=f&&f.kind==='shot'&&carrier&&f.elapsed<.4,passing=f&&f.kind==='pass'&&carrier&&f.elapsed<.25,
      catching=f&&(f.kind==='pass'||f.kind==='reb')&&f.to===P.i,ck=checkPhase(),checker=ck&&ck.checker===P.i,handler=ck&&ck.handler===P.i,held=carrier&&!f&&!ck&&(g.pickedUp||!g.active);
    const isLay=lay.i===P.i&&lay.ok,gather=isLay&&shooting,finish=isLay&&lay.rel&&!!f&&f===lay.f&&f.elapsed<.45,ready=offBall&&P.sp<VIS.offBallDrift&&!catching;
    const t={c:checker?.05:def?VIS.crouch:carrier&&!shooting&&!held?.22:ready?.15:0,sw:Math.min(1,P.sp/90),out:def&&!checker?1:0,up:(shooting||follow)&&!isLay?1:0,fwd:checker?(ck.toss?1:.7):handler?(ck.toss?.85:.45):passing?1:catching?.85:held||gather?.7:ready?.45:0,
      bend:shooting&&!isLay?1:0,lean:carrier&&P.sp>20?.25:0,hop:follow&&!isLay?Math.sin(Math.PI*Math.min(1,f.elapsed/.4)):0,gat:gather?1:0,fin:finish?Math.sin(Math.PI*Math.min(1,f.elapsed/.45)):0};
    if(def)t.sw*=.55;const k=Math.min(1,dt*12);for(const key in t)P.pose[key]+=(t[key]-P.pose[key])*k;const q=P.pose;
    // hips/feet. Every target is validated: no stale/absent ball, never your own ball, nothing closer than faceMinDist -> hold last facing.
    const ballLive=ball.visible&&!g.wait&&!g.win,ownBall=!f&&!ck&&P.i===g.carry,bc=g.p[g.carry],mate=g.p[P.i<3?P.i+3:P.i-3],bgx=ballPos.x,bgy=ballPos.z*sinP;
    let tx=null,ty=null;const tgtIf=(x,y)=>{if(Math.hypot(x-p.x,y-p.y)>=VIS.faceMinDist){tx=x;ty=y;}};
    if(g.wait||g.win){}                                                                   // dead ball: hold facing
    else if(checker){tgtIf(bc.x,bc.y);}else if(handler){tgtIf(mate.x,mate.y);}             // check: face each other
    else if(catching&&f){tgtIf(f.x,f.y);}
    else if(def){if(P.sp>110)tgtIf(p.x+P.vx,p.y+P.vy);else if(!mate.off)tgtIf(mate.x,mate.y);else tgtIf(bc.x,bc.y);}
    else if(carrier){if(shooting||follow||finish||P.sp<14)tgtIf(h.x,h.y);else tgtIf(p.x+P.vx,p.y+P.vy);}
    else if(offBall&&P.sp>=VIS.offBallDrift)tgtIf(p.x+P.vx,p.y+P.vy);
    else if(ballLive&&!ownBall)tgtIf(bgx,bgy);
    if(tx!==null)P.yaw=lerpA(P.yaw,yawTo(tx-p.x,ty-p.y),snap?1:Math.min(1,dt*(def?7:10)));P.yaw=wrapA(P.yaw);
    // upper torso + head: only a visible, not-own, not-too-close ball / hoop on a gather / the pass target; else settle to neutral
    const px=p.x,pz=p.y/sinP;let look=null;
    if(!g.wait&&!g.win){if(carrier&&!ck){if(shooting||follow||finish)look=rimC;else if(g.target!==null)look=players[g.target].root.position;else if(passing)look=players[f.to].root.position;}
      else if(ballLive&&!ownBall&&g.active)look=ballPos;}
    if(look&&Math.hypot(look.x-px,look.z-pz)<VIS.lookMinDist)look=null;
    let tw=0,hw=0;if(look){const rel=wrapA(Math.atan2(look.x-px,look.z-pz)-P.yaw);tw=clampA(rel*.45,VIS.torsoTurn);hw=clampA(rel-tw,VIS.headTurn);}
    const rt=look?4.5+P.i*.55:VIS.settle,rh=look?7+P.i*.7:VIS.settle;P.tw+=(tw-P.tw)*Math.min(1,dt*rt);P.hw+=(hw-P.hw)*Math.min(1,dt*rh);
    P.ph+=P.sp*dt*VIS.strideRad;P.dp+=dt*2*Math.PI*VIS.dribbleHz*(live?1:0);
    const drift=carrier&&g.shot&&(g.shot.cls==='pull'||g.shot.cls==='fade'),stepping=Math.min(1,P.sp/50),s=Math.sin(P.ph),sw=q.sw*(.9-.3*q.c)*(drift?.65:1),wl=Math.max(q.gat,q.fin),wlL=q.gat>q.fin?wl*(1-.75*stepping):wl;
    P.root.position.set(p.x,q.hop*7+q.fin*13,pz);P.root.rotation.y=P.yaw;P.blob.position.set(p.x,.15,pz);P.blob.scale.setScalar(VIS.scale);
    P.hips.position.y=26-8*q.c+Math.abs(Math.cos(P.ph))*1.2*q.sw;
    P.spine.rotation.x=.32*q.c+q.lean-.1*q.up+.3*q.gat+.12*q.fin;P.spine.rotation.y=P.tw;P.head.rotation.y=P.hw;{let fz=0,lz=0;if(drift){const fw=P.vx*Math.sin(P.yaw)+(P.vy/sinP)*Math.cos(P.yaw),sd=P.vx*Math.cos(P.yaw)-(P.vy/sinP)*Math.sin(P.yaw);fz=clampA(fw/220,.3);lz=clampA(-sd/220,.25);}P.lx=(P.lx||0)+(fz-(P.lx||0))*Math.min(1,dt*10);P.lz=(P.lz||0)+(lz-(P.lz||0))*Math.min(1,dt*10);P.spine.rotation.x+=P.lx;P.spine.rotation.z=P.lz;}
    // layup: gather = stride step, ball at chest; finish = right-foot takeoff, left knee drive, right hand up to the rim
    const LG=[[-.7,.9,0],[.45,.55,.3]],LF=[[-1.55,1.9,0],[.15,.1,.45]],AG=[[-1,-.5,-.15],[-1,-.5,.15]],AF=[[-.9,-.6,-.25],[-2.95,-.1,.1]];
    P.legs.forEach((L,j)=>{const sd=j?1:-1,a=sd*s*sw*.8;let hx=-.95*q.c+a,kx=1.6*q.c+Math.max(0,sd*Math.cos(P.ph))*.9*sw,ax=-.65*q.c-.2*Math.max(0,-sd*s)*sw;
      if(wl>.01){const wf=q.fin/(q.fin+q.gat||1),tg=[0,1,2].map(n=>mix(LG[j][n],LF[j][n],wf));hx=mix(hx,tg[0],wlL);kx=mix(kx,tg[1],wlL);ax=mix(ax,tg[2],wlL);}
      L.hip.rotation.x=hx;L.hip.rotation.z=sd*.16*q.c;L.knee.rotation.x=kx;L.ankle.rotation.x=ax;});
    P.arms.forEach((A,j)=>{const sd=j?1:-1,dribbler=carrier&&!f&&!held&&!ck&&!shooting&&j===1&&live;
      let sx=-sd*s*sw*.7-.55*q.out-1.35*q.fwd-2.75*q.up,sz=sd*(.12+.72*q.out),ex=-.75*q.out-.35*q.fwd-1.1*q.bend*(1-q.hop);
      if(dribbler){sx=-.55;sz=sd*.22;ex=-.7-.35*Math.sin(P.dp);}
      if(wl>.01){const wf=q.fin/(q.fin+q.gat||1),tg=[0,1,2].map(n=>mix(AG[j][n],AF[j][n],wf));sx=mix(sx,tg[0],wl);ex=mix(ex,tg[1],wl);sz=mix(sz,tg[2],wl);}
      A.sh.rotation.x=sx;A.sh.rotation.z=sz;A.el.rotation.x=ex;});
  }
  function frame(paused,fixedDt){   // fixedDt: test harness only (steps the sim at 1/60 per call); normal play uses real frame time
    const now=performance.now(),dt=fixedDt||Math.min(.05,(now-last)/1000);last=now;if(paused){renderer.render(scene,cam);return;}   // menu open: frozen frame
    // layup selector: decided when the gather starts (Blue holds Shoot / Red winds up) from the shooter's recent visual motion
    const holder=(g.shot||g.windup)&&!g.wait?g.carry:-1;
    if(holder>=0&&lay.i!==holder){const P=players[holder],p=g.p[holder],dx=h.x-p.x,dy=h.y-p.y,d=Math.hypot(dx,dy)||1,sp=Math.hypot(P.vx,P.vy),dot=sp?(P.vx*dx+P.vy*dy)/(sp*d):0;
      Object.assign(lay,{i:holder,ok:g.shot?g.shot.cls==='layup':!g.pickedUp&&d<=VIS.layupRange&&sp>=VIS.layupMinSpeed&&dot>=VIS.layupDot,rel:false,f:null,snap:{d:+d.toFixed(1),sp:+sp.toFixed(1),dot:+dot.toFixed(2),picked:!!g.pickedUp}});}
    if(lay.i>=0&&!lay.rel&&g.flight&&g.flight.kind==='shot'){lay.rel=true;lay.f=g.flight;}
    if(lay.i>=0&&((lay.rel&&g.flight!==lay.f)||(!lay.rel&&holder<0&&!(g.flight&&g.flight.kind==='shot'))))Object.assign(lay,{i:-1,ok:false,rel:false,f:null});
    players.forEach(P=>pose(P,dt));scene.updateMatrixWorld(true);
    // controlled player: ring + chevron (pulse when control changes, e.g. on a rebound catch)
    if(g.control!==lastCtrl){lastCtrl=g.control;ctrlT=0;}ctrlT+=dt;
    const cp=g.p[g.control],show=!cp.off&&!g.win;ctrlRing.visible=chev.visible=show;
    if(show){const pul=1+.55*Math.max(0,1-ctrlT/.6)*Math.abs(Math.sin(ctrlT*14));ctrlRing.position.set(cp.x,.3,cp.y/sinP);ctrlRing.scale.setScalar(pul);
      chev.position.set(cp.x,players[g.control].root.position.y+44*VIS.scale+2*Math.sin(now/220),cp.y/sinP);chev.scale.setScalar(pul);}
    tgtRing.visible=g.target!==null&&!g.win;if(tgtRing.visible){const tp=g.p[g.target];tgtRing.position.set(tp.x,.3,tp.y/sinP);}
    // ball: flights continue from wherever the ball was drawn last frame; held ball rides the hands
    const f=g.flight;ball.visible=bshadow.visible=!g.wait&&!g.win;
    const handOf=(i,j=1)=>players[i].arms[j].hand.getWorldPosition(new T.Vector3());
    if(f){if(f!==fl){fl=f;flStart=ballPos.clone();flD0=Math.max(1,Math.hypot(f.x-g.p[f.to??g.carry].x,f.y-g.p[f.to??g.carry].y));}
      let end,k,arcH;if(f.kind==='pass'){end=handOf(f.to);k=1-Math.hypot(f.x-g.p[f.to].x,f.y-g.p[f.to].y)/flD0;arcH=6;}
      else if(f.kind==='shot'){end=rimC.clone().add(new T.Vector3(0,3,0));k=f.elapsed/f.duration;arcH=lay.ok&&lay.f===f?14:40;}
      else{end=handOf(f.to);k=f.elapsed/f.duration;arcH=22;}
      k=Math.max(0,Math.min(1,k));ballPos.copy(flStart).lerp(end,k);ballPos.y+=arcH*Math.sin(Math.PI*k);}
    else if(checkPhase()){fl=null;const ck=checkPhase(),A=handOf(ck.checker,0).lerp(handOf(ck.checker,1),.5),Bh=handOf(ck.handler,1);
      if(!ck.toss)ballPos.copy(A);else{ballPos.copy(A).lerp(Bh,ck.k);ballPos.y+=10*Math.sin(Math.PI*ck.k);}}
    else{fl=null;const P=players[g.carry],p=g.p[g.carry];
      if(g.pickedUp||g.shot||g.windup||!g.active){const a=handOf(g.carry,0),b=handOf(g.carry,1);ballPos.copy(a).lerp(b,.5);v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).multiplyScalar(3);ballPos.add(v);if(g.shot||g.windup)ballPos.y+=4;}
      else{const hd=handOf(g.carry,1);v.set(Math.sin(P.yaw),0,Math.cos(P.yaw)).multiplyScalar(4);ballPos.set(hd.x+v.x,0,hd.z+v.z);const db=5.6+(Math.max(6,hd.y-4)-5.6)*Math.abs(Math.cos(P.dp/2)),bl=g.goFlash>0?g.goFlash/CFG.goFlash:0;ballPos.y=db;if(bl>0){ballPos.lerp(hd,bl);}if(bl>0)P.dp=0;}}
    ball.position.copy(ballPos);halo.visible=ball.visible;halo.position.copy(ballPos);halo.quaternion.copy(cam.quaternion);ball.rotation.x+=dt*6;bshadow.position.set(ballPos.x,.2,ballPos.z);bshadow.scale.setScalar(Math.max(.45,1-ballPos.y/120));
    renderer.render(scene,cam);
  }
  const fit=()=>{const r=canvas.getBoundingClientRect();if(r.width)renderer.setSize(r.width,r.height,false);};fit();new ResizeObserver(fit).observe(st);
  // test/diagnostic helpers (read-only): project a world point to CSS px inside the court canvas
  const toCss=w3=>{const p=w3.clone().project(cam),r=canvas.getBoundingClientRect();return [(p.x+1)/2*r.width,(1-p.y)/2*r.height];};
  return {frame,renderer,scene,cam,version:'three r'+T.REVISION,
    feetCss:i=>toCss(new T.Vector3(g.p[i].x,0,g.p[i].y/sinP)),rimCss:()=>toCss(rimC),ballCss:()=>toCss(ball.position),ballWorld:()=>ball.position.clone(),
    torsoCss:i=>toCss(players[i].spine.localToWorld(new T.Vector3(0,9,0))),visibleBalls:()=>scene.children.filter(o=>o===ball&&o.visible).length,
    markerCss:()=>ctrlRing.visible?toCss(ctrlRing.position):null,targetCss:()=>tgtRing.visible?toCss(tgtRing.position):null,
    bodyCss:i=>{const P=players[i],pts=[P.arms[0].sh,P.arms[1].sh,P.arms[0].hand,P.arms[1].hand].map(o=>toCss(o.getWorldPosition(new T.Vector3())));const xs=pts.map(q=>q[0]);return Math.max(...xs)-Math.min(...xs);},
    yaw:i=>players[i].yaw,checkCss:()=>{const ck=checkPhase();return ck?toCss(ball.position):null;},
    actors:()=>players.filter(P=>P.root.visible).length,
    lookInfo:i=>{const P=players[i],p=g.p[i],px=p.x,pz=p.y/sinP,yw=(x,z)=>Math.atan2(x-px,z-pz),mi=i<3?i+3:i-3;
      return {body:P.yaw,torso:P.tw,head:P.hw,headWorld:P.yaw+P.tw+P.hw,toBall:yw(ball.position.x,ball.position.z),toMate:yw(g.p[mi].x,g.p[mi].y/sinP),toHoop:yw(rimC.x,rimC.z),
        toTarget:g.target!==null?yw(g.p[g.target].x,g.p[g.target].y/sinP):null,ready:P.pose.fwd,gat:P.pose.gat,fin:P.pose.fin,hop:P.root.position.y};},
    layState:()=>({i:lay.i,ok:lay.ok,rel:lay.rel,snap:lay.snap}),
    meshes:()=>{let n=0;scene.traverse(o=>{if(o.isMesh)n++;});return n;},drawCalls:()=>renderer.info.render.calls};
}
