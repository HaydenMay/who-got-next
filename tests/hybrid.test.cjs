'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const source=name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
const scripts=['config/namespace','config/roster','config/body-v2','render/body-v2-data','render/hair-v2-data',
  'render/hybrid-data','render/hybrid','render/body-v2'].map(source).join('\n');
function context(search='?body=hybrid'){
  const ctx=vm.createContext({URLSearchParams,location:{search}});
  vm.runInContext(scripts,ctx);
  return ctx;
}
const {hybridData:D,bodyV2Data:V}=vm.runInContext('WGN',context());
function decode(pair){
  const [v,t]=pair.map(x=>Buffer.from(x,'base64'));
  const points=Array.from({length:v.length/6},(_,i)=>[0,2,4].map(j=>v.readInt16LE(i*6+j)/100));
  const idx=Array.from({length:t.length/2},(_,i)=>t.readUInt16LE(i*2));
  assert.ok(v.length&&v.length%6===0&&t.length&&t.length%6===0);
  assert.ok(idx.every(i=>i<points.length));
  return {points,idx};
}
const axis=(mesh,k)=>decode(mesh).points.map(p=>p[k]);
const width=mesh=>Math.max(...axis(mesh,0))-Math.min(...axis(mesh,0));
test('the rounded hybrid is default; explicit v2 and legacy stay available',()=>{
  for(const [q,v2,hybrid] of [['',true,true],['?body=v2',true,false],['?body=legacy',false,false],
                               ['?body=hybrid',true,true],['?body=unknown',true,false]]){
    const c=context(q);
    assert.equal(vm.runInContext('BODY_V2',c),v2);
    assert.equal(vm.runInContext('HYBRID',c),hybrid);
    assert.equal(vm.runInContext('hybridParts',c),null,'no eager mesh allocation');
  }
});
test('bounded, indexed geometry in existing bind spaces with a single expression',()=>{
  const groups=new Set(),expected=new Set(Object.values(V.parts).map(p=>p.group));
  // The elbow still drives skinning. It has no separate, capped forearm.
  expected.delete('elbow');
  let triangles=0;
  for(const {group,mirror,slots} of Object.values(D.parts)){
    groups.add(group);
    assert.equal(mirror,!['hips','spine'].includes(group));
    for(const slot of Object.values(slots)){
      const {idx,points}=decode(slot);
      assert.ok(points.flat().every(v=>Math.abs(v)<25));
      triangles+=idx.length/3*(mirror?2:1);
    }
  }
  // 4150 before the rounded collar (2026-12-16): its scoop and single trim add about 270 mirrored triangles; the rounded bare
  // legs (12-sided, closely ringed calf and thigh) add 332 more (4372 -> 4704).
  assert.deepEqual(groups,expected);assert.ok(triangles<4800);
  assert.ok(Object.values(D.face).reduce((n,mesh)=>n+decode(mesh).idx.length/3,0)<1500);
  for(const slot of ['skin','skin_shade','brow','mouth','lip','sclera','iris','eye','glint'])assert.ok(D.face[slot],slot);
  assert.ok(!D.face.hair);
  assert.ok(decode(D.curls).idx.length<decode(V.heads.curls.hair).idx.length);
  assert.ok(decode(D.taper).points.length);
  assert.ok(source('render/hybrid-data').length<85000);
});
test('separate shorts cuffs, leaner arms and smaller shoes on the original ground plane',()=>{
  const P=D.parts;
  assert.ok(Math.min(...axis(P.jersey.slots.primary,1))>2);
  assert.ok(Math.min(...axis(P.shorts.slots.primary,1))>-8);
  assert.equal(P.shorts.group,'hip');assert.ok(P.shorts.mirror);
  // The seat joins at the top. Below the crotch the mirrored cuffs clear the midline.
  const lower=decode(P.shorts.slots.primary).points.filter(([,y])=>y<-3);
  assert.ok(lower.length&&lower.every(([x])=>x+3.3>0));
  const forearm=decode(P.arm.slots.skin).points.filter(([,y])=>y<=D.elbowY&&y>-18).map(p=>p[0]);
  assert.ok(Math.max(...forearm)-Math.min(...forearm)<width(V.parts.forearm.slots.skin));
  assert.ok(width(P.shoe.slots.sole)<width(V.parts.shoe.slots.sole)*.8);
  assert.equal(Math.min(...axis(P.shoe.slots.sole,1)),Math.min(...axis(V.parts.shoe.slots.sole,1)));
});
test('one indexed surface spans shoulder, hinge, wrist and palm without internal caps',()=>{
  const {points,idx}=decode(D.parts.arm.slots.skin);
  const links=points.map(()=>new Set()),edges=new Set();
  for(let k=0;k<idx.length;k+=3){
    for(let j=0;j<3;j++){
      const a=idx[k+j],b=idx[k+(j+1)%3];
      assert.ok(!edges.has(a+','+b),'consistent winding');
      edges.add(a+','+b);links[a].add(b);
    }
  }
  const surface=new Set([points.findIndex(([,y])=>y>1)]);
  for(const a of surface)for(const b of links[a]){
    assert.ok(links[b].has(a),'closed surface');
    surface.add(b);
  }
  const ys=[...surface].map(i=>points[i][1]);
  assert.ok(Math.min(...ys)<D.elbowY-10.4);
  // Only the outside bevels and the crease occupy the central band.
  assert.deepEqual([...new Set(ys.filter(y=>Math.abs(y-D.elbowY)<D.bendSpan))].sort((a,b)=>a-b),
    [-10.85,-10,-9.15]);
  assert.ok(Math.min(...axis(D.parts.arm.slots.skin,1))<-23,'fingers beyond contact');
  const palm=[...surface].map(i=>points[i]).filter(([,y])=>Math.abs(y-D.elbowY+10.4)<.2);
  assert.ok(palm.some(p=>p[2]>1.9)&&palm.some(p=>p[2]<-1.6));
});
test('arm weights preserve the contact point and maintain elbow volume through deep bends',()=>{
  const weights=vm.runInContext('hybridArmWeights',context());
  const {elbowY:y,bendSpan}=D;
  assert.equal(y,-10);
  const sample=(h,z=0)=>Array.from(weights(h,y,bendSpan,z));
  assert.ok(bendSpan<=1.1);
  assert.deepEqual(sample(y,1.2),[0,0,0,1],'inside crease has its own bisector');
  assert.deepEqual(sample(y,-1.2),[0,1,0,0],'outside tip follows the half turn');
  assert.deepEqual(sample(0),[1,0,0,0]);
  assert.deepEqual(sample(y),[0,1,0,0]);
  assert.deepEqual(sample(y-10.4),[0,0,1,0]);
  for(const angle of [0,-.35,-.75,-1.1,-1.9]){
    let prev=0;
    for(let h=0;h>=-24;h-=.025){
      const w=sample(h);
      assert.ok(w.every(v=>v>=0)&&Math.abs(w.reduce((a,b)=>a+b)-1)<1e-6);
      const fraction=w[1]/2+w[2];
      assert.ok(fraction>=prev&&fraction-prev<.02);prev=fraction;
      const c=w[0]+w[1]*Math.cos(angle/2)+w[2]*Math.cos(angle);
      const s=w[1]*Math.sin(angle/2)+w[2]*Math.sin(angle);
      assert.ok(Math.hypot(c,s)>.88,'bound radial compression');
    }
  }
});
test('only the elbow flexes and the hand keeps its own finish',()=>{
  const weights=vm.runInContext('hybridArmWeights',context());
  const {points,idx}=decode(D.parts.arm.slots.skin);
  const {handStart:cut,elbowY,bendSpan}=D;
  assert.ok(cut>0&&cut<idx.length&&cut%3===0);
  assert.ok(idx.slice(cut).every(i=>points[i][1]<=-17.45),'hand faces only');
  assert.ok(idx.slice(0,cut).every(i=>points[i][1]>=-17.45),'arm faces only');
  for(const [,y,z] of points){
    const w=Array.from(weights(y,elbowY,bendSpan,z));
    assert.ok(w.every(v=>v>=0)&&Math.abs(w.reduce((a,b)=>a+b)-1)<1e-6);
    if(y>=-7.45||y<=-12.29||Math.abs(y-elbowY)>1.1&&z<=.85)
      assert.equal(w[y>elbowY?0:2],1,'rigid outside the joint');
  }
  // The hinge still joins the exact same support rings on both sides.
  for(const point of [[1.19,-7.46,.31],[1.3,-10,-.04],[1.68,-12.28,.13],[.96,-17.45,.07]]){
    assert.ok(points.some(p=>p.every((x,i)=>x===point[i])),String(point));
  }
});
test('shoulder, biceps and forearm taper without stacked level sections',()=>{
  const {points}=decode(D.parts.arm.slots.skin);
  const span=(high,low)=>points.filter(([,y])=>y<=high&&y>=low);
  const depth=section=>Math.max(...section.map(p=>p[2]))-Math.min(...section.map(p=>p[2]));
  const shoulder=span(2,-2.8),upper=span(-3,-6.7),distal=span(-15.5,-16.3),wrist=span(-17.45,-17.45);
  assert.ok(depth(shoulder)>depth(upper)&&depth(upper)>depth(span(-7.4,-7.5)));
  assert.ok(depth(span(-12.2,-12.3))>depth(span(-13,-14.4)));
  assert.ok(depth(span(-13,-14.4))>depth(distal)&&depth(distal)>depth(wrist)&&depth(wrist)>1.7);
  const sections=points.filter(([,y])=>y>-7.46||(y<-12.28&&y>-17.45));
  const levels=sections.map(p=>p[1]);
  assert.ok(new Set(levels).size>levels.length*.8,'oblique muscle contours');
  assert.ok(levels.every(h=>levels.filter(y=>y===h).length<=4),'no level band');
});
test('ears sit close to the skull with no stacked inner color shells',()=>{
  for(const slot of ['mouth','skin_shade'])assert.ok(axis(D.face[slot],0).every(x=>Math.abs(x)<2.7));
  const edge=axis(D.face.skin,0);
  assert.ok(Math.max(...edge)<3.55&&Math.min(...edge)>-3.55);
  assert.ok(Math.max(...edge)>3.3&&Math.min(...edge)<-3.3);
});
test('two palette channels span the entire uniform independently of head and hair',()=>{
  for(const part of ['jersey','shorts','shoe']){
    const slots=D.parts[part].slots;
    assert.ok(slots.primary&&slots.secondary);
    assert.ok(!slots.skin&&!slots.hair);
  }
  assert.ok(!D.face.primary&&!D.face.secondary);
  assert.ok(D.number.zFront>Math.max(...axis(D.parts.jersey.slots.primary,2)));
  assert.ok(D.number.zBack<Math.min(...axis(D.parts.jersey.slots.primary,2)));
  assert.ok(D.number.size>=V.number.size);
});

