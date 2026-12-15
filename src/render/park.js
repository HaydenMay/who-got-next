'use strict';
// The Park • Circuit only. Read the linked Blender meshes once, batching by
// finish. Baked surfaces use a private seed, never the simulation RNG.
function buildLatePark(T,W,H,sinP,aniso){
  const set=new T.Group();set.name='Late afternoon';
  const rows=WGN.parkData,byName=name=>rows.find(r=>r[0]===name);
  let seed=4321;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const context=(w,h)=>{
    const el=document.createElement('canvas');el.width=w;el.height=h;
    return el.getContext('2d');
  };
  const texture=x=>{const t=new T.CanvasTexture(x.canvas);t.anisotropy=aniso;return t;};
  const noise=context(256,256),pixels=noise.createImageData(256,256);
  for(let i=0;i<pixels.data.length;i+=4){
    const v=rand()*255;pixels.data.set([v,v,v,255],i);
  }
  noise.putImageData(pixels,0,0);
  function grain(x,w,h,amount){
    x.save();x.globalCompositeOperation='overlay';x.globalAlpha=amount;
    for(let a=0;a<x.canvas.width;a+=w)for(let b=0;b<x.canvas.height;b+=h)
      x.drawImage(noise.canvas,a,b,w,h);
    x.restore();
  }
  function line(x,a,b,u,v,width,color){
    x.strokeStyle=color;x.lineWidth=width;x.beginPath();x.moveTo(a,b);x.lineTo(u,v);x.stroke();
  }
  function asphalt(){
    const k=3,x=context(W*k,H*k);x.save();x.scale(k,k);
    const light=x.createLinearGradient(0,0,W,H*.48);
    for(const [t,col] of [[0,'#936e58'],[.16,'#72605c'],[.54,'#575259'],[1,'#474850']])light.addColorStop(t,col);
    x.fillStyle=light;x.fillRect(0,0,W,H);
    // Draw complete islands, including both arcs, directly from the exported
    // Blender faces. One atlas avoids depth fighting and separate line draws.
    for(const [,kind,,colors,p,f] of rows)if(kind==='paint'){
      x.fillStyle='#'+colors[0];x.globalAlpha=colors[0]==='b7654b' ? .89 : .92;
      x.beginPath();
      for(let i=0;i<f.length;i+=4){
        for(let j=0;j<3;j++){
          const at=f[i+j]*3;
          x[j?'lineTo':'moveTo'](p[at]/100,p[at+2]*sinP/100);
        }
        x.closePath();
      }
      x.fill();
    }
    x.globalAlpha=1;
    // Broken edge, rubber scuffs and fine weather checking. Keep the middle quiet.
    for(let i=0;i<440;i++){
      const u=rand()*W,v=rand()*H;
      line(x,u,v,u+rand()*5,v+rand()*3-1.5,.2+rand()*.63,rand()<.8?'#251b2421':'#e6bf941a');
    }
    for(const [a,b] of [[13,236],[92,389],[381,39],[408,301],[57,31],[266,361]]){
      let u=a,v=b;
      for(let j=0;j<11;j++){
        const m=u+(a>205?-1:1)*rand()*4,n=v+(rand()-.51)*9;
        line(x,u,v,m,n,.32,'#271f2a7a');u=m;v=n;
      }
    }
    // The side fence casts longer bands across the warm edge of the slab.
    const shade='#241c295e',dx=1.4,dz=.54;
    for(const [u,,z] of byName('Galvanized posts')[2]){
      if(u>W-5)continue;
      line(x,u,z*sinP,u+52*dx,(z+52*dz)*sinP,2,shade);
    }
    for(const y of [2,51]){
      const a=2+y*dx,b=(13+y*dz)*sinP;
      line(x,a,b,W,b,1.28,shade);line(x,a,b,a,H,1.35,shade);
    }
    x.save();x.beginPath();x.rect(5,15,68,H-17);x.clip();
    for(let i=-40;i<H;i+=4){
      line(x,3,i,75,i+77,.38,'#1e182327');line(x,3,i+50,75,i+1,.38,'#1e182327');
    }
    x.restore();
    // Project the welded standard, boom and board with the same sun vector.
    const bx=W/2,rz=byName('Rim')[2][0][2],by=byName('Board')[2][0][1];
    line(x,bx,24*sinP,bx+58*dx,(24+58*dz)*sinP,7,shade);
    line(x,bx+58*dx,(24+58*dz)*sinP,bx+by*dx,(rz-11+by*dz)*sinP,5,shade);
    x.beginPath();
    for(const [u,v] of [[-18,-11],[18,-11],[18,11],[-18,11]])
      x.lineTo(bx+u+(by+v)*dx,(rz-11+(by+v)*dz)*sinP);
    x.closePath();x.fillStyle=shade;x.fill();
    // Soft leaves across the outer corners, no point-light decals.
    for(let j=0;j<46;j++){
      const u=rand()<.6?rand()*66:W-rand()*40,v=rand()*H;
      for(let i=0;i<42;i++){
        x.beginPath();x.ellipse(u+(rand()-.5)*34,v+(rand()-.5)*23,rand()*5,rand()*2,rand()*pi,0,2*pi);
        x.fillStyle='#1c182413';x.fill();
      }
    }
    for(let i=0;i<6400;i++){
      x.fillStyle=rand()<.82?'#3127353c':'#fff6db26';
      x.fillRect(rand()*W,rand()*H,.12+rand()*.78,.12+rand()*.54);
    }
    x.restore();
    grain(x,5900,5900,.105);grain(x,1152,1152,.083);grain(x,256,256,.17);
    return texture(x);
  }
  const pi=Math.PI;
  function chain(){
    const x=context(128,128);
    for(let i=-128;i<=128;i+=32){
      for(const j of [-1,1]){
        line(x,i,0,i+128*j,128,3.2,'#322b2cf5');
        line(x,i-1,0,i-1+128*j,128,1.5,'#f5d7a7ee');
      }
    }
    const t=texture(x);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
  }
  function leaves(){
    const x=context(512,384);
    // Small tapered leaf clusters on intersecting boughs. Different elevations
    // catch the light so the canopy stays legible against the path.
    for(let i=0;i<172;i++){
      const a=i*2.4,r=Math.sqrt(rand()),cx=256+205*r*Math.cos(a),cy=192+143*r*Math.sin(a);
      const value=30+(1-cy/384)*47+(1-cx/512)*15+rand()*44;
      for(let j=0;j<94;j++){
        const t=rand()*2*pi,b=Math.sqrt(rand()),u=cx+47*b*Math.cos(t),v=cy+36*b*Math.sin(t);
        const f=Math.round(value+(cy-v)*.64+rand()*39);
        x.fillStyle='rgb('+f+','+Math.round(f*.96)+','+Math.round(f*.55)+')';
        x.beginPath();x.ellipse(u,v,3+rand()*7,1+rand()*3.4,t,0,2*pi);x.fill();
      }
    }
    return texture(x);
  }
  function meadow(){
    const x=context(1024,800);
    x.save();x.scale(1024/1700,800/1330);x.translate(650,620);
    const wash=x.createLinearGradient(-200,-180,450,55);
    wash.addColorStop(0,'#675638');wash.addColorStop(.3,'#918047');wash.addColorStop(1,'#535333');
    x.fillStyle=wash;x.fillRect(-650,-620,1700,1330);
    const [, , , ,v]=byName('Footpath');
    for(let i=0;i<v.length;i+=12){
      x.beginPath();
      for(let j=i;j<i+12;j+=3)x.lineTo(v[j]/100,v[j+2]/100);
      x.closePath();x.fillStyle='#b49372';x.fill();x.strokeStyle='#b49372';x.stroke();
    }
    for(const [u,,z,k] of byName('Bark')[2]){
      // Anchor every trunk. Offset broken crown shadows onto the path.
      line(x,u,z,u+85*k,z+34*k,9*k,'#251d235f');
      for(let i=0;i<54;i++){
        x.fillStyle='#1c1a2717';x.beginPath();
        x.ellipse(u+(rand()-.5)*92*k+109*k,z+(rand()-.5)*87*k+38*k,26*k,13*k,.36,0,2*pi);x.fill();
      }
    }
    x.restore();
    grain(x,3800,3800,.28);grain(x,256,256,.29);
    for(let i=0;i<16000;i++){
      const a=rand()*1024,b=rand()*800;
      line(x,a,b,a+rand()*2,b-1,1,rand()<.65?'#30282056':'#d5bc745e');
    }
    return texture(x);
  }
  const maps={slab:asphalt(),weave:chain(),leaves:leaves(),grass:meadow()};
  const batches={},normal=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3();
  const sun=new T.Vector3(-1.4,1,-.54).normalize();
  for(const [name,kind,origins,palette,p,f] of rows){
    if(kind==='paint'||kind==='path')continue;
    const {pos,col,uv}=batches[kind]??={pos:[],col:[],uv:[]};
    const colors=palette.map(c=>new T.Color('#'+c));
    const vertices=[];
    for(let i=0;i<p.length;i+=3)vertices.push(new T.Vector3(p[i]/100,p[i+1]/100,p[i+2]/100));
    if(name==='Rim')set.userData.rim=origins[0];
    for(const [ox,oy,oz,size=1] of origins){
      const warmth=Math.min(1,Math.max(0,(390-ox)/510)),hue=.72+rand()*.44;
      for(let i=0;i<f.length;i+=4){
        const a=vertices[f[i]],b=vertices[f[i+1]],c=vertices[f[i+2]],color=colors[f[i+3]];
        normal.crossVectors(v1.subVectors(b,a),v2.subVectors(c,a)).normalize();
        const k=Math.max(0,normal.dot(sun));
        for(let j=0;j<3;j++){
          const q=vertices[f[i+j]],x=ox+q.x*size,y=oy+q.y*size,z=oz+q.z*size;
          pos.push(x,y,z);
          if(kind==='slab'){uv.push(x/W,1-z*sinP/H);continue;}
          if(kind==='grass'){uv.push((x+650)/1700,1-(z+620)/1330);continue;}
          if(kind==='weave'){
            uv.push((name==='Rear weave'?x:z)/15,y/15);
            const t=1-Math.min(1,x/W);col.push(.6+1.32*t,.6+.62*t,.66+.15*t);continue;
          }
          if(kind==='leaves'){
            const id=f[i+j]%4;uv.push(+(id===1||id===2),+(id>=2));
            const t=hue*(.44+.4*Number(id>=2)+.18*warmth)*(1+Math.min(0,oz)*.00086);
            col.push(t*(.8+.58*warmth),t*(.94+.08*warmth),t*(.98-.34*warmth));continue;
          }
          if(kind==='bank'){col.push(.18,.19,.135);continue;}
          const cast=name==='Rim' ? .52+.58*Math.max(0,normal.y):name==='Board'||kind==='cord'?1:.72;
          const glow=kind==='bark'?1.12:1;
          col.push(color.r*(cast+k*1.15*glow),color.g*(cast+k*.84),color.b*(cast+k*.56));
        }
      }
    }
  }
  // Standard Three distance LOD for the landscaping outside the slab.
  // The fixed gameplay eye is 1500 units away and its entire footprint is
  // the slab. Avoid submitting off-court trees, path and banks at that range.
  const edge=new T.LOD(),grove=new T.Group();
  edge.name='Perimeter';edge.position.set(W/2,0,H/2/sinP);
  grove.position.copy(edge.position).multiplyScalar(-1);
  edge.addLevel(grove,0);edge.addLevel(new T.Group(),1100);set.add(edge);
  for(const [kind,batch] of Object.entries(batches)){
    const geo=new T.BufferGeometry(),opt={side:T.DoubleSide};
    geo.setAttribute('position',new T.Float32BufferAttribute(batch.pos,3));
    if(batch.uv.length){geo.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));opt.map=maps[kind];}
    if(batch.col.length){geo.setAttribute('color',new T.Float32BufferAttribute(batch.col,3));opt.vertexColors=true;}
    if(kind==='leaves')opt.alphaTest=.44;
    if(kind==='cord')opt.wireframe=true;
    if(kind==='weave'){opt.transparent=true;opt.depthWrite=false;opt.opacity=.94;}
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial(opt));mesh.name=kind;
    (['grass','leaves','bark','bank'].includes(kind)?grove:set).add(mesh);
  }
  // Keep the moving shadow on each existing disc. The disc's UV up is -Z.
  const mask=context(128,128);
  for(const [a,b,r,alpha] of [[64,64,23,.8],[81,71,27,.59],[97,77,23,.53]]){
    const g=mask.createRadialGradient(a,b,0,a,b,r);
    g.addColorStop(0,'rgba(255,255,255,'+alpha+')');g.addColorStop(1,'#ffffff00');
    mask.fillStyle=g;mask.fillRect(0,0,128,128);
  }
  return {set,shadow:texture(mask)};
}
