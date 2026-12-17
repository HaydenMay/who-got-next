'use strict';
// Home and map do not mutate a live Circuit attempt. Checkpoint restore is user initiated from Home.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen'),modeScreen=document.getElementById('modeScreen');
let previewOrigin='home',confirmAction=null,confirmReturn=null,mapFocusReturn=null;
const mapLocations=[['park','mapLocationPark','mapParkState'],['rec','mapLocationRec','mapRecState'],['underpass','mapLocationUnderpass','mapUnderpassState']];
let mapSelection='park';
const byId=id=>document.getElementById(id);
const bindClick=(el,fn)=>{if(el)el.onclick=()=>fn();};
// What Continue would resume: this tab's live run, the saved run, or (draft builds) an unfinished Park draft. null = nothing.
function continueTarget(){const r=CIRCUIT.run,saved=CIRCUIT.savedRun();
  if(r.active&&!r.over)return {kind:'run',place:CIRCUIT.place(r.where).name,game:r.game,wins:r.wins,offer:!!(r.offer&&!r.offer.used),selected:r.selected};
  if(saved.available)return {kind:'run',...saved};
  const d=proceduralOn()?CIRCUIT.pendingDraft('park'):null;
  return d&&d.picks.length?{kind:'draft',picks:d.picks.length}:null;}