// Exercise the same indexed geometry and parent choices as dressBodyV2. The
// browser pass separately checks Three's lighting, mirroring and live joints.
const bandsT={
  BufferGeometry:class{
    setAttribute(key,value){this[key]=value;}
    setIndex(value){this.index=value;}
    computeVertexNormals(){}
  },
  Float32BufferAttribute:Float32Array,
  Mesh:class{
    constructor(geometry,color){
      Object.assign(this,{geometry,color,userData:{},scale:{x:1}});
    }
  }
};
test('independent optional bands use the character’s sides and current secondary color',()=>{
  const c=context(),dress=vm.runInContext('addHybridBands',c),shared=new Map();
  const flags=['hasHeadband','hasRightArmband','hasLeftArmband'];
  for(const color of ['#f3efe4','#efc05a','#008844'])for(let mask=0;mask<8;mask++){
    const ro=Object.freeze(Object.fromEntries(flags.filter((_,i)=>mask&(1<<i)).map(k=>[k,true])));
    const joint=()=>({children:[],add(m){this.children.push(m);}});
    const [head,right,left]=[joint(),joint(),joint()];
    dress(bandsT,{head,arms:[{sh:right},{sh:left}]},ro,'crop',color,x=>x);
    for(const [i,parent] of [head,right,left].entries()){
      assert.equal(parent.children.length,(mask>>i)&1);
      if(!parent.children.length)continue;
      const [m]=parent.children,key=i?'arm':'head';
      assert.equal(m.color,color);
      assert.equal(m.userData.bodyV2,['headband','rightArmband','leftArmband'][i]);
      assert.equal(m.scale.x,i===1?-1:1);
      if(shared.has(key))assert.equal(m.geometry,shared.get(key));
      shared.set(key,m.geometry);
    }
  }
});
test('closed band loops fit above the ears and clear the elbow deformation',()=>{
  const c=context(),make=vm.runInContext('hybridBandGeometry',c);
  const weights=vm.runInContext('hybridArmWeights',c);
  for(const profile of ['arm','bald','taper','cornrows']){
    const {position:p,index}=make(bandsT,profile),n=profile==='arm'?16:24;
    assert.equal(p.length,12*n);
    assert.ok(p.every(Number.isFinite));
    assert.equal(index.length,18*n);
    assert.ok(index.every(i=>i>=0&&i<4*n));
    for(let j=0;j<3;j++)assert.ok(index.slice(j*6*n+(n-1)*6,(j+1)*6*n).includes(j*n));
    for(let i=0;i<p.length;i+=3){
      const y=p[i+1],z=p[i+2];
      if(profile==='arm'){
        assert.ok(y>=-5.43&&y<=-3.77);
        assert.equal(weights(y,D.elbowY,D.bendSpan,z)[0],1);
      }else if(Math.abs(z)<.6)assert.ok(y>.61);
    }
  }
});
test('existing roster overrides accept each optional boolean without changing old looks',()=>{
  const {load}=require('./harness.cjs');
  const g=load(path.join(__dirname,'../dist/who-got-next.html'),{preset:'player-roles',search:'?body=hybrid'});
  const resolve=flags=>JSON.parse(g.run(`JSON.stringify(WGN.resolveConfig('player-roles',{roster:{0:${JSON.stringify(flags)}}}).ROSTER)`));
  const base=resolve({});
  for(const key of ['hasHeadband','hasRightArmband','hasLeftArmband']){
    assert.equal(key in base[0],false);
    assert.deepEqual(resolve({[key]:true}),[{...base[0],[key]:true},...base.slice(1)]);
    assert.throws(()=>resolve({[key]:'yes'}),/must be a boolean/);
  }
  assert.throws(()=>resolve({hasBands:true}),/unknown name/);
  assert.deepEqual(resolve({}),base);
});

