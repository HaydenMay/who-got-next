const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..','src',f+'.js'),'utf8');
const ctx=vm.createContext({});
for(const file of ['config/namespace','config/court','config/visuals','render/underpass-data'])vm.runInContext(read(file),ctx);
const {court:C,visuals:V,underpassData:rows}=JSON.parse(vm.runInContext('JSON.stringify(WGN)',ctx));
const part=name=>rows.find(row=>row[0]===name);
const angle=V.pitchDeg*Math.PI/180,s=Math.sin(angle);
const near=(x,y)=>assert.ok(Math.abs(x-y)<.01,x+' != '+y);
const points=name=>{const p=part(name)[4],out=[];
  for(let i=0;i<p.length;i+=3)out.push([p[i]/100,p[i+1]/100,p[i+2]/100]);
  return out;
};
test('Underpass export has complete indexed triangles, valid finishes and linked instances',()=>{
  assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
  for(const [name,kind,instances,palette,p,f] of rows){
    assert.ok(instances.length&&p.length%3===0&&f.length&&f.length%4===0,name);
    assert.ok(p.every(Number.isFinite)&&instances.flat().every(Number.isFinite));
    assert.ok(f.every((n,i)=>Number.isInteger(n)&&n>=0&&n<(i%4===3?palette.length:p.length/3)),name);
    assert.ok(['solid','paint','slab','cord','weave','roof','wall','glass'].includes(kind));
  }
});
test('the exported Underpass board, single rim and net coincide with the world anchors',()=>{
  const z=(C.hoop.y+V.rimH*Math.cos(angle))/s;
  for(const [key,y,d] of [['Rim',V.rimH,z],['Net',V.rimH-.5,z],['Board',V.rimH+9,z-11]]){
    assert.deepEqual(part(key)[2],[[C.hoop.x,y,d]]);
  }
  for(const [x,y,d] of points('Rim'))near(Math.hypot(Math.hypot(x,d)-9,y),1.2);
  for(const [x,y,d] of points('Board').slice(0,8)){
    near(Math.abs(x),18);near(Math.abs(y),11.5);near(Math.abs(d),.8);
  }
});
test('Underpass paint islands register to the existing court and arcs',()=>{
  for(const name of ['outer','lane','Plum']){
    const [x,y,w,h]=C.lines[name==='Plum'?'lane':name],d=name==='Plum'?0:1.1;
    const pts=points(name),xs=pts.map(a=>a[0]),ys=pts.map(a=>a[2]*s);
    near(Math.min(...xs),x-d);near(Math.max(...xs),x+w+d);
    near(Math.min(...ys),y-d);near(Math.max(...ys),y+h+d);
  }
  for(const [name,center,r] of [['Arc',C.hoop,C.arc],['Foul line',C.lines.ft,C.lines.ft.r]]){
    for(const [x,,z] of points(name)){
      near(Math.abs(Math.hypot(x-center.x,z*s-center.y)-r),1.1);assert.ok(z*s>=center.y-.01);
    }
  }
});
test('continuous abutment meets the deck and the rear light banks clear the follow camera',()=>{
  assert.deepEqual(points('Abutment'),[[-35,0,12],[445,0,12],[445,230,12],[-35,230,12]]);
  near(Math.min(...points('Soffit').map(p=>p[1])),230);
  for(const name of ['Overhead housings','Crossbeams']){
    const low=Math.min(...points(name).map(p=>p[1]));
    for(const [,y,z] of part(name)[2])if(z>35)assert.ok(y+low>180,name);
  }
});
