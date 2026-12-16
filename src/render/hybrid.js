'use strict';
// The shared hybrid rig is the default; explicit ?body=v2 remains a comparison.
const HYBRID=(()=>{try{const body=new URLSearchParams(location.search).get('body');return body===null||body==='hybrid';}catch(_){return false;}})();
let hybridParts=null;
function hybridGeometry(T,decode){
  if(hybridParts)return hybridParts;
  const d=WGN.hybridData,parts={};
  for(const [part,p] of Object.entries(d.parts)){
    const entry=parts[p.group]??={group:p.group,mirror:p.mirror,slots:{}};
    // Keep distinct sources even when they use the same color at one joint.
    for(const [slot,encoded] of Object.entries(p.slots)){const g=decode(encoded);g.userData.fabric=['jersey','shorts','pelvis'].includes(part)?part:null;
      g.userData.smooth=p.smooth===true;(entry.slots[slot]??=[]).push(g);}   // bare legs: smooth normals like the cloth
  }
  const face=Object.fromEntries(Object.entries(d.face).map(([slot,mesh])=>[slot,[decode(mesh)]]));
  const heads={bald:{face}},taper=decode(d.taper);
  for(const [id,h] of Object.entries(WGN.bodyV2Data.heads))if(h.hair)heads[id]={face,hair:decode(id==='curls'?d.curls:h.hair)};
  for(const [id,h] of Object.entries(WGN.bodyV2Hair))heads[id]={face,hair:decode(h)};
  for(const [id,h] of Object.entries(heads)){
    if(!h.hair||id==='cornrows')continue;
    h.hair=withHairBase(T,h.hair,taper);
  }
  registerHairCollection(T,heads,decode,taper);
  return hybridParts={parts,heads,number:d.number};
}

// Tuck the ends of the original loose locs above the temples only while a
// headband is worn. Never write through to the shared unbanded geometry.
const tuckedHair=new WeakMap();
function bandHair(hair,style){
  if(style!=='locs')return hair;
  if(tuckedHair.has(hair))return tuckedHair.get(hair);
  const fit=hair.clone(),p=fit.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=p.getX(i),y=p.getY(i);
    if(z<.25||y>=3.28)continue;
    const t=Math.min(1,(z-.25)/1.42,Math.max(0,(Math.hypot(x,z+.36)-2.92)/.34));
    p.setY(i,y+t*.84*(3.28-y));
  }
  fit.computeVertexNormals();
  tuckedHair.set(hair,fit);
  return fit;
}