test('uniform hem curves above the split cuffs, without a flat slab silhouette',()=>{
  const hem=decode(D.parts.jersey.slots.hem).points;
  const front=hem.filter(([x,,z])=>x>=0&&z>=0);
  const side=Math.min(...front.filter(([x,,z])=>x>4.5&&z<.1).map(p=>p[1]));
  const center=Math.min(...front.filter(([x])=>x<.1).map(p=>p[1]));
  assert.ok(side-center>.5,'the side follows a visible curved hem');
  const cuff=decode(D.parts.shorts.slots.hem).points.filter(([,y])=>y<-7);
  assert.ok(cuff.length>=32,'a round cuff has enough silhouette segments');
  assert.ok(cuff.every(([x])=>x+3.3>0),'individual cuffs keep a gap');
});

test('uniform pass preserves authored arms, face, hair, and every other rig mesh',()=>{
  const unchanged={...D,parts:{...D.parts}};
  // the bare thigh and calf were rounded on purpose (2026-12-16); arms, face, hair, socks, shoes and the rest stay pinned
  for(const key of ['jersey','shorts','pelvis','thigh','calf'])delete unchanged.parts[key];
  const sha=require('node:crypto').createHash('sha256').update(JSON.stringify(unchanged)).digest('hex');
  assert.equal(sha,'eea908d50914ba972da3181d208cdd361ec78effd4d31d1986be2af79697231e');
});
test('shorts seat keeps the front panel upright and rolls the closure underneath',()=>{
  const {points}=decode(D.parts.pelvis.slots.primary);
  assert.deepEqual(Object.keys(D.parts.pelvis.slots),['primary']);
  const front=(y)=>Math.max(...points.filter(([x,h])=>Math.abs(x)<1.4&&h===y).map(p=>p[2]));
  assert.ok(front(-.59)>2.9&&Math.abs(front(0)-front(-.59))<.20,
    'the front should face the same light down to the tucked edge');
  assert.ok(front(-1.03)<2.35,'the underside is tucked behind the bright face');
});
test('blend is confined to the overlapping front cloth above the cuffs',()=>{
  const blend=vm.runInContext('shortsFrontBlend',context());
  assert.ok(blend(0,-1,2.4,true)>.9);
  assert.ok(blend(-2,0,2.4,false)>.9);
  assert.equal(blend(0,-1,-2.4,true),0);
  assert.equal(blend(2,0,2.4,false),0);
  assert.equal(blend(-2,-7,2.4,false),0);
});
test('rounded collar: one thin secondary trim loop around the neck, clear of the neck skin, with no corner notch',()=>{
  const {points,idx}=decode(D.parts.jersey.slots.secondary),key=p=>p.join(',');
  // the collar trim: secondary cloth inside the straps (the armhole binding and side stripes sit further out)
  const tris=[];for(let i=0;i<idx.length;i+=3){const t=[idx[i],idx[i+1],idx[i+2]].map(k=>points[k]);if(t.every(p=>Math.abs(p[0])<3&&p[1]>14.5))tris.push(t);}
  assert.ok(tris.length>=60,'a finely sampled band, not a few blocks');
  const parent=new Map(),find=k=>{while(parent.get(k)!==k)k=parent.get(k);return k;},join=(a,b)=>parent.set(find(a),find(b));
  for(const t of tris)for(const p of t)if(!parent.has(key(p)))parent.set(key(p),key(p));
  for(const t of tris){join(key(t[0]),key(t[1]));join(key(t[1]),key(t[2]));}
  assert.equal(new Set([...parent.keys()].map(find)).size,1,'one continuous loop: front, over both shoulders, back');
  const pts=tris.flat();assert.ok(pts.some(p=>p[2]>2.9)&&pts.some(p=>p[2]<-2.6),'front and back');
  assert.ok(pts.some(p=>p[0]<-2.4)&&pts.some(p=>p[0]>2.4),'both shoulders');
  // thin: no trim vertex lies more than ~0.5 below the neckline it binds (the old centre band was 0.76 tall with notched corners)
  const front=pts.filter(p=>p[2]>0&&Math.abs(p[0])<.05).map(p=>p[1]);assert.ok(Math.max(...front)-Math.min(...front)<=.5);
  // clear of the smooth neck skin everywhere (the faceted skin lies inside it); where the collar reuses the old cloth depth
  // the clearance is at least COLLAR_FLOOR (0.3)
  const NECK=[[11,5.13,2.7,0],[14,5.42,2.85,0],[15.36,6.62,2.71,-.08],[16.5,6.42,2.47,-.14],[17.4,4.81,2.32,-.13],[18.4,2.77,2.02,-.1],[19.1,1.98,1.88,-.06]];
  for(const [x,y,z] of pts){const k=NECK.findIndex((r,i)=>i<NECK.length-1&&r[0]<=y&&y<=NECK[i+1][0]);if(k<0)continue;
    const [y0,rx0,rz0,c0]=NECK[k],[y1,rx1,rz1,c1]=NECK[k+1],t=(y-y0)/(y1-y0),rx=rx0+t*(rx1-rx0),rz=rz0+t*(rz1-rz0),cz=c0+t*(c1-c0);
    if(Math.abs(x)>=rx)continue;const skin=Math.sign(z||1)*cz+rz*Math.sqrt(1-(x/rx)**2);assert.ok(Math.abs(z)-skin>=.29,`${x},${y},${z}`);}
});

