'use strict';
// Pause menu / start menu (presentation + input hygiene only).
function cancelInputs(){g.recov=null;ptr=null;g.stick=null;hideStick();taps.clear();held.clear();g.shot=null;shotPointer=null;}   // an open menu never leaves a held stick, tap or Shoot hold behind
function renderMenu(){resumeB.classList.toggle('hide',!g.active||g.win);menuSub.textContent=!g.active?TEXT.menu.idle():g.win?g.msg:g.mode==='drill'?TEXT.menu.pausedDrill(g.drill.stops,g.drill.buckets):TEXT.menu.pausedGame(g.score[0],g.score[1]);}
function openMenu(){PAUSED=true;cancelInputs();renderHud();renderMenu();menu.classList.remove('hide');}
function closeMenu(){PAUSED=false;menu.classList.add('hide');howEl.classList.add('hide');try{localStorage.setItem(CFG.storageHowto,'1');}catch(_){}}
function winMenu(t){if(!g.win){winAt=0;return;}if(PAUSED)return;if(!winAt)winAt=t+CFG.winMenuDelayMs;else if(t>=winAt)openMenu();}
const bindTap=(el,fn)=>{let t=0;el.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')return;t=Date.now();fn();});el.onclick=()=>{if(Date.now()-t<CFG.ghostClickMs)return;fn();};};
const rbGo=rb.onclick,mdGo=md.onclick;
bindTap(document.querySelector('#menuBtn'),openMenu);bindTap(resumeB,closeMenu);bindTap(document.querySelector('#howBtn'),()=>howEl.classList.toggle('hide'));
bindTap(rb,()=>{rbGo();closeMenu();});bindTap(md,()=>{mdGo();closeMenu();});

const hairPreview=document.querySelector('#hairPreview');
function showHairPreview(){hairPreview.textContent='Blue #5 hair: '+({brown:'Dark brown crew',blond:'Blond crew',bald:'Bald'})[blueFiveHair];}
bindTap(hairPreview,()=>{const choices=['brown','blond','bald'];blueFiveHair=choices[(choices.indexOf(blueFiveHair)+1)%choices.length];showHairPreview();});
showHairPreview();
