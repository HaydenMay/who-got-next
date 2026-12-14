'use strict';
// Bake the linked Blender instances into two static draws. Layer 1 is the
// cutaway portion, visible only from the interior. Axes are X, up, depth.
function recStructure(T,set,cx,wz,surfaces){
  const setMesh=(geo,material,name,inside)=>{
    const m=new T.Mesh(geo,material);m.name=name;m.layers.set(inside?1:2);
    m.position.set(cx,0,wz);set.add(m);return m;
  };
  const batches=[[],[]],rgb=[[],[]],normal=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3();
  for(const [name,layer,origins,palette,points,faces,uv] of WGN.recRoom){
    if(uv.length||['Rim','Glass','Net'].includes(name)){
      const geo=new T.BufferGeometry(),indices=[];
      geo.setAttribute('position',new T.Float32BufferAttribute(points.map(x=>x/100),3));
      for(let i=0;i<faces.length;i+=4)indices.push(faces[i],faces[i+1],faces[i+2]);
      geo.setIndex(indices);geo.computeVertexNormals();
      let mat;
      if(uv.length){
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        mat=new T.MeshBasicMaterial({map:surfaces[name]});
      }else{
        const color='#'+palette[0];
        if(name==='Net')mat=new T.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity:.75});
        if(name==='Rim')mat=new T.MeshPhongMaterial({color,flatShading:true,shininess:5});
        if(name==='Glass')mat=new T.MeshLambertMaterial({color,transparent:true,opacity:.26,depthWrite:false});
      }
      const m=setMesh(geo,mat,name,layer);
      m.position.add(new T.Vector3(...origins[0]));
      if(name==='Glass')m.renderOrder=1;
      continue;
    }
    const colors=palette.map(k=>new T.Color('#'+k));
    const v=i=>new T.Vector3().fromArray(points,i*3).multiplyScalar(.01);
    for(let i=0;i<faces.length;i+=4){
      const a=v(faces[i]),b=v(faces[i+1]),c=v(faces[i+2]),id=faces[i+3];
      normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();
      const lamp=palette[id]==='f7f3ea'||palette[id]==='fff1cf',col=colors[id];
      const sun=.83+.19*normal.y+.09*normal.z-.08*normal.x;
      for(const [x,y,z] of origins)for(const p of [a,b,c]){
        const height=y+p.y,depth=z+p.z;
        const ao=.78+.22*Math.min(1,height/19);
        const light=lamp?1:ao*(sun+.07*Math.cos((depth-58)*Math.PI/48)+.11*Math.cos((x+p.x)*Math.PI/72));
        batches[layer].push(x+p.x,height,depth);
        rgb[layer].push(light*col.r,light*col.g,light*col.b);
      }
    }
  }
  batches.forEach((positions,i)=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb[i],3));
    setMesh(geo,new T.MeshBasicMaterial({vertexColors:true}),i?'Rafters':'Joinery',i);
  });
}

