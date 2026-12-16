'use strict';
// Home and map do not mutate a live Circuit attempt. Checkpoint restore is user initiated from Home.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen');
let previewOrigin='home',confirmAction=null,confirmReturn=null,mapFocusReturn=null;
const mapLocations=[['park','mapLocationPark','mapParkState'],['rec','mapLocationRec','mapRecState'],['underpass','mapLocationUnderpass','mapUnderpassState']];
let mapSelection='park';
const byId=id=>document.getElementById(id);
const bindClick=(el,fn)=>{if(el)el.onclick=()=>fn();};
function syncHome(){
  const saved=CIRCUIT.savedRun(),button=byId('homeContinueCircuit');
  if(button){button.classList.toggle('hide',!saved.available);button.setAttribute('aria-hidden',String(!saved.available));}
  const label=byId('homeContinueLabel'),detail=byId('homeContinueDetail');
  if(label)label.textContent=saved.available?CT.continueRun(saved.place):'Continue Circuit';
  if(detail)detail.textContent=saved.available?(saved.offer?'Recruit offer waiting':saved.selected?'Matchup selected':'Game '+(saved.game+1)+' · '+saved.wins+' wins')+' · continue from the map':'';
  const circuitDetail=byId('homeCircuitDetail');if(circuitDetail)circuitDetail.textContent=saved.available?'Choose a court · saved run on '+saved.place:'Win games. Recruit players.';
  const status=byId('homeSaveStatus');if(status)status.textContent=CIRCUIT.saveMessage();
  const q=byId('homeQuick');if(q)q.disabled=!!CIRCUIT.run.active&&!CIRCUIT.run.over;
}
function syncMap(){
  const r=CIRCUIT.run,saved=CIRCUIT.savedRun();
  if(saved.available)mapSelection=saved.where;
  else if(r.active&&!r.over)mapSelection=r.where;
  else if(!(mapSelection==='park'||PROGRESS.unlocked(mapSelection)))mapSelection='park';
  renderMapSelection();
}
function renderMapSelection(){
  const r=CIRCUIT.run,saved=CIRCUIT.savedRun();
  for(const [zone,id,stateId] of mapLocations){
    const open=zone==='park'||PROGRESS.unlocked(zone),done=PROGRESS.cleared(zone),selected=mapSelection===zone;
    const unavailable=!!(r.active&&!r.over&&r.where!==zone),button=byId(id),state=byId(stateId);
    if(state)state.textContent=!open?'Locked':done?'Cleared':'Available';
    if(button){button.disabled=!open||unavailable;button.setAttribute('aria-pressed',String(selected));button.setAttribute('data-state',!open?'locked':done?'cleared':'available');
      button.setAttribute('aria-label',WGN.circuit.text.place[zone]+', '+(!open?'Locked':done?'Cleared':'Available')+(selected?', selected':'')+(unavailable?', unavailable during the current run':''));}
  }
  const resumeZone=r.active&&!r.over?r.where:saved.available?saved.where:null;
  const play=byId('mapPlay'),open=mapSelection==='park'||PROGRESS.unlocked(mapSelection)||resumeZone===mapSelection,unavailable=!!(r.active&&!r.over&&r.where!==mapSelection);
  // Draft builds: a new run starts at The Park. A later court plays only the run that is there, or a classic draft already pending there.
  const parkFirst=!unavailable&&open&&newRunsAtPark(mapSelection,resumeZone);
  if(play){play.disabled=!open||unavailable||parkFirst;play.textContent=resumeZone===mapSelection?WGN.circuit.text.continueRun(WGN.circuit.text.place[mapSelection]):
    parkFirst?WGN.circuit.text.crew.startsAtPark:WGN.circuit.text.mapPlay;}
}
const newRunsAtPark=(zone,resumeZone)=>proceduralOn()&&zone!=='park'&&zone!==resumeZone&&!CIRCUIT.pendingDraft(zone);
function selectMapLocation(zone){
  if(!(zone==='park'||PROGRESS.unlocked(zone)))return false;
  const r=CIRCUIT.run;if(r.active&&!r.over&&r.where!==zone)return false;
  mapSelection=zone;renderMapSelection();return true;
}
function showHomeMap(which){
  cancelMatchupAuto();if(which==='map')syncMap();else syncHome();
  matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;
  homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');
  if(which==='map'){const selected=byId(mapLocations.find(([zone])=>zone===mapSelection)?.[1]);if(selected)selected.focus({preventScroll:true});}
}
function closeRunConfirm(){
  const dialog=byId('runReplaceConfirm');if(!dialog)return;
  dialog.classList.add('hide');confirmAction=null;const focus=confirmReturn;confirmReturn=null;
  if(focus&&focus.focus)focus.focus({preventScroll:true});
}
function askRunConfirm(kind,zone,onYes,trigger){
  const dialog=byId('runReplaceConfirm'),title=byId('runReplaceTitle'),body=byId('runReplaceText'),yes=byId('runReplaceYes'),cancel=byId('runReplaceCancel');
  if(!dialog||!title||!body||!yes||!cancel)return false;
  const T=WGN.circuit.text;title.textContent=kind==='replace'?T.newRunTitle:T.abandonTitle;
  body.textContent=kind==='replace'?T.newRunText(T.place[zone]):T.abandonText;
  yes.textContent=kind==='replace'?T.newRunConfirm:T.abandonConfirm;confirmAction=onYes;confirmReturn=trigger||document.activeElement;
  dialog.classList.remove('hide');cancel.focus({preventScroll:true});return true;
}
function confirmYes(){const action=confirmAction;if(!action)return;closeRunConfirm();action();syncHome();}
function beginZone(zone,trigger){
  const r=CIRCUIT.run;
  if(r.active&&!r.over){if(r.where!==zone)return;mapScreen.classList.add('hide');if(zone==='park')parkNext();else recNext();return;}
  const saved=CIRCUIT.savedRun();
  if(saved.available&&saved.where===zone){continueCircuit();return;}
  if(newRunsAtPark(zone,saved.available?saved.where:null))return;
  if(saved.available){askRunConfirm('replace',zone,()=>{
    const replace={replaceSaved:true,expectedId:saved.id,expectedRevision:saved.revision};
    // Draft preview: the saved run is replaced only by the final pick.
    if(proceduralOn()){mapScreen.classList.add('hide');showDraft(zone,replace);return;}
    if(!CIRCUIT.start(zone,replace)){syncHome();return;}
    mapScreen.classList.add('hide');if(zone==='park')parkNext();else showScout(zone);
  },trigger);return;}
  mapScreen.classList.add('hide');if(proceduralOn()&&showDraft(zone))return;
  if(zone==='park')parkNext();else showScout(zone);
}
function continueCircuit(){
  if(!CIRCUIT.run.active&&!CIRCUIT.resume()){syncHome();return;}
  homeScreen.classList.add('hide');mapScreen.classList.add('hide');
  const r=CIRCUIT.run;
  if(CIRCUIT.canSwap()){if(challengeZone(r.where))recNext();else parkNext();return;}
  if(r.selected){circuitPregame();return;}
  if(challengeZone(r.where))recNext();else parkNext();
}
function abandonCircuit(onDone){
  if(!CIRCUIT.run.active||CIRCUIT.run.over){if(onDone)onDone();return;}
  askRunConfirm('abandon',CIRCUIT.run.where,()=>{CIRCUIT.quit();if(onDone)onDone();syncHome();},document.activeElement);
}
if(homeScreen&&mapScreen){
  const openCircuit=()=>{mapFocusReturn=document.activeElement;showHomeMap('map');circuitSwitched();};
  const openQuick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over)return;if(CIRCUIT.run.active&&CIRCUIT.run.over)CIRCUIT.quit();previewOrigin='home';homeScreen.classList.add('hide');circuitPregame();};
  const homeReady=()=>typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready;
  bindClick(byId('homeCircuit'),()=>{if(homeReady())openCircuit();});
  bindClick(byId('homeQuick'),()=>{if(homeReady())openQuick();});
  bindClick(byId('homeContinueCircuit'),()=>{if(homeReady())openCircuit();});
  if(typeof window!=='undefined'&&window.WGNEarlyHome)window.WGNEarlyHome.finish=()=>{
    const state=window.WGNEarlyHome,action=state.pending;state.pending=null;state.ready=true;
    const status=homeScreen.querySelector('.home-load-status');if(status)status.remove();
    for(const id of ['homeCircuit','homeQuick']){const b=byId(id);b.removeAttribute('aria-busy');b.classList.remove('home-pending');}
    syncHome();if(action==='circuit')openCircuit();else if(action==='quick')openQuick();
  };
  bindClick(byId('mapBack'),()=>{showHomeMap('home');const focus=mapFocusReturn;mapFocusReturn=null;if(focus&&focus.focus)focus.focus({preventScroll:true});});
  for(const [zone,id] of mapLocations)bindTap(byId(id),()=>selectMapLocation(zone));
  bindClick(byId('mapPlay'),()=>{const button=byId('mapPlay');if(button.disabled)return;previewOrigin='map';beginZone(mapSelection,button);});
  bindClick(byId('runReplaceCancel'),closeRunConfirm);bindClick(byId('runReplaceYes'),confirmYes);
  const dialog=byId('runReplaceConfirm');
  if(dialog){
    dialog.addEventListener('click',e=>{if(e.target===dialog)closeRunConfirm();});
    dialog.addEventListener('keydown',e=>{
      const cancel=byId('runReplaceCancel'),yes=byId('runReplaceYes');
      if(e.key==='Escape'){e.preventDefault();closeRunConfirm();}
      else if(e.key==='Tab'&&(e.shiftKey?document.activeElement===cancel:document.activeElement===yes)){
        e.preventDefault();(e.shiftKey?yes:cancel).focus({preventScroll:true});
      }
    });
  }
  bindClick(byId('matchupBack'),()=>{
    const r=CIRCUIT.run;if(r.active&&!r.over&&!r.inGame){if(challengeZone(r.where))recNext();else parkNext();return;}
    showHomeMap(r.active?'map':previewOrigin);
  });
  if(typeof window!=='undefined')window.addEventListener('storage',e=>{
    if(e.key===WGN.circuit.progress.key||e.key===WGN.circuit.progress.underpassKey||e.key===WGN.circuit.progress.clearKey||e.key===WGN.circuit.progress.runKey){
      if(!mapScreen.classList.contains('hide'))syncMap();if(!homeScreen.classList.contains('hide'))syncHome();
    }
  });
  syncHome();
}
