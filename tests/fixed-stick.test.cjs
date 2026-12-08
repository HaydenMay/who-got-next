// Fixed bottom-left stick (preset 'mobile-input-playtest'). Real pointer events through the input layer; base center pinned at (70,520),
// below the court (court = 0..410 x 0..400; movement zone = x < 62% of the width, below 42% of the court height).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html'),C={x:70,y:520};
function game(team=0){const G=load(DIST,{preset:'mobile-input-playtest'});G.run(`stickEl.getBoundingClientRect=()=>({left:${C.x},top:${C.y},width:0,height:0});reset('game');${team?'lineup(1);':''}`);
  for(let i=0;i<70;i++)G.run('update(1/60)');return G;}
const pos=(G,i)=>JSON.parse(G.run(`JSON.stringify([g.p[${i}].x,g.p[${i}].y])`));
const stepMove=(G,i,n=1)=>{const a=pos(G,i);for(let k=0;k<n;k++)G.run('update(1/60)');const b=pos(G,i);return [b[0]-a[0],b[1]-a[1]];};
const full=G=>G.run('CFG.stickMaxSpeed/60');
test('far-right 3 o\'clock contact from the left zone = full right on the first frame (no initial drag)',()=>{const G=game();G.run('g.passFirst=false');
  G.ev('pointerdown',C.x+170,C.y,1);const [dx,dy]=stepMove(G,0);assert.ok(Math.abs(dx-full(G))<1e-6&&Math.abs(dy)<1e-6,`${dx},${dy}`);
  G.ev('pointerup',C.x+170,C.y,1);assert.deepEqual(stepMove(G,0),[0,0],'lift = zero');});
test('analog below the radius, all four directions, dead zone, slide back to center stops',()=>{const G=game();G.run('g.passFirst=false');
  G.ev('pointerdown',C.x+20,C.y,1);const a=stepMove(G,0)[0];assert.ok(a>0&&a<full(G)*.5,'half-ish offset = slower than full ('+a.toFixed(3)+')');
  for(const [x,y,ex,ey] of [[0,-80,0,-1],[0,80,0,1],[-60,0,-1,0],[60,0,1,0]]){G.ev('pointermove',C.x+x,C.y+y,1);const [dx,dy]=stepMove(G,0);assert.ok(Math.sign(Math.round(dx*1e6))===ex&&Math.sign(Math.round(dy*1e6))===ey,`${x},${y} -> ${dx},${dy}`);}
  G.ev('pointermove',C.x+4,C.y-3,1);assert.deepEqual(stepMove(G,0),[0,0],'dead zone');G.ev('pointerup',C.x,C.y,1);});
test('same-finger release, pointercancel and lost capture all stop; pause and app-hide clear the stick',()=>{const G=game();G.run('g.passFirst=false');
  for(const end of ['pointercancel','lostpointercapture']){G.ev('pointerdown',C.x+90,C.y,1);assert.ok(stepMove(G,0)[0]>0);G.ev(end,0,0,1);assert.deepEqual(stepMove(G,0),[0,0],end);}
  G.ev('pointerdown',C.x+90,C.y,1);G.run('openMenu();closeMenu()');assert.deepEqual(stepMove(G,0),[0,0],'pause');
  G.ev('pointerdown',C.x+90,C.y,1);G.run('cancelInputs()');assert.deepEqual(stepMove(G,0),[0,0],'visibility hidden -> cancelInputs');
  G.ev('pointerdown',C.x+90,C.y,1);G.run('cancelStick()');assert.deepEqual(stepMove(G,0),[0,0],'resize -> cancelStick');});
test('a second finger in the zone does not hijack the stick; right thumb Shoot while the left thumb holds the stick',()=>{const G=game();G.run('g.passFirst=false');
  G.ev('pointerdown',C.x+90,C.y,1);G.ev('pointerdown',C.x-40,C.y+30,2);assert.ok(stepMove(G,0)[0]>0,'still steering right');G.ev('pointerup',C.x-40,C.y+30,2);
  G.run('renderHud();sb.onpointerdown({pointerId:7,timeStamp:1})');assert.equal(G.run('!!g.shot'),true,'shot begins with the stick held');
  G.run('for(let i=0;i<20;i++)update(1/60);sb.onpointerup({pointerId:7,timeStamp:2})');assert.equal(G.run('g.flight&&g.flight.kind'),'shot');G.ev('pointerup',C.x+90,C.y,1);});
