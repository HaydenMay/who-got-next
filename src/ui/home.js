'use strict';
// Home and map do not mutate a live Circuit attempt. Checkpoint restore is user initiated from Home.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen');
let previewOrigin='home',confirmAction=null,confirmReturn=null;
const gates=[['rec','Rec'],['underpass','Underpass']];
const byId=id=>document.getElementById(id);
function syncHome(){
  const saved=CIRCUIT.savedRun(),button=byId('homeContinueCircuit');
  if(button){button.classList.toggle('hide',!saved.available);button.setAttribute('aria-hidden',String(!saved.available));}
  const label=byId('homeContinueLabel'),detail=byId('homeContinueDetail');
  if(label)label.textContent=saved.available?CT.continueRun(saved.place):'Continue Circuit';
  if(detail)detail.textContent=saved.available?(saved.offer?'Recruit offer waiting':saved.selected?'Resume the selected matchup':'Game '+(saved.game+1)+' · '+saved.wins+' wins'):'';
  const circuitDetail=byId('homeCircuitDetail');if(circuitDetail)circuitDetail.textContent=saved.available?'Open the map · Continue resumes this run':'Win games. Recruit players.';
  const status=byId('homeSaveStatus');if(status)status.textContent=CIRCUIT.saveMessage();
  const q=byId('homeQuick');if(q)q.disabled=!!CIRCUIT.run.active&&!CIRCUIT.run.over;
}
function syncMap(){
  const r=CIRCUIT.run,saved=CIRCUIT.savedRun(),park=byId('enterPark'),parkState=byId('mapParkState');
  const entryLabel=zone=>saved.available&&saved.where===zone?WGN.circuit.text.continueRun(saved.place):'Enter '+WGN.circuit.text.place[zone];
  if(parkState)parkState.textContent=PROGRESS.cleared('park')?'Cleared':'Available';
  if(park){park.disabled=r.active&&r.where!=='park';park.textContent=entryLabel('park');}
  for(const [id,suffix] of gates){
    const open=PROGRESS.unlocked(id),done=PROGRESS.cleared(id),st=byId('map'+suffix+'State'),b=byId('enter'+suffix);
    if(st)st.textContent=done?'Cleared':open?'Available':'Locked';
    if(b){b.classList.toggle('hide',!open);b.disabled=!open||(r.active&&r.where!==id);b.textContent=entryLabel(id);}
  }
}
function showHomeMap(which){
  cancelMatchupAuto();if(which==='map')syncMap();else syncHome();
  matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;
  homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');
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
  if(saved.available){askRunConfirm('replace',zone,()=>{
    if(!CIRCUIT.start(zone,{replaceSaved:true,expectedId:saved.id,expectedRevision:saved.revision})){syncHome();return;}
    mapScreen.classList.add('hide');if(zone==='park')parkNext();else showScout(zone);
  },trigger);return;}
  mapScreen.classList.add('hide');if(zone==='park')parkNext();else showScout(zone);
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
  const openCircuit=()=>{showHomeMap('map');circuitSwitched();};
  const openQuick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over)return;if(CIRCUIT.run.active&&CIRCUIT.run.over)CIRCUIT.quit();previewOrigin='home';homeScreen.classList.add('hide');circuitPregame();};
  const homeReady=()=>typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready;
  bindTap(byId('homeCircuit'),()=>{if(homeReady())openCircuit();});
  bindTap(byId('homeQuick'),()=>{if(homeReady())openQuick();});
  bindTap(byId('homeContinueCircuit'),()=>{if(homeReady())continueCircuit();});
  if(typeof window!=='undefined'&&window.WGNEarlyHome)window.WGNEarlyHome.finish=()=>{
    const state=window.WGNEarlyHome,action=state.pending;state.pending=null;state.ready=true;
    const status=homeScreen.querySelector('.home-load-status');if(status)status.remove();
    for(const id of ['homeCircuit','homeQuick']){const b=byId(id);b.removeAttribute('aria-busy');b.classList.remove('home-pending');}
    syncHome();if(action==='circuit')openCircuit();else if(action==='quick')openQuick();
  };
  bindTap(byId('mapBack'),()=>showHomeMap('home'));
  bindTap(byId('enterPark'),()=>{if(CIRCUIT.run.active&&CIRCUIT.run.where!=='park')return;previewOrigin='map';beginZone('park',byId('enterPark'));});
  for(const [id,suffix] of gates){
    const button=byId('enter'+suffix);
    if(button)bindTap(button,()=>{
      if(!PROGRESS.unlocked(id)||(CIRCUIT.run.active&&CIRCUIT.run.where!==id))return;
      previewOrigin='map';beginZone(id,button);
    });
  }
  bindTap(byId('runReplaceCancel'),closeRunConfirm);bindTap(byId('runReplaceYes'),confirmYes);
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
  bindTap(byId('matchupBack'),()=>{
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
