'use strict';
// Home and map do not mutate circuit state. Active runs remain in memory.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen');
let previewOrigin='home';
// The map always reflects device progress. Only the current attempt may resume.
const gates=[['rec','Rec'],['underpass','Underpass']];
function syncMap(){const r=CIRCUIT.run,park=document.getElementById('enterPark');
  for(const [id,suffix] of gates){
    const open=PROGRESS.unlocked(id),st=document.getElementById('map'+suffix+'State'),b=document.getElementById('enter'+suffix);
    if(st)st.textContent=open?'Available':'Locked';
    if(b){b.classList.toggle('hide',!open);b.disabled=r.active&&r.where!==id;}
  }
  if(park)park.disabled=r.active&&r.where!=='park';}
function showHomeMap(which){cancelMatchupAuto();if(which==='map')syncMap();matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');const q=document.getElementById('homeQuick');q.disabled=!!CIRCUIT.run.active;}
if(homeScreen&&mapScreen){
  const openCircuit=()=>{showHomeMap('map');circuitSwitched();};
  const openQuick=()=>{if(CIRCUIT.run.active)return;previewOrigin='home';homeScreen.classList.add('hide');circuitPregame();};
  const homeReady=()=>typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready;
  bindTap(document.getElementById('homeCircuit'),()=>{if(homeReady())openCircuit();});
  bindTap(document.getElementById('homeQuick'),()=>{if(homeReady())openQuick();});
  if(typeof window!=='undefined'&&window.WGNEarlyHome)window.WGNEarlyHome.finish=()=>{const state=window.WGNEarlyHome,action=state.pending;state.pending=null;state.ready=true;const status=homeScreen.querySelector('.home-load-status');if(status)status.remove();for(const id of ['homeCircuit','homeQuick']){const b=document.getElementById(id);b.removeAttribute('aria-busy');b.classList.remove('home-pending');}if(action==='circuit')openCircuit();else if(action==='quick')openQuick();};
  bindTap(document.getElementById('mapBack'),()=>showHomeMap('home'));
  bindTap(document.getElementById('enterPark'),()=>{if(CIRCUIT.run.active&&CIRCUIT.run.where!=='park')return;mapScreen.classList.add('hide');previewOrigin='map';parkNext();});
  for(const [id,suffix] of gates){
    const button=document.getElementById('enter'+suffix);
    if(button)bindTap(button,()=>{
      if(!PROGRESS.unlocked(id)||(CIRCUIT.run.active&&CIRCUIT.run.where!==id))return;
      mapScreen.classList.add('hide');previewOrigin='map';if(CIRCUIT.run.active)recNext();else showScout(id);
    });
  }
  bindTap(document.getElementById('matchupBack'),()=>{const r=CIRCUIT.run;if(r.active&&!r.over&&!r.inGame){if(challengeZone(r.where))recNext();else parkNext();return;}showHomeMap(r.active?'map':previewOrigin);});   // The Rec: Back returns to its board
}
