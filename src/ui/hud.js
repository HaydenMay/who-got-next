'use strict';
// HUD: score line, rules subtitle, buttons, note, tip. Plus applyText(): fills static page text from TEXT.
function renderHud(){const drill=g.mode==='drill';scoreEl.innerHTML=drill?TEXT.hud.drillScore(g.drill.stops,g.drill.buckets):TEXT.hud.gameScore(g.score[0],g.score[1]);rules.textContent=drill?TEXT.hud.rulesDrill:TEXT.hud.rulesGame();sb.classList.toggle('hide',!g.active||drill);md.textContent=!g.active?TEXT.btn.drill:drill?TEXT.btn.threeOnThree:TEXT.btn.drillShort;note.textContent=liveNote(g.msg);sb.disabled=!g.active||g.win||g.wait>0||g.ready>0||g.possession!==0||!!g.flight||g.mustClear||!!g.passFirst;sb.textContent=g.possession===0?(g.passFirst?TEXT.btn.passFirst:g.mustClear?TEXT.btn.clearIt:TEXT.btn.holdToShoot):TEXT.btn.defending;rb.textContent=g.win?TEXT.btn.rematch:g.active?(drill?TEXT.btn.restartDrill:TEXT.btn.restart):TEXT.btn.startGame;tip.textContent=drill&&g.active?TEXT.tips.drill:!g.active||g.win?TEXT.tips.idle:gestPoss()===0?TEXT.tips.off:TEXT.tips.def;syncPassButtons();}
// The live note: g.msg unless it is routine play-by-play (TEXT.quietMsg), which leaves the note empty.
const quietNotes=new Set((TEXT.quietMsg||[]).map(k=>TEXT.msg[k]).filter(m=>typeof m==='string'));
const liveNote=m=>quietNotes.has(m)?'':m;
function applyText(){const q=s=>document.querySelector(s),set=(s,t)=>{const e=q(s);if(e)e.textContent=t;};
  document.title=TEXT.title+' v'+CFG.version;set('#gameName',TEXT.gameName);set('#menuTitle',TEXT.gameName);set('#menuSub',TEXT.menu.idle());set('#rules',TEXT.hud.rulesGame());
  set('#resume',TEXT.btn.resume);set('#restart',TEXT.btn.startGame);set('#mode',TEXT.btn.drill);set('#howBtn',TEXT.btn.howTo);set('#shoot',TEXT.btn.holdToShoot);set('#gfx',TEXT.gfx.prefix+TEXT.gfx.loading);
  const mb=q('#menuBtn');if(mb){mb.textContent=TEXT.btn.menu;if(mb.setAttribute)mb.setAttribute('aria-label',TEXT.btn.menuAria);}if(canvas.setAttribute)canvas.setAttribute('aria-label',TEXT.aria.court);
  const ul=q('#how ul');if(ul)ul.innerHTML=TEXT.howTo().map(([b,t])=>'<li><b>'+b+'</b> '+t+'</li>').join('');}

// Presentation only: show the human carrier's authored display name or jersey at their control marker.
function renderCarrierId(){const e=document.querySelector('#carrierId');if(!e)return;const i=g.control,p=g.p&&g.p[i];
  if(!g.active||g.win||g.wait||g.ready||g.possession!==0||g.carry!==i||g.flight||!p||p.off){e.hidden=true;return;}
  const player=matchupRoster[i];if(!player){e.hidden=true;return;}e.textContent=typeof player.displayName==='string'&&player.displayName.trim()?player.displayName.trim():'#'+player.jersey;e.hidden=false;
  const r=canvas.getBoundingClientRect();if(!r.width||!r.height){e.hidden=true;return;}const point=GL&&GL.markerCss?GL.markerCss():[p.x/W*r.width,(p.y+LAYOUT.player.ringDy)/H*r.height];if(!point){e.hidden=true;return;}
  const ox=canvas.offsetLeft||0,oy=canvas.offsetTop||0;   // the court band's place in the stage (0 unless the full-height prototype moved it)
  const half=(e.offsetWidth||35)/2;e.style.left=(ox+clamp(point[0],half+3,r.width-half-3))+'px';
  let top=clamp(point[1]+22,10,r.height-10);
  if(g.shot){
    const M=LAYOUT.meter,[,y]=shotMeterPosition(p),scale=r.height/H,halfH=(e.offsetHeight||20)/2,gap=4;
    const below=(y+M.h+Math.max(M.tickH,M.frame))*scale+gap+halfH;
    // If space is tight, clear the feedback line above the meter instead of clipping the badge.
    const above=(y+M.labelDy-12)*scale-gap-halfH;
    top=below+halfH<=r.height?clamp(top,below,r.height-halfH):Math.max(halfH,above);
  }
  e.style.top=(oy+top)+'px';}
