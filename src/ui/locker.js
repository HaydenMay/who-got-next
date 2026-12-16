'use strict';
// ============================================================================================
// CREW LOCKER screen (Home > Crew Locker). One 3D figure in the selected kit, the kit's name and requirement, and a swatch grid of
// the default kit + the 30 earned kits. Tap any swatch to preview it; only an earned kit can be worn. The equipped kit is saved in
// the locker store and dresses the Blue side in Circuit games (src/render/body-v2.js).
// ?showcase=1: a read-only review view. All 30 preview; nothing equips and nothing is written.
// ============================================================================================
const lockerScreen=document.getElementById('lockerScreen');
const LOCKER_SHOWCASE=(()=>{try{return new URLSearchParams(typeof location==='undefined'?'':location.search).get('showcase')==='1';}catch(_){return false;}})();
let lockerSel=null,lockerStage=null,lockerReturn=null;
const lockerAll=()=>[WGN.locker.defaultKit,...WGN.locker.kits];
const lockerReduced=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){return false;}};
function lockerStopStage(){if(lockerStage){lockerStage.stop();lockerStage=null;}}
function lockerFigure(){
  const r=CIRCUIT.run,ro=(r.active&&r.team&&r.team[0])||ROSTER[0];
  // Display the full kit without changing the player's equipped accessories.
  return {...ro,hasHeadband:true,hasLeftArmband:true,hasRightArmband:true};
}
function renderLockerPreview(kit){lockerStopStage();const cv=byId('lockerPreview'),fb=byId('lockerSwatchFallback');
  lockerStage=typeof GL!=='undefined'&&GL&&GL.kitPreview?GL.kitPreview(cv,lockerFigure(),{primary:kit.primary,secondary:kit.secondary},
    {animate:!lockerReduced(),visible:()=>!!lockerScreen&&!lockerScreen.classList.contains('hide')}):null;
  // No WebGL: show the two colors as a plain swatch instead of an empty box.
  if(fb){fb.classList.toggle('hide',!!lockerStage);fb.style.background=`linear-gradient(135deg,${kit.primary} 0 58%,${kit.secondary} 58% 100%)`;}
  if(cv)cv.classList.toggle('hide',!lockerStage);}
function renderLocker(note=''){
  if(!lockerScreen)return;const T=WGN.locker.text,S=LOCKER.state(),kits=lockerAll(),earned=WGN.locker.kits.filter(k=>S.owned.has(k.id)).length;
  if(!lockerSel||!kits.some(k=>k.id===lockerSel))lockerSel=S.equipped;
  const kit=kits.find(k=>k.id===lockerSel),own=S.owned.has(kit.id),wearing=S.equipped===kit.id;
  byId('lockerCount').textContent=T.owned(earned,WGN.locker.kits.length);
  const banner=byId('lockerBanner');banner.textContent=LOCKER_SHOWCASE?T.showcase:S.status==='future'?T.future:'';banner.classList.toggle('hide',!banner.textContent);
  byId('lockerKitName').textContent=kit.name;
  byId('lockerKitReq').textContent=kit.id===WGN.locker.defaultKit.id?'Free. Your crew\'s home kit.':kit.text;
  const state=byId('lockerKitState'),equip=byId('lockerEquip');
  state.textContent=LOCKER_SHOWCASE?T.preview:wearing?T.equipped:own?'':T.locked;state.setAttribute('data-state',wearing?'wearing':own?'owned':'locked');
  const canEquip=!LOCKER_SHOWCASE&&own&&!wearing&&S.status!=='future'&&S.status!=='error';
  equip.textContent=T.equip;equip.classList.toggle('hide',LOCKER_SHOWCASE||wearing||!own);equip.disabled=!canEquip;
  byId('lockerNote').textContent=note;
  const grid=byId('lockerGrid');if(!grid||!grid.appendChild)return;grid.textContent='';   // (test harness DOM has no tree)
  kits.forEach(k=>{const b=document.createElement('button'),o=S.owned.has(k.id);b.type='button';b.className='locker-swatch'+(o?'':' locked')+(S.equipped===k.id?' worn':'');
    b.setAttribute('role','radio');b.setAttribute('aria-checked',String(k.id===lockerSel));
    b.setAttribute('aria-label',k.name+', '+(S.equipped===k.id?T.equipped:o?'earned':T.locked));
    b.style.setProperty('--kit-a',k.primary);b.style.setProperty('--kit-b',k.secondary);
    const lock=document.createElement('span');lock.className='locker-lock';lock.setAttribute('aria-hidden','true');if(b.appendChild)b.appendChild(lock);
    b.onclick=()=>{if(lockerSel===k.id)return;lockerSel=k.id;renderLocker();renderLockerPreview(k);};grid.appendChild(b);});
}
function equipSelected(){if(LOCKER_SHOWCASE)return false;const id=lockerSel;
  if(!LOCKER.state().owned.has(id))return false;const ok=LOCKER.equip(id);
  if(ok&&typeof GL!=='undefined'&&GL&&GL.refreshRoster&&CIRCUIT.run.active)GL.refreshRoster();
  renderLocker(ok?'':WGN.locker.text.saveFailed);if(ok)byId('lockerEquip')?.blur?.();return ok;}
function showLocker(trigger){if(!lockerScreen)return;lockerReturn=trigger||null;
  if(typeof cancelMatchupAuto==='function')cancelMatchupAuto();homeScreen.classList.add('hide');mapScreen.classList.add('hide');PAUSED=true;
  if(!LOCKER_SHOWCASE)LOCKER.drain();lockerSel=LOCKER.state().equipped;lockerScreen.classList.toggle('showcase',LOCKER_SHOWCASE);lockerScreen.classList.remove('hide');renderLocker();
  renderLockerPreview(lockerAll().find(k=>k.id===lockerSel));byId('lockerBack')?.focus?.({preventScroll:true});}
function hideLocker(){lockerStopStage();if(lockerScreen)lockerScreen.classList.add('hide');showHomeMap('home');
  const back=lockerReturn||byId('homeLocker');lockerReturn=null;if(back&&back.focus)back.focus({preventScroll:true});}
if(lockerScreen){
  bindClick(byId('homeLocker'),()=>{if(typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready)showLocker(byId('homeLocker'));});
  bindClick(byId('lockerBack'),hideLocker);bindClick(byId('lockerEquip'),equipSelected);
  lockerScreen.addEventListener?.('keydown',e=>{if(e.key==='Escape'){e.preventDefault();hideLocker();}});
  // Showcase: open straight into the read-only Locker once the 3D layer has loaded.
  if(LOCKER_SHOWCASE&&typeof addEventListener==='function')addEventListener('load',()=>showLocker());
}
