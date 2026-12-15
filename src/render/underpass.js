'use strict';
// One Blender set. Cache the canvas finishes on its meshes and retain the same
// scene objects across games and warm-ups. No sampling from the game RNG.
function buildUnderpass(T,aniso){
  const set=new T.Group(),rows=WGN.underpassData;
  set.name='The Underpass';
  let seed=3643;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  function surface(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
  }
  function map(x){const t=new T.CanvasTexture(x.canvas);t.anisotropy=aniso;return t;}
  const noise=surface(256,256),px=noise.createImageData(256,256);
  for(let i=0;i<px.data.length;i+=4){const v=rnd()*255;px.data.set([v,v,v,255],i);}
  noise.putImageData(px,0,0);
  function grit(x){
    x.save();x.globalCompositeOperation='overlay';
    for(const [sz,a] of [[5300,.075],[980,.105],[256,.24]]){
      x.globalAlpha=a;
      for(let i=0;i<x.canvas.width;i+=sz)for(let j=0;j<x.canvas.height;j+=sz)
        x.drawImage(noise.canvas,i,j,sz,sz);
    }
    x.restore();
  }
  // Linear falloff along the wall from the two edge strips; soft washes
  // below the three banks of neutral overhead fixtures.
  function wash(x,u,v,w,h,col,opacity){
    x.save();x.translate(u,v);x.scale(w,h);
    const g=x.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,col+'00');
    x.fillStyle=g;x.globalAlpha=opacity;x.fillRect(-1,-1,2,2);x.restore();
  }
  function mural(){
    const x=surface(1920,792);x.save();x.scale(2,2);
    x.fillStyle='#514a55';x.fillRect(0,0,960,396);
    for(let i=0;i<470;i++){
      x.fillStyle=rnd()<.5?'#231d2930':'#c5b7a418';
      x.fillRect(rnd()*960,rnd()*395,1+rnd()*6,10+rnd()*80);
    }
    // The two wildstyle sweeps climb out of the same point at the pole.
    // Paths are in the abutment's UV space, with chips and runs added below.
    x.translate(0,67);x.scale(.96,1.1);
    function paint(fill,path){
      x.fillStyle=fill;x.fill(new Path2D(path));
    }
    const ink='#241f31',mint='#65aa98',plum='#935480';
    paint(ink,'M0 257 Q64 175 151 138 L121 168 Q188 115 280 110 L253 136 C467 -3 461 67 411 136 Q466 91 538 79 L489 131 C779 -49 852 9 761 116 Q911 64 1000 107 L1000 243 Q937 229 857 296 L792 292 Q824 252 820 243 L716 296 L638 296 L671 262 L590 297 L385 297 Q237 223 148 296 L72 298 Q126 224 196 211 Q79 234 0 299Z');
    paint(mint,'M0 259 Q64 187 186 142 L137 181 L249 130 Q169 197 144 205 Q54 224 0 273Z');
    paint(plum,'M23 297 Q177 130 342 225 C232 190 144 242 102 280 L130 249Z');
    paint(plum,'M135 297 Q241 202 350 248 Q232 229 176 296Z');
    paint(plum,'M228 156 C386 49 454 57 384 144 Q389 77 260 151 L292 120Z');
    paint(mint,'M201 174 Q313 97 416 215 Q376 168 466 116 L435 166 Q582 66 708 44 L658 70 C867 -18 681 153 640 174 Q750 60 566 137 L596 110 C469 169 403 218 487 295 Q412 227 345 211 L366 234 Q275 155 201 174Z');
    paint(plum,'M508 224 C772 24 676 195 549 294 Q626 173 523 226 L552 198Z');
    paint(mint,'M571 298 Q784 53 1000 119 Q862 110 753 197 L792 157 Q714 190 623 297Z');
    paint(plum,'M643 295 Q828 118 992 138 L900 157 L973 158 Q889 180 849 215 L873 188 Q766 234 704 296 Q766 210 804 204 Q720 226 643 295Z');
    paint(mint,'M783 294 Q875 199 1000 181 L1000 221 Q964 201 867 278 L901 239Z');
    paint(ink,'M261 167 L340 186 L328 192 L400 225 L361 193Z M413 292 L347 246 L405 266 L390 237 L462 293Z M560 165 L613 135 L589 159Z');
    const art=x.getImageData(0,0,1920,792).data;
    for(let i=0;i<110;i++){
      const u=rnd()*1000,v=110+rnd()*140;
      const at=4*(Math.floor(134+v*2.2)*1920+Math.floor(u*1.92)),color=art.subarray(at,at+3);
      x.fillStyle='rgba('+color[0]+','+color[1]+','+color[2]+',.75)';
      x.fillRect(u,v,.5+rnd()*1.65,5+rnd()**3*42);
    }
    for(let i=0;i<8800;i++){
      const u=rnd()*1000,v=rnd()*297,r=.3+rnd()**5*3.7;
      x.fillStyle=rnd()<.7?'#22183066':'#d0ad973e';x.fillRect(u,v,r,r*rnd()*1.7);
    }
    x.restore();x.save();x.scale(4,4);
    for(let i=0;i<=480;i+=40){
      x.fillStyle='#16132662';x.fillRect(i,0,.6,198);x.fillStyle='#fff7e01d';x.fillRect(i+.7,0,.34,198);
      for(let j=18;j<198;j+=32)for(const t of [-3,3]){
        x.fillStyle='#201b2aa5';x.beginPath();x.arc(i+t,j,.67,0,Math.PI*2);x.fill();
      }
    }
    const shade=x.createLinearGradient(0,0,0,198);
    for(const [t,c] of [[0,'#0e0e19'],[.22,'#0d0d1aad'],[.51,'#110e1c33'],[.9,'#120d1838'],[1,'#15121fd0']])shade.addColorStop(t,c);
    x.fillStyle=shade;x.fillRect(0,0,480,198);
    for(const u of [111,240,369])wash(x,u,51,51,94,'#ffedd1',.49);
    for(const [u,c] of [[44,'#00cfe9'],[436,'#b02cff']]){
      wash(x,u,99,68,84,c,.45);wash(x,u,96,35,21,c,.5);
    }
    x.restore();grit(x);return map(x);
  }
  function floor(){
    const x=surface(1200,1825);x.save();x.scale(2.5,2.5);x.translate(35,0);
    x.fillStyle='#373542';x.fillRect(-35,0,480,730);
    for(const [,kind,,palette,p,f] of rows)if(kind==='paint'){
      x.beginPath();x.fillStyle='#'+palette[0];
      for(let i=0;i<f.length;i+=4){
        for(let j=0;j<3;j++){const k=3*f[i+j];x[j?'lineTo':'moveTo'](p[k]/100,p[k+2]/100);}
        x.closePath();
      }
      x.fill();
    }
    for(let i=0;i<7500;i++){
      x.fillStyle=rnd()<.8?'#0c0a1a40':'#eeeada31';
      x.fillRect(rnd()*460-25,rnd()*580,.3+rnd()*1.4,.18+rnd()*.69);
    }
    for(const [u,c] of [[0,'#26c9ed'],[410,'#bc4bff']]){
      wash(x,u,35,68,236,c,.29);wash(x,u,51,18,168,c,.16);
    }
    for(const u of [76,205,334])wash(x,u,175,52,343,'#ffefcd',.14);
    const edge=x.createLinearGradient(0,9,0,55);edge.addColorStop(0,'#161425bf');edge.addColorStop(1,'#16142500');
    x.fillStyle=edge;x.fillRect(-35,0,480,55);
    x.restore();grit(x);return map(x);
  }
  function fence(){
    const x=surface(128,128);
    x.strokeStyle='#9289aa';x.lineWidth=2.5;
    for(let i=-128;i<=128;i+=32)for(const k of [-1,1]){
      x.beginPath();x.moveTo(i,0);x.lineTo(i+k*128,128);x.stroke();
    }
    const t=map(x);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
  }
  const maps={wall:mural(),slab:floor(),weave:fence()},batches={};
  const normal=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  for(const [name,kind,instances,colors,p,faces] of rows){
    if(kind==='paint')continue;
    if(name==='Rim')set.userData.rim=instances[0];
    const batch=batches[kind]??={pos:[],rgb:[],uv:[]};
    const points=[],palette=colors.map(c=>new T.Color('#'+c));
    for(let i=0;i<p.length;i+=3)points.push(new T.Vector3(p[i]/100,p[i+1]/100,p[i+2]/100));
    for(const [dx,dy,dz] of instances)for(let i=0;i<faces.length;i+=4){
      const u=points[faces[i]],v=points[faces[i+1]],w=points[faces[i+2]],id=faces[i+3];
      normal.crossVectors(a.subVectors(v,u),b.subVectors(w,u)).normalize();
      const lamp=['76faff','ef8bff','fff5e6'].includes(colors[id]),rgb=palette[id];
      for(let j=0;j<3;j++){
        const q=points[faces[i+j]],x=q.x+dx,y=q.y+dy,z=q.z+dz;
        batch.pos.push(x,y,z);
        if(kind==='wall'){batch.uv.push((x+35)/480,y/198);continue;}
        if(kind==='slab'){batch.uv.push((x+35)/480,1-z/730);continue;}
        if(kind==='weave')batch.uv.push(z/16,y/16);
        const side=Math.max(0,1-Math.min(Math.abs(x-9),Math.abs(x-401))/108)*Math.max(0,1-z/450);
        const light=lamp||kind==='cord'?1:.82+.24*normal.y+.12*normal.z;
        const spill=lamp?0:side*.68;
        batch.rgb.push(rgb.r*light+spill*(x>205 ? .18:0),rgb.g*light+spill*(x<205 ? .22:0),rgb.b*light+spill*.33);
      }
    }
  }
  for(const [kind,{pos,rgb,uv}] of Object.entries(batches)){
    const geo=new T.BufferGeometry(),opt={side:T.DoubleSide};
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(rgb.length){geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));opt.vertexColors=true;}
    if(uv.length){geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));opt.map=maps[kind];}
    if(kind==='cord')Object.assign(opt,{wireframe:true,transparent:true,opacity:.76});
    if(kind==='weave'||kind==='glass')Object.assign(opt,{transparent:true,depthWrite:false,opacity:kind==='glass' ? .25:.65});
    const m=new T.Mesh(geo,new T.MeshBasicMaterial(opt));m.name=kind;m.layers.set(kind==='roof'?1:2);set.add(m);
  }
  return set;
}