function syncHome(){
  const M=CT.modes,draft=proceduralOn()?'draft':'classic',go=continueTarget(),button=byId('homeContinueCircuit');
  if(button){button.classList.toggle('hide',!go);button.setAttribute('aria-hidden',String(!go));}
  const set=(id,text)=>{const el=byId(id);if(el)el.textContent=text;};
  set('homeContinueLabel',!go?'Continue':go.kind==='draft'?M.continueDraft:CT.continueRun(go.place));
  set('homeContinueDetail',!go?'':go.kind==='draft'?M.draftDetail(go.picks,WGN.draft.picks):M.continueDetail(go));
  set('homePlayDetail',go&&go.kind==='run'?M.playSaved(go.place):M.playDetail);
  set('modeCircuitSub',M.circuitSub[draft]);set('homeNewRunLabel',M.newRun);set('homeNewRunDetail',M.newRunDetail[draft]);
  set('homeCircuitLabel',M.map);set('homeCircuitDetail',M.mapDetail);
  // The primary action is Continue when there is something to continue, else Start New Run.
  const nr=byId('homeNewRun');if(nr)nr.classList.toggle('mode-quiet',!!go);
  const message=CIRCUIT.saveMessage();for(const id of ['homeSaveStatus','modeSaveStatus'])set(id,message);
  const blocked=!!CIRCUIT.run.active&&!CIRCUIT.run.over,q=byId('homeQuick');if(q)q.disabled=blocked;
  set('homeQuickDetail',blocked?M.quickBlocked:M.quickDetail);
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
// which: 'home' | 'modes' (Home > Play picker) | 'map' (Court Map).
function showHomeMap(which){
  cancelMatchupAuto();if(which==='map')syncMap();else syncHome();
  matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;
  homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');if(modeScreen)modeScreen.classList.toggle('hide',which!=='modes');
  if(which==='map'){const selected=byId(mapLocations.find(([zone])=>zone===mapSelection)?.[1]);if(selected)selected.focus({preventScroll:true});}
  if(which==='modes'){const first=['homeContinueCircuit','homeNewRun'].map(byId).find(b=>b&&!b.classList.contains('hide'));if(first&&first.focus)first.focus({preventScroll:true});}
}
const hideLanding=()=>{homeScreen.classList.add('hide');mapScreen.classList.add('hide');if(modeScreen)modeScreen.classList.add('hide');};
function closeRunConfirm(){
  const dialog=byId('runReplaceConfirm');if(!dialog)return;
  dialog.classList.add('hide');confirmAction=null;const focus=confirmReturn;confirmReturn=null;
  if(focus&&focus.focus)focus.focus({preventScroll:true});
}
// kind: 'replace' | 'abandon' | {title,text,yes} (custom copy, e.g. Start New Run).
function askRunConfirm(kind,zone,onYes,trigger){
  const dialog=byId('runReplaceConfirm'),title=byId('runReplaceTitle'),body=byId('runReplaceText'),yes=byId('runReplaceYes'),cancel=byId('runReplaceCancel');
  if(!dialog||!title||!body||!yes||!cancel)return false;
  const T=WGN.circuit.text,custom=typeof kind==='object'&&kind?kind:null;
  title.textContent=custom?custom.title:kind==='replace'?T.newRunTitle:T.abandonTitle;
  body.textContent=custom?custom.text:kind==='replace'?T.newRunText(T.place[zone]):T.abandonText;
  yes.textContent=custom?custom.yes:kind==='replace'?T.newRunConfirm:T.abandonConfirm;confirmAction=onYes;confirmReturn=trigger||document.activeElement;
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
// Start New Run: always The Park. Draft builds deal a fresh draft (any unfinished Park draft is thrown away); the saved run is only
// replaced by the new draft's last pick. Classic builds start the Classic Park run in its place. Confirms before touching saved progress.
function startNewRun(trigger){
  const M=CT.modes,draft=proceduralOn(),r=CIRCUIT.run,saved=CIRCUIT.savedRun(),live=r.active&&!r.over;
  const pending=draft?CIRCUIT.pendingDraft('park'):null,unfinished=!!(pending&&pending.picks.length);
  const go=()=>{const now=CIRCUIT.savedRun();
    if(CIRCUIT.run.active&&!CIRCUIT.release()){syncHome();return;}
    const replace=now.available?{replaceSaved:true,expectedId:now.id,expectedRevision:now.revision}:null;
    if(draft){if(!CIRCUIT.discardDraft('park')){syncHome();return;}previewOrigin='modes';hideLanding();if(!showDraft('park',replace))showHomeMap('modes');return;}
    if(!CIRCUIT.start('park',replace||{})){syncHome();return;}
    previewOrigin='modes';hideLanding();parkNext();};
  if(!(saved.available||live||unfinished)){go();return;}
  const where=live?CIRCUIT.place(r.where).name:saved.available?saved.place:null;
  const text=[where?M.confirmSaved[draft?'draft':'classic'](where):'',unfinished?M.confirmDraft:''].filter(Boolean).join(' ');
  askRunConfirm({title:M.confirmTitle,text,yes:M.confirmYes},'park',go,trigger);
}
function continueCircuit(){
  if(!CIRCUIT.run.active&&!CIRCUIT.resume()){
    // No run to resume: an unfinished Park draft (draft builds) continues where its picks stopped.
    const d=proceduralOn()?CIRCUIT.pendingDraft('park'):null;if(d&&d.picks.length){previewOrigin='modes';hideLanding();showDraft('park');return;}
    syncHome();return;}
  hideLanding();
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
  const openQuick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over)return;if(CIRCUIT.run.active&&CIRCUIT.run.over)CIRCUIT.quit();previewOrigin='modes';hideLanding();circuitPregame();};
  const openModes=()=>{showHomeMap('modes');};
  const homeReady=()=>typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready;
  bindClick(byId('homePlay'),()=>{if(homeReady())openModes();});
  bindClick(byId('modeBack'),()=>{showHomeMap('home');const b=byId('homePlay');if(b&&b.focus)b.focus({preventScroll:true});});
  bindClick(byId('homeCircuit'),()=>{if(homeReady())openCircuit();});
  bindClick(byId('homeQuick'),()=>{if(homeReady())openQuick();});
  bindClick(byId('homeContinueCircuit'),()=>{if(homeReady())continueCircuit();});
  bindClick(byId('homeNewRun'),()=>{if(homeReady())startNewRun(byId('homeNewRun'));});
  if(typeof window!=='undefined'&&window.WGNEarlyHome)window.WGNEarlyHome.finish=()=>{
    const state=window.WGNEarlyHome,action=state.pending;state.pending=null;state.ready=true;
    const status=homeScreen.querySelector('.home-load-status');if(status)status.remove();
    for(const id of ['homePlay','homeCircuit','homeQuick']){const b=byId(id);if(b){b.removeAttribute('aria-busy');b.classList.remove('home-pending');}}
    syncHome();if(action==='modes')openModes();else if(action==='circuit')openCircuit();else if(action==='quick')openQuick();
  };
  bindClick(byId('mapBack'),()=>{showHomeMap('modes');const focus=mapFocusReturn;mapFocusReturn=null;if(focus&&focus.focus)focus.focus({preventScroll:true});});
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
