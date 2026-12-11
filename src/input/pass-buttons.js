'use strict';
// Opt-in review only. Without the flag, this does not change the live two-tap controls.
const passButtonsOn=typeof location!=='undefined'&&new URLSearchParams(location.search).get('passButtons')==='1';
const passButtonsEl=document.querySelector('#passButtons');
const passButtons=[document.querySelector('#passToA'),document.querySelector('#passToB')];
const passPresses=new Map();
const cancelPassButtons=()=>passPresses.clear();
const directPassReady=()=>!PAUSED&&live()&&g.mode==='game'&&g.possession===0&&
  !g.flight&&!g.shot&&g.carry===g.control&&!!g.p[g.carry]&&!g.p[g.carry].off;
const directPassTargets=()=>[0,1,2].filter(i=>i!==g.carry);
const passSnapshot=()=>({deadTurn:g.deadTurn,turn:g.turn,carry:g.carry,control:g.control,players:g.p});
function tryDirectPass(i,from){
  if(!directPassReady()||!Number.isInteger(i)||i<0||i>2||i===g.carry||g.p[i].off||
     from.deadTurn!==g.deadTurn||from.turn!==g.turn||from.carry!==g.carry||from.control!==g.control||from.players!==g.p)return;
  pass(i);  // Same flight, interception, first-pass and clear rules as a court pass.
}
function syncPassButtons(){
  if(!passButtonsOn)return;
  const ready=directPassReady(),targets=directPassTargets();
  passButtonsEl.classList.toggle('pass-unavailable',!ready);
  passButtons.forEach((b,k)=>{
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
  passButtons.forEach((b,k)=>{
    b.addEventListener('pointerdown',e=>{
      if(e.button!==0||b.disabled||!directPassReady())return;
      if(e.cancelable)e.preventDefault();
      try{b.setPointerCapture(e.pointerId);}catch(_){}
      passPresses.set(e.pointerId,{...passSnapshot(),button:b,i:directPassTargets()[k],x:e.clientX,y:e.clientY,t:e.timeStamp});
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
    b.addEventListener('click',e=>{if(e.detail===0&&!b.disabled)tryDirectPass(directPassTargets()[k],passSnapshot());});
  });
}
