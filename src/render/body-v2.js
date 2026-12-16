'use strict';
// ===== Shared player body v2 (render-only). Default body; ?body=legacy keeps the old box body. =====
// Dresses the EXISTING rig built by gl3d.js buildPlayer: the same hips/spine/head/hairSocket, hip/knee/ankle and
// shoulder/elbow groups, so every current animation drives it unchanged. The legacy box meshes are only hidden: every
// group and the hand anchors stay, so ball contact, markers and diagnostics read the same transforms. Geometry is
// decoded once and shared by all six players; each instance only picks materials for its palette, skin and hair.
const BODY_V2=(()=>{try{return new URLSearchParams(location.search).get('body')!=='legacy';}catch(_){return true;}})();
let bodyV2Geo=null;
function bodyV2Geometry(T){
  if(bodyV2Geo)return bodyV2Geo;
  const D=WGN.bodyV2Data,bytes=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
  const geo=([v,i])=>{const q=new Int16Array(bytes(v)),p=new Float32Array(q.length);for(let k=0;k<q.length;k++)p[k]=q[k]/100;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(i)),1));g.computeVertexNormals();return g;};
  if(HYBRID)return hybridGeometry(T,geo);
  const slots=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,geo(v)]));
  bodyV2Geo={parts:Object.fromEntries(Object.entries(D.parts).map(([k,p])=>[k,{group:p.group,mirror:p.mirror,slots:slots(p.slots)}])),
    heads:Object.fromEntries(Object.entries(D.heads).map(([k,h])=>[k,slots(h)])),number:D.number};
  // Reuse the approved head geometry. Only the socket attachment is new.
  for(const [style,mesh] of Object.entries(WGN.bodyV2Hair)){
    bodyV2Geo.heads[style]={...bodyV2Geo.heads.bald,hair:geo(mesh)};
  }
  registerHairCollection(T,bodyV2Geo.heads,geo);
  return bodyV2Geo;
}
function withHairBase(T,hair,taper){
  const geo=new T.BufferGeometry(),first=hair.attributes.position.count;
  geo.setAttribute('position',new T.Float32BufferAttribute([...hair.attributes.position.array,...taper.attributes.position.array],3));
  geo.setIndex([...hair.index.array,...Array.from(taper.index.array,i=>i+first)]);
  geo.computeVertexNormals();
  return geo;
}
// Decode each new crown only on first use. Both bodies keep their own face.
function registerHairCollection(T,heads,decode,taper){
  for(const [style,encoded] of Object.entries(WGN.hairCollection)){
    let hair;
    heads[style]={...heads.bald,get hair(){
      taper??=decode(WGN.hybridData.taper);
      return hair??=withHairBase(T,decode(encoded),taper);
    }};
  }
}
const bodyV2Shade=(hex,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
// Crew Locker: inside a Circuit run the Blue side wears the equipped kit and Red keeps its colors unless they clash (src/core/locker.js).
// bodyV2Kit.preview: a one-off kit for the Locker's preview figure (Blue slot only), set only while that figure is built.
const bodyV2Kit={preview:null};
function bodyV2Palette(team){const B=WGN.bodyV2,base=B.palettes[B.teams[team]]||B.palettes[B.teams[0]];
  if(bodyV2Kit.preview)return team===0?bodyV2Kit.preview:base;
  const blue=typeof circuitKit==='function'?circuitKit():null;if(!blue)return base;
  return team===0?blue:lockerRedColors(blue,base);}
// P: the player object from buildPlayer. o: {M, team, skin, ro, look}
function dressBodyV2(T,P,o){
  const B=WGN.bodyV2,G=bodyV2Geometry(T),pal=bodyV2Palette(o.team),hair=o.look==='bald'?null:(B.hairColors[o.look]||B.hairColors.brown);
  P.root.traverse(x=>{if(x.isMesh)x.visible=false;});                                        // legacy visuals off; groups/anchors stay
  const col={primary:pal.primary,secondary:pal.secondary,skin:o.skin,sock:B.sock,sole:B.sole,eye:B.eye,sclera:B.sclera,
    skin_shade:bodyV2Shade(o.skin,B.skinShade),mouth:bodyV2Shade(o.skin,B.mouthShade),brow:bodyV2Shade(hair||B.baldBrow,B.browShade),hair:hair||B.baldBrow};
  if(HYBRID)Object.assign(col,{iris:bodyV2Shade(o.skin,.52),glint:B.sclera,lip:bodyV2Shade(o.skin,1.14),
    mouth:bodyV2Shade(o.skin,.37),skin_shade:bodyV2Shade(o.skin,.74),hem:bodyV2Shade(pal.primary,.7)});
  const add=(slots,parent,mirror)=>{
    if(HYBRID)return addHybrid(T,parent,slots,col,mirror,o.M);
    for(const [sl,g] of Object.entries(slots)){const m=new T.Mesh(g,o.M(col[sl]));m.userData.bodyV2=sl;if(mirror)m.scale.x=-1;parent.add(m);}};
  // legs/arms are built for sd=-1 then sd=+1; parts are authored for the +x side and mirrored for -x
  const side=(g,k)=>({hip:P.legs[k].hip,knee:P.legs[k].knee,ankle:P.legs[k].ankle,shoulder:P.arms[k].sh,elbow:P.arms[k].el})[g];
  for(const p of Object.values(G.parts)){
    if(HYBRID&&p.group==='shoulder'){
      P.arms.forEach((arm,i)=>bindHybridArm(T,P.root,arm,p.slots,col,!i,o.M));
    }else if(!p.mirror)add(p.slots,p.group==='spine'?P.spine:P.hips,false);
    else{add(p.slots,side(p.group,1),false);add(p.slots,side(p.group,0),true);}
  }
  const style=WGN.hairStyle(o.ro?.hair,o.look),head=G.heads[style];
  for(const [sl,g] of Object.entries(head)){
    const hairSlot=sl==='hair';
    const mesh=hairSlot&&HYBRID&&o.ro.hasHeadband===true?bandHair(g,style):g;
    add({[sl]:mesh},hairSlot?P.hairSocket:P.head,false);
  }
  if(HYBRID)addHybridBands(T,P,o.ro,style,pal.secondary,o.M);
  const num=G.number,tex=n=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=pal.secondary;x.font=B.numberFont;
    x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),32,36);return new T.CanvasTexture(c);};
  const mat=new T.MeshBasicMaterial({map:tex(o.ro.jersey),transparent:true});
  const nf=new T.Mesh(new T.PlaneGeometry(num.size,num.size),mat);nf.position.set(0,num.y,num.zFront);nf.userData.matchupNumber=true;nf.userData.bodyV2='number';P.spine.add(nf);
  const nb=new T.Mesh(nf.geometry,mat);nb.position.set(0,num.y+.6,num.zBack);nb.rotation.y=Math.PI;nb.userData.bodyV2='number';P.spine.add(nb);
  P.root.userData.bodyV2={palette:B.teams[o.team],style,primary:pal.primary,secondary:pal.secondary,skin:o.skin};
  return P;
}