// Bare lower legs: rounded, smoothly lit, a calf belly that tapers into the sock, clean knee, nothing poking through the sock.
const ringsOf=(mesh,n)=>{const {points}=decode(mesh),by=new Map();for(const p of points){const y=p[1];(by.get(y)||by.set(y,[]).get(y)).push(p);}
  // a capped ring also holds its cap's centre point: drop it
  for(const [y,v] of by)if(v.length===n+1){const c=[0,2].map(k=>v.reduce((s,p)=>s+p[k],0)/v.length);
    v.splice(v.reduce((b,p,i)=>Math.hypot(p[0]-c[0],p[2]-c[1])<Math.hypot(v[b][0]-c[0],v[b][2]-c[1])?i:b,0),1);}
  return [...by.entries()].filter(([,v])=>v.length===n).sort((a,b)=>b[0]-a[0]).map(([y,v])=>({y,v,front:Math.max(...v.map(p=>p[2])),back:Math.min(...v.map(p=>p[2])),
    w:(Math.max(...v.map(p=>p[0]))-Math.min(...v.map(p=>p[0])))/2}));};
test('bare legs: smooth-lit, rounded rings, calf belly behind a straight shin, tapering into the sock',()=>{
  const P=D.parts;assert.equal(P.calf.smooth,true);assert.equal(P.thigh.smooth,true);
  for(const k of ['jersey','torso','pelvis','shorts','sock','shoe','arm'])assert.ok(!P[k].smooth,k);
  const calf=ringsOf(P.calf.slots.skin,12),bare=calf.filter(r=>r.y<=.32&&r.y>=-6.71);
  assert.ok(calf.length>=10&&bare.length>=8,'closely ringed where the leg is bare');
  for(const [a,b] of bare.slice(0,-1).map((r,i)=>[r,bare[i+1]]))assert.ok(a.y-b.y<=1,'no ring gap over 1 unit: '+a.y+' to '+b.y);
  const at=y=>bare.reduce((p,r)=>Math.abs(r.y-y)<Math.abs(p.y-y)?r:p),belly=bare.reduce((p,r)=>r.back<p.back?r:p);
  assert.ok(belly.y<=-2.4&&belly.y>=-4.6,'calf belly sits high on the calf: '+belly.y);
  assert.ok(at(-6.71).back>belly.back+.6&&at(-6.71).w<belly.w-.35,'and tapers toward the ankle');
  for(const r of bare.filter(r=>r.y<-1.22))assert.ok(r.front<=at(-1.22).front+.05,'the shin stays straight below the knee');
  // the profile bends gently from ring to ring (slope changes stay small): no stacked steps
  const slope=(k,i)=>(bare[i][k]-bare[i-1][k])/(bare[i-1].y-bare[i].y);
  for(let i=2;i<bare.length;i++)for(const k of ['back','front','w'])assert.ok(Math.abs(slope(k,i)-slope(k,i-1))<=.5,`${k} kinks at ${bare[i-1].y}`);
});
test('bare legs: clean knee without ballooning, calf inside the sock everywhere the sock covers it',()=>{
  const P=D.parts,calf=ringsOf(P.calf.slots.skin,12),thigh=ringsOf(P.thigh.slots.skin,12);
  const knee=calf.find(r=>r.y===.32),ring=thigh.find(r=>Math.abs(r.y+10.7)<1e-9);
  assert.ok(knee&&ring,'the thigh is 12-sided like the calf');
  assert.ok(ring.front-knee.front>=0&&ring.front-knee.front<=.06&&knee.back-ring.back>=0&&knee.back-ring.back<=.06&&ring.w-knee.w<=.06,
    'the thigh knee ring wraps the calf knee ring by a hair, no bulge');
  assert.ok(knee.front<=2.15&&knee.w<=1.6,'knee no wider than before');
  // the sock is a 10-sided loft: test each calf ring at and below the sock top against the sock section at that height
  const sock=ringsOf(P.sock.slots.sock,10),inside=(q,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,,zi]=poly[i],[xj,,zj]=poly[j];
    if((zi>q[2])!==(zj>q[2])&&q[0]<(xj-xi)*(q[2]-zi)/(zj-zi)+xi)c=!c;}return c;};
  const sockAt=y=>{const i=sock.findIndex((r,k)=>k<sock.length-1&&r.y>=y&&sock[k+1].y<=y);if(i<0)return null;const a=sock[i],b=sock[i+1],t=(a.y-y)/(a.y-b.y);
    return a.v.map((p,k)=>[p[0]+t*(b.v[k][0]-p[0]),y,p[2]+t*(b.v[k][2]-p[2])]);};
  const covered=calf.filter(r=>r.y<=sock[0].y);assert.ok(covered.length>=2);
  for(const r of covered){const poly=sockAt(r.y);if(!poly)continue;for(const p of r.v)assert.ok(inside(p,poly),`calf ${p} pokes through the sock`);}
});
