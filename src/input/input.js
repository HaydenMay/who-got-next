'use strict';
// Touch, mouse and keyboard.
// ONE floating stick for offense and defense: touch in the lower-left zone plants it at that point; slide = move (proportional); lift/cancel = stop.
// Taps (on the court, or a quick still touch in the zone): offense = aim / confirm pass; defense = switch. A tap that travels is a drag: nothing.
// Two touches at once are fine: one stick + one tap, each tracked by pointer id.
const stickStale=p=>!g.active||g.win||p.dt!==g.deadTurn||(!g.wait&&p.ctrl!==g.control);   // never steer a different player
const tapStale=p=>!g.active||g.win||p.dt!==g.deadTurn||p.turn!==g.turn||p.poss!==g.possession||p.carry!==g.carry||p.ctrl!==g.control; // never fire a stale action
function killIfStale(){if(ptr&&!ptr.dead&&stickStale(ptr)){ptr.dead=true;g.stick=null;hideStick();}for(const t of taps.values())if(tapStale(t))t.dead=true;}
function showStick(x,y,dx,dy){const Rr=CFG.stickRadius,d=Math.hypot(dx,dy),k=d>Rr?Rr/d:1;stickEl.style.display='block';stickEl.style.left=x+'px';stickEl.style.top=y+'px';knobEl.style.left=(dx*k)+'px';knobEl.style.top=(dy*k)+'px';}
function hideStick(){if(stickEl&&stickEl.style)stickEl.style.display='none';}
function styleStick(){const s=(el,d)=>{el.style.width=el.style.height=d+'px';};s(ringEl,CFG.stickRadius*2);s(dzEl,CFG.stickDead*2);s(knobEl,CFG.stickKnob);const st=stickEl.style;st.setProperty('--ring',COLORS.stick.ring);st.setProperty('--fill',COLORS.stick.fill);st.setProperty('--knob',COLORS.stick.knob);}
function inZone(e){const r=canvas.getBoundingClientRect();return e.clientX<innerWidth*CFG.stickZoneW&&e.clientY>r.top+r.height*CFG.stickZoneTop;}
function tapAt(e,offense){const b=canvas.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){if(offense)g.target=null;return;}
  const pt={x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height+CFG.tapPickYOffset};let i=[0,1,2].filter(i=>!g.p[i].off&&dist(pt,g.p[i])<CFG.tapPickRadius).sort((i,j)=>dist(pt,g.p[i])-dist(pt,g.p[j]))[0];
  if(offense){if(i!==undefined)pick(i);else g.target=null;}else if(i!==undefined)switchDef(i);}
function doTap(p,e){if(p.poss===0){if(p.liveAtDown&&live())tapAt(e,true);}else tapAt(e,false);}
function keyVec(){let x=0,y=0;for(const k of held){const v=CFG.keys.move[k];if(v){x+=v[0];y+=v[1];}}const d=Math.hypot(x,y);return d?{dx:x/d*CFG.stickRadius,dy:y/d*CFG.stickRadius}:null;}
app.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('button'))return;if(!g.active||g.win)return;
  const kind=(!ptr||ptr.dead)&&inZone(e)?'stick':e.target===canvas?'tap':null;if(!kind)return;
  try{app.setPointerCapture(e.pointerId);}catch(_){}
  const p={id:e.pointerId,kind,sx:e.clientX,sy:e.clientY,t0:e.timeStamp,dt:g.deadTurn,ctrl:g.wait?0:g.control,poss:g.possession,turn:g.turn,carry:g.carry,liveAtDown:live(),moved:false,dead:false};
  if(kind==='stick'){ptr=p;g.stick={dx:0,dy:0};showStick(e.clientX,e.clientY,0,0);}else taps.set(e.pointerId,p);if(e.cancelable)e.preventDefault();});
app.addEventListener('pointermove',e=>{killIfStale();
  if(ptr&&ptr.id===e.pointerId){if(ptr.dead)return;const dx=e.clientX-ptr.sx,dy=e.clientY-ptr.sy;if(Math.hypot(dx,dy)>CFG.stickDead)ptr.moved=true;g.stick={dx,dy};showStick(ptr.sx,ptr.sy,dx,dy);return;}
  const t=taps.get(e.pointerId);if(t&&Math.hypot(e.clientX-t.sx,e.clientY-t.sy)>CFG.tapMaxPx)t.moved=true;});
const cancelPtr=e=>{if(ptr&&ptr.id===e.pointerId){ptr=null;g.stick=null;hideStick();}taps.delete(e.pointerId);};
app.addEventListener('pointercancel',cancelPtr);app.addEventListener('lostpointercapture',cancelPtr);
app.addEventListener('pointerup',e=>{
  if(ptr&&ptr.id===e.pointerId){const p=ptr;ptr=null;g.stick=null;hideStick();if(!p.dead&&!stickStale(p)&&!p.moved&&e.timeStamp-p.t0<=CFG.tapMaxMs&&!tapStale(p))doTap(p,e);return;}
  const t=taps.get(e.pointerId);if(!t)return;taps.delete(e.pointerId);if(t.dead||t.moved||tapStale(t)||Math.hypot(e.clientX-t.sx,e.clientY-t.sy)>CFG.tapMaxPx)return;doTap(t,e);});
sb.onpointerdown=e=>{if(sb.disabled||PAUSED)return;sb.setPointerCapture(e.pointerId);shotPointer=e.pointerId;beginShot(e.timeStamp);};sb.onpointerup=e=>{if(e.pointerId===shotPointer){shotPointer=null;fire(e.timeStamp);}};sb.onpointercancel=()=>{shotPointer=null;g.shot=null;};rb.onclick=()=>reset(g.active?g.mode:'game');md.onclick=()=>reset(!g.active?'drill':g.mode==='drill'?'game':'drill');
addEventListener('keydown',e=>{if(PAUSED)return;if(e.target===rb&&e.key===CFG.keys.shoot)return;if(CFG.keys.move[e.key]){e.preventDefault();held.add(e.key);}else if(CFG.keys.pass.includes(e.key)&&!e.repeat)pick(CFG.keys.pass.indexOf(e.key));else if(e.key===CFG.keys.shoot){e.preventDefault();if(!e.repeat)beginShot(e.timeStamp);}});
addEventListener('keyup',e=>{held.delete(e.key);if(PAUSED)return;if(e.key===CFG.keys.shoot&&g.shot){e.preventDefault();fire(e.timeStamp);}});addEventListener('blur',()=>held.clear());