// Batch slots per mesh. Every palette variant shares the same positions,
// normals and indices. Reuse only the colors relevant to this group.
const hybridBatches=new WeakMap();
function shortsFrontBlend(x,y,z,seat){
  const ramp=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const coverage=seat?ramp((3.5-Math.abs(x))/1.55):ramp((.50-x)/1.65)*ramp((y+4)/2.35);
  return .96*ramp((z-1.25)/1.02)*coverage;
}
function hybridBatch(T,slots,colors,arm=false){
  let base=hybridBatches.get(slots);
  if(!base){
    const pos=[],indices=[],ranges=[],fabricVertices=[],fabricFaces=[],shortFront=[];
    for(const [slot,meshes] of Object.entries(slots))for(const g of meshes){
      const first=pos.length/3,corner=indices.length;
      for(const x of g.attributes.position.array)pos.push(x);
      for(const i of g.index.array)indices.push(i+first);
      if(g.userData.fabric||g.userData.smooth){
        for(let i=first;i<pos.length/3;i++){
          fabricVertices.push(i);
          if(g.userData.fabric&&g.userData.fabric!=='jersey')shortFront.push([i,g.userData.fabric==='pelvis']);
        }
        fabricFaces.push([corner,indices.length]);
      }
      ranges.push(slots.sclera?{slot,first:corner,end:indices.length}:{slot,first,end:pos.length/3});
    }
    let geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);
    geo.computeVertexNormals();
    // Retain broad facets on the cheeks and jaw, softening the change
    // across each plane. The compact joint and hair meshes stay indexed.
    if(slots.sclera){
      const smooth=geo.toNonIndexed(),normal=smooth.attributes.normal.clone();
      smooth.computeVertexNormals();
      const faceted=smooth.attributes.normal;
      for(let i=0;i<normal.array.length;i++)faceted.array[i]=.35*faceted.array[i]+.65*normal.array[i];
      smooth.normalizeNormals();
      geo=smooth;
    }
    if(fabricVertices.length){
      // The color slots duplicate seam vertices. Share the surface normal
      // across those exact coordinates without blending the palette.
      const normals=geo.attributes.normal, byPoint=new Map(),v=new T.Vector3();
      const key=i=>pos.slice(i*3,i*3+3).join(',');
      for(const i of fabricVertices){
        const k=key(i),sum=byPoint.get(k)||new T.Vector3();
        sum.add(v.fromBufferAttribute(normals,i));byPoint.set(k,sum);
      }
      for(const n of byPoint.values())n.normalize();
      for(const i of fabricVertices){const n=byPoint.get(key(i));normals.setXYZ(i,n.x,n.y,n.z);}
      // The seat and thighs move on separate joints. Give their adjoining
      // front fabric the same broad normal so lighting doesn't draw a
      // darker wedge between otherwise identical primary-color panels.
      for(const [i,seat] of shortFront){
        const [x,y,z]=pos.slice(i*3,i*3+3);
        const f=shortsFrontBlend(x,y,z,seat);
        if(!f)continue;
        v.fromBufferAttribute(normals,i);
        v.x*=1-f;v.y+=(.10-v.y)*f;v.z+=(.995-v.z)*f;v.normalize();
        normals.setXYZ(i,v.x,v.y,v.z);
      }
      // The uncovered rest of this batch keeps its original faceted normals.
      const smooth=geo.toNonIndexed(),cloth=smooth.attributes.normal.clone();
      smooth.computeVertexNormals();
      for(const [start,end] of fabricFaces)for(let i=start;i<end;i++)
        smooth.attributes.normal.setXYZ(i,cloth.getX(i),cloth.getY(i),cloth.getZ(i));
      geo=smooth;
      for(let j=0,k=0;j<ranges.length;j++){
        const count=Object.values(slots).flat()[j].index.count;
        ranges[j].first=k;ranges[j].end=k+=count;
      }
    }
    if(arm){
      geo=hybridArmPlanes(T,geo,WGN.hybridData.handStart);
      ranges[0].end=geo.attributes.position.count; // One skin slot.
    }
    base={geo,ranges,variants:new Map()};hybridBatches.set(slots,base);
  }
  const key=base.ranges.map(r=>colors[r.slot]).join('/');
  if(base.variants.has(key))return base.variants.get(key);
  const geo=new T.BufferGeometry(),a=base.geo.attributes;
  geo.setAttribute('position',a.position);geo.setAttribute('normal',a.normal);geo.setIndex(base.geo.index);
  const rgb=new Uint8Array(a.position.count*3);
  for(const {slot,first,end} of base.ranges){
    const color=new T.Color(colors[slot]);
    for(let i=first;i<end;i++){
      rgb[i*3]=Math.round(color.r*255);rgb[i*3+1]=Math.round(color.g*255);rgb[i*3+2]=Math.round(color.b*255);
    }
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));
  base.variants.set(key,geo);return geo;
}
// Build once for both sides and every skin tone. Average along the arm,
// keeping a fraction of each lengthwise plane. Split lighting at the hinge
// but give both sides of a split the exact same position and bone weights.
function hybridArmPlanes(T,source,cut){
  const {position:p,normal:n}=source.attributes,idx=source.index.array;
  const map=new Map(),positions=[],original=[],indices=[],uses=[];
  const hand=new Set(idx.subarray(cut)),sectors=6,handGroup=2*sectors;
  const {elbowY,bendSpan}=WGN.hybridData;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    const mean=(attr,k)=>(attr.array[3*a+k]+attr.array[3*b+k]+attr.array[3*c+k])/3;
    const angle=Math.atan2(mean(n,2),mean(n,0));
    const sector=Math.round(angle*sectors/(2*Math.PI)+sectors)%sectors;
    const group=i>=cut ? handGroup : sector+(mean(p,1)<elbowY ? sectors : 0);
    for(const v of [a,b,c]){
      const key=(handGroup+1)*v+group;
      if(!map.has(key)){
        map.set(key,original.length);
        positions.push(p.getX(v),p.getY(v),p.getZ(v));
        original.push(v);uses.push(0);
      }
      const k=map.get(key);uses[k]++;indices.push(k);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const normals=geo.attributes.normal.array;
  original.forEach((v,i)=>{
    const y=p.getY(v);
    // Keep the sharper elbow and the original smooth hand. Fade isolated
    // triangle corners where the muscle turns into the next lighting plane.
    const breadth=Math.min(1,(uses[i]-1)/2);
    let plane=breadth*(y>-3 ? .21 : .33);
    if(Math.abs(y-elbowY)<bendSpan)plane=.55;
    if(hand.has(v))plane=0;
    for(let j=0;j<3;j++)normals[i*3+j]=plane*normals[i*3+j]+(1-plane)*n.array[v*3+j];
  });
  geo.normalizeNormals();
  return geo;
}

// Author a single shoulder-local surface on +X. The mirrored bind matrix
// reflects the same vertices before skinning. Three's attached bind mode
// cancels the mesh's world matrix, including that reflection, after skinning.
function hybridArmWeights(y,elbowY,span,z=0){
  // Make room for the two facing panels only at the inside of the fold.
  if(y===elbowY&&z>0)return [0,0,0,1];
  span+=1.8*Math.max(0,Math.min(1,(z-.85)/.85));
  const t=Math.max(-1,Math.min(1,(elbowY-y)/span));
  return [Math.max(0,-t),1-Math.abs(t),Math.max(0,t),0];
}
function bindHybridArm(T,root,{sh,el},slots,colors,mirror,M){
  const {elbowY,bendSpan}=WGN.hybridData,geo=hybridBatch(T,slots,colors,true);
  const base=hybridBatches.get(slots).geo;
  if(!base.attributes.skinWeight){
    const pos=base.attributes.position,ids=[],weights=[];
    for(let i=0;i<pos.count;i++){
      ids.push(0,1,2,3);
      weights.push(...hybridArmWeights(pos.getY(i),elbowY,bendSpan,pos.getZ(i)));
    }
    base.setAttribute('skinIndex',new T.Uint8BufferAttribute(ids,4));
    base.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  }
  if(!geo.attributes.skinWeight){
    geo.setAttribute('skinIndex',base.attributes.skinIndex);
    geo.setAttribute('skinWeight',base.attributes.skinWeight);
  }
  const mat=M(0xffffff,{vertexColors:true,skinning:true,flatShading:false,shininess:3,specular:0x070607});
  const mesh=new T.SkinnedMesh(geo,mat);
  mesh.scale.x=mirror?-1:1;
  mesh.userData.bodyV2='hybrid';
  mesh.frustumCulled=false; // The rest bounds do not enclose a raised hand.
  sh.add(mesh);
  attachHybridSkin(T,root,mesh,sh,el);
}

function attachHybridSkin(T,root,mesh,sh,el){
  const {elbowY}=WGN.hybridData;
  // Both samples are derived from the existing hinge, outside the scene rig.
  // The rear follows the half turn. The inner edge tracks the intersection
  // of the two panels by extending along the bisector as the elbow closes.
  const mid=new T.Bone(),inverse=new T.Matrix4().makeTranslation(0,-elbowY,0);
  const crease=new T.Bone();
  const skin=new T.Skeleton([sh,mid,el,crease],[new T.Matrix4(),inverse,inverse,inverse]);
  const update=skin.update.bind(skin);
  skin.update=()=>{
    mid.quaternion.identity().slerp(el.quaternion,.5);
    mid.matrixWorld.compose(el.position,mid.quaternion,el.scale).premultiply(sh.matrixWorld);
    const halfCos=Math.max(.58,Math.abs(el.quaternion.w));
    crease.scale.z=1/halfCos;
    crease.matrixWorld.copy(mid.matrixWorld).scale(crease.scale);
    // Expose the tip progressively. A permanently raised tip spikes at rest.
    mid.scale.z=1+.45*(1-halfCos);
    mid.matrixWorld.scale(mid.scale);
    update();
  };
  mesh.bind(skin,new T.Matrix4().makeScale(mesh.scale.x,1,1));
  root.addEventListener('removed',()=>skin.dispose());
}

// Three r128 clones a SkinnedMesh with the original skeleton still attached.
// Matchup portraits position their copy independently of the on-court actor.
function cloneHybridPlayer(T,root){
  const copy=root.clone(true),nodes=new Map();
  function pair(src,dst){
    nodes.set(src,dst);
    src.children.forEach((child,i)=>pair(child,dst.children[i]));
  }
  pair(root,copy);
  for(const [src,dst] of nodes)if(src.isSkinnedMesh){
    const [sh,,el]=src.skeleton.bones;
    attachHybridSkin(T,copy,dst,nodes.get(sh),nodes.get(el));
  }
  return copy;
}

function addHybrid(T,parent,slots,colors,mirror,M){
  if(slots.hair){
    const m=new T.Mesh(slots.hair,M(colors.hair,{shininess:2,specular:0x0a0909}));
    m.scale.set(...WGN.hybridData.hairScale);m.userData.bodyV2='hair';parent.add(m);return;
  }
  const geo=hybridBatch(T,slots.face||slots,colors);
  const mat=M(0xffffff,{vertexColors:true,flatShading:!(slots.face||Object.values(slots).flat().some(g=>g.userData.fabric||g.userData.smooth)),shininess:3,specular:0x070607});
  const mesh=new T.Mesh(geo,mat);
  if(mirror)mesh.scale.x=-1;
  mesh.userData.bodyV2=slots.face?'face':'hybrid';parent.add(mesh);
}

// Optional appearance fields on the hybrid player. Missing flags wear nothing.
const bandMeshes=new Map();
function addHybridBands(T,P,ro,style,secondary,M){
  function wear(parent,slot,profile,mirror=false){
    if(!bandMeshes.has(profile))bandMeshes.set(profile,hybridBandGeometry(T,profile));
    const fabric=M(secondary,{flatShading:false,shininess:2,specular:0x030303});
    const mesh=new T.Mesh(bandMeshes.get(profile),fabric);
    if(mirror)mesh.scale.x=-1;
    mesh.userData.bodyV2=slot;
    parent.add(mesh);
  }
  if(ro.hasHeadband===true){
    // Leave the loose ends of locks and swept hair in front of the fabric.
    const profile=style==='bald'||style==='cornrows'?style:'taper';
    wear(P.head,'headband',profile);
  }
  // Faces +Z at rest. Anatomical right is -X, anatomical left is +X.
  if(ro.hasRightArmband===true)wear(P.arms[0].sh,'rightArmband','arm',true);
  if(ro.hasLeftArmband===true)wear(P.arms[1].sh,'leftArmband','arm');
}

// Radii measured around D's head and upper arm, running from front to back.
// The cloth slopes down toward the nape and follows the biceps taper. Roll
// the two edges inward to seat them against the surface at grazing angles.
function hybridBandGeometry(T,profile){
  const arm=profile==='arm';
  const [lower,upper]={
    bald:[[2.83,2.90,3.12,3.30,3.22,3,2.91,2.97,3.03,3.14,3.14,2.94,2.94],
          [2.72,2.79,3,3.19,3.12,2.92,2.86,2.95,3.04,3.15,3.15,2.95,2.94]],
    taper:[[2.85,2.92,3.14,3.31,3.23,3.06,3,3.13,3.38,3.52,3.45,3.27,3.21],
           [3.02,3.09,3.29,3.38,3.45,3.24,3.14,3.24,3.45,3.57,3.46,3.30,3.23]],
    cornrows:[[2.83,2.90,3.12,3.30,3.22,3,2.91,3,3.41,3.67,3.61,3.45,3.43],
              [3.08,3.15,3.39,3.58,3.38,3.05,2.92,3,3.45,3.74,3.64,3.48,3.47]],
    arm:[[2.11,2.07,1.86,1.80,1.83,1.90,2.05,2.09,2.03,1.97,1.92,1.77,1.60,1.63,1.71,1.92],
         [2.14,1.94,1.72,1.69,1.65,1.79,1.92,1.97,2.02,2.11,2.10,1.92,1.74,1.76,1.81,1.99]]
  }[profile];
  const vertices=[],faces=[],n=arm?16:24;
  for(const [level,inset] of [[-1,-.25],[-.86,.14],[.86,.14],[1,-.25]]){
    const base=vertices.length/3;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n,f=Math.cos(a),k=arm?i:Math.min(i,n-i);
      const radius=(level<0?lower:upper)[k]+inset;
      const y=arm ? -4.60+.18*f+.64*level : 1.46+.8*f+.38*level;
      const x=radius*Math.sin(a);
      vertices.push((arm ? -.65 : 0)+x,y,(arm ? .2 : -.4)+radius*f);
      if(base){
        const p=base+i,q=base+(i+1)%n;
        faces.push(p-n,q-n,p,q-n,q,p);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}
