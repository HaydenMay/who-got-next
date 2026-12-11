'use strict';
// Opt-in review only. Without the flag, this does not change the live two-tap controls.
const passReviewDefault=null; // The standalone private preview sets this to 'aim'.
const passReviewMode=typeof location!=='undefined'?(new URLSearchParams(location.search).get('passButtons')??passReviewDefault):null;
const aimPassOn=passReviewMode==='aim';
const passButtonsOn=passReviewMode==='1'||aimPassOn;
const passButtonsEl=document.querySelector('#passButtons');
const passButtons=[document.querySelector('#passToA'),document.querySelector('#passToB')];
const passAimButton=document.querySelector('#passAim');
const passPresses=new Map();
const cancelPassButtons=()=>passPresses.clear();
// On a completed Blue pass only, keep the held movement input with the user.
// Only reassign movement ownership; the old tap fingerprint must remain stale.
function handoffAimStick(nextControl){
  if(aimPassOn&&!PAUSED&&ptr&&!ptr.dead&&ptr.kind==='stick'&&ptr.poss===0&&g.stick&&
     !stickStale(ptr)&&g.control===g.carry)ptr.ctrl=nextControl;
}
// Aim preview only: a completed Blue pass (the mandatory first pass included) starts the receiver at catchRampStart of the requested speed,
// easing to full over catchRampTime. The clock starts at the catch and runs whether or not he moves (waiting leaves no late ramp).
// Aim preview only: AI off-ball defenders (both teams) give a modest visible cushion (previewDenyGap, previewShooterCut, previewNoThreeGap).
// Movement stays bounded (denySpeed off ball; on the catch the normal on-ball defense closes at onBallSpeed).
const previewOffBall=()=>aimPassOn&&CFG.offBallCushion;
function startCatchRamp(i){if(aimPassOn)g.catchRamp={i,t:0};}
const directPassReady=()=>!PAUSED&&live()&&g.mode==='game'&&g.possession===0&&
  !g.flight&&!g.shot&&g.carry===g.control&&!!g.p[g.carry]&&!g.p[g.carry].off;
const directPassTargets=()=>[0,1,2].filter(i=>i!==g.carry);
const passSnapshot=()=>({deadTurn:g.deadTurn,turn:g.turn,carry:g.carry,control:g.control,players:g.p});
const validPassPress=from=>from.deadTurn===g.deadTurn&&from.turn===g.turn&&from.carry===g.carry&&from.control===g.control&&from.players===g.p;
function aimedPassTarget(){
  if(!directPassReady())return null;
  // Use raw intent, not actual velocity: the check and a stopped dribble still allow aiming.
  const v=ptr&&!ptr.dead&&g.stick?g.stick:keyVec();
  const m=v?Math.hypot(v.dx,v.dy):0;
  // Neutral stick, or nobody inside the aim cone: the nearest eligible teammate (lower roster slot on a tie). Positive aim always wins.
  if(m<=CFG.stickDead)return nearestPassTarget();
  const p=g.p[g.carry],minAlign=Math.cos(Math.PI*48/180);
  let best=null,align=minAlign,distance=Infinity;
  for(const i of directPassTargets()){
    const q=g.p[i];if(q.off)continue;
    const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(!d)continue;
    const dot=(dx*v.dx+dy*v.dy)/(d*m);
    if(dot>align||(best!==null&&dot===align&&d<distance)){best=i;align=dot;distance=d;}
  }
  return best??nearestPassTarget();
}
function nearestPassTarget(){
  const p=g.p[g.carry];let best=null,distance=Infinity;
  for(const i of directPassTargets()){const q=g.p[i];if(q.off)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<distance){best=i;distance=d;}}   // strict <: slot order breaks ties
  return best;
}
function tryDirectPass(i,from){
  if(!directPassReady()||!Number.isInteger(i)||i<0||i>2||i===g.carry||g.p[i].off||
     !validPassPress(from))return;
  pass(i);  // Same flight, interception, first-pass and clear rules as a court pass.
}
function syncPassButtons(){
  if(!passButtonsOn)return;
  const ready=directPassReady(),targets=directPassTargets();
  passButtonsEl.classList.toggle('pass-unavailable',!ready);
  if(aimPassOn){
    // Snapshot the receiver on button-down; releasing the stick first must not cancel a good tap.
    const heldPass=Array.from(passPresses.values()).find(s=>s.button===passAimButton&&validPassPress(s));
    const i=heldPass?.i??aimedPassTarget(),jersey=i===null?null:ROSTER[i]?.jersey;
    const label=jersey==null?'Pass':'Pass #'+jersey;
    if(passAimButton.textContent!==label){passAimButton.textContent=label;passAimButton.setAttribute('aria-label',jersey==null?'Aim the stick at a teammate to pass':'Pass to #'+jersey);}
    const disabled=!ready||jersey==null||g.p[i].off;
    if(passAimButton.disabled!==disabled)passAimButton.disabled=disabled;
  }else passButtons.forEach((b,k)=>{
    const i=targets[k],jersey=ROSTER[i]?.jersey;
    const label=jersey==null?'':'#'+jersey;
    if(b.textContent!==label){b.textContent=label;b.setAttribute('aria-label','Pass to '+label);}
    const disabled=!ready||jersey==null||g.p[i].off;
    if(b.disabled!==disabled)b.disabled=disabled;
  });
  if(!sb.disabled&&sb.textContent!== 'Shoot')sb.textContent='Shoot';
}
if(passButtonsOn){
  passButtonsEl.hidden=false;
  app.classList.add('pass-buttons-preview');
  passAimButton.hidden=!aimPassOn;
  passButtons.forEach(b=>{b.hidden=aimPassOn;});
  (aimPassOn?[passAimButton]:passButtons).forEach((b,k)=>{
    const target=()=>aimPassOn?aimedPassTarget():directPassTargets()[k];
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0||b.disabled||!directPassReady())return;
      const i=target();if(i===null)return;
      if(e.cancelable)e.preventDefault();
      try{b.setPointerCapture(e.pointerId);}catch(_){}
      passPresses.set(e.pointerId,{...passSnapshot(),button:b,i,x:e.clientX,y:e.clientY,t:e.timeStamp});
    });
    b.addEventListener('pointermove',e=>{const s=passPresses.get(e.pointerId);if(s&&Math.hypot(e.clientX-s.x,e.clientY-s.y)>CFG.tapMaxPx)passPresses.delete(e.pointerId);});
    b.addEventListener('pointercancel',e=>passPresses.delete(e.pointerId));
    b.addEventListener('lostpointercapture',e=>passPresses.delete(e.pointerId));
    b.addEventListener('pointerup',e=>{
      const s=passPresses.get(e.pointerId);passPresses.delete(e.pointerId);
      if(!s||s.button!==b||e.timeStamp-s.t>CFG.tapMaxMs||Math.hypot(e.clientX-s.x,e.clientY-s.y)>CFG.tapMaxPx)return;
      const r=b.getBoundingClientRect();
      if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)tryDirectPass(s.i,s);
    });
    // Native keyboard/assistive activation only. Pointer clicks are already handled on release.
    b.addEventListener('click',e=>{if(e.detail===0&&!b.disabled)tryDirectPass(target(),passSnapshot());});
  });
}