test('teammate tap inside the zone: no movement, two-tap pass still works; a clear drag from it becomes movement instead',()=>{const G=game();G.run('g.passFirst=false;g.p[1].x=110;g.p[1].y=300');   // teammate inside the zone
  const t=pos(G,1),me=pos(G,0);G.ev('pointerdown',t[0],t[1]-6,1,G.el['#court']);assert.deepEqual(stepMove(G,0,3),[0,0],'held back: no movement');G.ev('pointerup',t[0],t[1]-6,1,G.el['#court']);
  assert.equal(G.run('g.target'),1,'first tap aims');const t2=pos(G,1);G.ev('pointerdown',t2[0],t2[1]-6,1,G.el['#court']);G.ev('pointerup',t2[0],t2[1]-6,1,G.el['#court']);assert.equal(G.run('g.flight&&g.flight.kind'),'pass','second tap passes');
  const H=game();H.run('g.passFirst=false;g.p[1].x=110;g.p[1].y=300');const u=pos(H,1);H.ev('pointerdown',u[0],u[1]-6,1,H.el['#court']);H.ev('pointermove',u[0]+30,u[1]-6,1);
  const [dx]=stepMove(H,0);assert.ok(dx>0,'promoted to movement');H.ev('pointerup',u[0]+30,u[1]-6,1);assert.equal(H.run('g.target'),null,'drag is not a tap');});
test('pass first: the fixed stick cannot move the gated handler; teammate tap in the zone still opens the gate',()=>{const G=game();assert.equal(G.run('!!g.passFirst'),true);
  G.ev('pointerdown',C.x+170,C.y,1);assert.deepEqual(stepMove(G,0,10),[0,0]);G.ev('pointerup',C.x+170,C.y,1);
  G.run('g.p[1].x=110;g.p[1].y=300');const t=pos(G,1);for(let k=0;k<2;k++){G.ev('pointerdown',t[0],t[1]-6,1,G.el['#court']);G.ev('pointerup',t[0],t[1]-6,1,G.el['#court']);}
  for(let i=0;i<60&&G.run('!!g.flight');i++)G.run('update(1/60)');assert.equal(G.run('[g.carry,!!g.passFirst].join()'),'1,false');});
test('defense: same full speed; tapping a teammate in the zone switches without moving anyone',()=>{const G=game(1);G.run('g.passFirst=false;g.p[3].x=380;g.p[3].y=380');
  G.ev('pointerdown',C.x+170,C.y,1);const [dx]=stepMove(G,0);assert.ok(Math.abs(dx-full(G))<1e-6);G.ev('pointerup',C.x+170,C.y,1);
  G.run('g.p[1].x=110;g.p[1].y=300');const t=pos(G,1),me=pos(G,0);G.ev('pointerdown',t[0],t[1]-6,1,G.el['#court']);G.ev('pointerup',t[0],t[1]-6,1,G.el['#court']);
  assert.equal(G.run('g.control'),1);assert.deepEqual(pos(G,0),me);});
test('A/B: floating mode in the same build behaves like main (plants where the thumb lands, needs a drag)',()=>{const G=game();G.run("g.passFirst=false;setStickMode('floating')");
  G.ev('pointerdown',C.x+170,C.y,1);assert.deepEqual(stepMove(G,0),[0,0],'no move without a drag');G.ev('pointermove',C.x+230,C.y,1);assert.ok(stepMove(G,0)[0]>0);G.ev('pointerup',0,0,1);});
test('fixed mode hides the HOLD HERE TO MOVE tint + label; floating keeps them; the touch zone is the same in both',()=>{const G=game();G.run('g.passFirst=false');
  const zoneDrawn=()=>{G.drawLog();G.run('draw()');return G.drawLog().some(c=>c[0]==='fillText'&&c[1]==='HOLD HERE TO MOVE');};
  assert.equal(zoneDrawn(),false,'fixed: no tint/label');const inZ=[[30,200],[240,399],[250,399],[100,150]].map(([x,y])=>G.run(`inZone({clientX:${x},clientY:${y}})`));
  G.run("setStickMode('floating')");assert.equal(zoneDrawn(),true,'floating: unchanged');assert.deepEqual([[30,200],[240,399],[250,399],[100,150]].map(([x,y])=>G.run(`inZone({clientX:${x},clientY:${y}})`)),inZ);
  G.run("setStickMode('fixed')");G.ev('pointerdown',240,399,1);assert.ok(G.run('g.stick.dx')>0,'touch near the zone edge still steers');G.ev('pointerup',240,399,1);});

test('inactive and won games reject new stick input',()=>{for(const mode of ['fixed','floating']){const G=game();G.run(`setStickMode('${mode}')`);for(const [active,win] of [[false,false],[true,true]]){G.run(`ptr=null;g.stick=null;g.active=${active};g.win=${win}`);G.ev('pointerdown',C.x+90,C.y,1);assert.equal(G.run('ptr'),null,`${mode} active=${active} win=${win}`);assert.equal(G.run('g.stick'),null);}}});