// Seeded surface finishes on Blender UVs. Coordinates use the same court
// units as the markings exported by rec_room.py. No gameplay state.
function buildGymSet(T,o){
  const V=WGN.venues.rec,{W,sinP,K}=o,set=new T.Group();set.name='gym';
  let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const tone=(hex,k)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))));return `rgb(${c})`;};
  const canvasTex=(w,hh,draw,s=4)=>{const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(hh*s);const x=c.getContext('2d');x.scale(s,s);draw(x);
    const t=new T.CanvasTexture(c);t.anisotropy=o.aniso;return t;};
  const F=V.floor,P=V.paint,Wl=V.wall,wz=Wl.y/sinP;
  const fwRoom=460,fhRoom=500*sinP,left=(W-fwRoom)/2;
  const floorTex=canvasTex(fwRoom,fhRoom,x=>{
    x.translate(-left,-Wl.y);
    const bottom=Wl.y+fhRoom,all=()=>x.fillRect(left,Wl.y,fwRoom,fhRoom);
    x.fillStyle=F.maple;all();
    let lastStart=0;
    for(let bx=left;bx<W-left;bx+=F.boardW){
      // Stagger courses and individual end joints. Grain follows each plank.
      let by=Wl.y-lastStart;lastStart=(lastStart+23+rnd()*19)%F.boardMin;
      while(by<bottom){
        const len=F.boardMin+rnd()*(F.boardMax-F.boardMin);
        x.fillStyle=tone(F.maple,1+(rnd()*2-1)*F.mapleVar);x.fillRect(bx,by,F.boardW+.25,len+.25);
        x.globalAlpha=F.grainA;x.strokeStyle=F.grain;
        for(let k=0;k<F.grainPerBoard;k++){
          const gx=bx+.45+rnd()*(F.boardW-.9);x.lineWidth=.12+rnd()*.48;x.beginPath();x.moveTo(gx,by);
          x.bezierCurveTo(gx+rnd(),by+len*.24,gx-rnd(),by+len*.61,gx+rnd()-.5,by+len);x.stroke();
        }
        x.globalAlpha=F.endA;x.fillStyle=F.seam;x.fillRect(bx,by+len-.35,F.boardW,.35);x.globalAlpha=1;by+=len;
      }
      x.globalAlpha=F.seamA;x.fillStyle=F.seam;x.fillRect(bx,Wl.y,.28,fhRoom);x.globalAlpha=1;
    }
    const [ox,oy,ow,oh]=K.outer;x.globalAlpha=P.borderA;x.fillStyle=P.border;
    x.fillRect(left,Wl.y,fwRoom,oy-Wl.y);x.fillRect(left,oy+oh,fwRoom,bottom-oy-oh);
    x.fillRect(left,oy,ox-left,oh);x.fillRect(ox+ow,oy,W-left-ox-ow,oh);
    x.globalAlpha=P.keyA;x.fillStyle=P.key;x.fillRect(...K.lane);x.globalAlpha=1;
    // Broad satin reflections of the two banks of fittings and the high windows.
    for(const cx of [W/2-133,W/2+133]){
      const sh=x.createLinearGradient(cx-55,0,cx+55,0);
      for(const [t,a] of [[0,'00'],[.35,'1e'],[.5,'31'],[.65,'1e'],[1,'00']])sh.addColorStop(t,F.sheen+a);
      x.fillStyle=sh;all();
    }
    for(let d=0;d<5;d++){
      const y=Wl.y+(d*96+15)*sinP;
      for(let j=0;j<190;j++){
        x.fillStyle=F.sheen;x.globalAlpha=rnd()*.115;
        x.fillRect(1+rnd()*42,y+rnd()*68,1+rnd()*18,.5+rnd()*1.6);
      }
    }
    x.globalAlpha=1;
    const rf=x.createLinearGradient(0,Wl.y,0,Wl.y+F.reflectLen);
    rf.addColorStop(0,F.reflect);rf.addColorStop(.21,F.reflect+'55');rf.addColorStop(1,F.reflect+'00');
    x.fillStyle=rf;all();
    const edge=x.createLinearGradient(left,0,W-left,0);
    for(const [t,a] of [[0,'ab'],[.025,'30'],[.13,'00'],[.88,'00'],[.97,'31'],[1,'ab']])edge.addColorStop(t,'#452719'+a);
    x.fillStyle=edge;all();
    x.shadowColor='#3a2119aa';x.shadowBlur=24;x.fillStyle='#52290c4a';
    for(const z of [177,313])x.fillRect(W/2+207,Wl.y+(z-65)*sinP,11,130*sinP);
    x.shadowBlur=0;
  });
  // A running bond with warm light from the pendant rows and darker
  // corners. Window reveals sit behind the physical sill and steel bars.
  const wall=(span,windows=false,layer=0)=>{
    const wh=Wl.h,map=canvasTex(span,wh,x=>{
      for(let j=0;j<wh/Wl.blockH;j++)for(let i=-1;i<span/Wl.blockW;i++){
        const l=(i+(j%2)/2)*Wl.blockW,t=wh-(j+1)*Wl.blockH;
        x.fillStyle=Wl.mortar;x.fillRect(l,t,Wl.blockW+.6,Wl.blockH+.6);
        x.fillStyle=tone(Wl.block,1+(rnd()-.5)*.054);x.fillRect(l+.34,t+.36,Wl.blockW-.35,Wl.blockH-.4);
        x.fillStyle='#fff9ee52';x.fillRect(l+.4,t+.4,Wl.blockW-.6,.32);
      }
      const band=x.createLinearGradient(0,0,0,wh);
      for(const [t,col] of [[0,'#301c1aaa'],[.15,'#63351935'],[.3,'#ffb9672b'],[.67,'#7d48231c'],[.97,'#2c15243e'],[1,'#251e27a8']])band.addColorStop(t,col);
      x.fillStyle=band;x.fillRect(0,0,span,wh);
      const side=x.createLinearGradient(0,0,span,0);
      for(const t of [0,1])side.addColorStop(t,'#3321216b');
      for(const t of [.07,.93])side.addColorStop(t,'#33212100');
      x.fillStyle=side;x.fillRect(0,0,span,wh);
      if(span===460){
        for(let i=0;i<span;i++){
          x.globalAlpha=.095*(1-Math.cos((i-span/2)*Math.PI/66.5));
          x.fillStyle='#491f15';x.fillRect(i,0,1,wh);
        }
        x.globalAlpha=1;
        if(!layer){x.shadowColor='#29151b';x.shadowBlur=18;x.fillStyle='#42333a';x.fillRect(0,wh-62,span,62);}
      }else{
        for(let i=10;i<span;i+=96){
          x.shadowColor='#4f3928a0';x.shadowBlur=15;x.fillStyle='#615042';x.fillRect(i-3,0,6,wh);
          if(!windows)continue;
          const t=wh-130,l=i+5;
          const sky=x.createLinearGradient(0,t,0,t+32);sky.addColorStop(0,'#a6c5db');sky.addColorStop(1,'#fff3d0');
          x.fillStyle=sky;x.fillRect(l,t,86,32);x.shadowBlur=0;
          x.save();x.beginPath();x.rect(l,t,86,32);x.clip();
          // Distant soft tree line, broken by mullions.
          for(let j=0;j<75;j++){
            const u=rnd()*86,horizon=23+6*Math.sin(u*.12+i);
            x.fillStyle=['#9396597a','#b9ae6780','#6b804e52','#fbe2a654'][j%4];
            x.beginPath();x.arc(l+u,t+horizon+12*rnd(),1+rnd()*8,0,2*Math.PI);x.fill();
          }
          x.restore();
        }
      }
    },2);
    return map;
  };
  recStructure(T,set,W/2,wz,{Maple:floorTex,Baseline:wall(460),Entry:wall(460,false,1),
    Windows:wall(500,true),'Bench wall':wall(500)});
  return {set};
}
