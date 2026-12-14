'use strict';
// Home and map do not mutate circuit state. Active runs remain in memory.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen');
let previewOrigin='home';
// Map: The Rec's label and button follow device progress (PROGRESS); one active run at a time, so the other place waits.
function syncMap(){const r=CIRCUIT.run,open=PROGRESS.unlocked('rec'),st=document.getElementById('mapRecState'),rec=document.getElementById('enterRec'),park=document.getElementById('enterPark');
  if(st)st.textContent=open?'Available':'Locked';if(rec){rec.classList.toggle('hide',!open);rec.disabled=!!(r.active&&r.where!=='rec');}if(park)park.disabled=!!(r.active&&r.where!=='park');}
function showHomeMap(which){cancelMatchupAuto();if(which==='map')syncMap();matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');const q=document.getElementById('homeQuick');q.disabled=!!CIRCUIT.run.active;}
if(homeScreen&&mapScreen){
  const openCircuit=()=>showHomeMap('map');
  const openQuick=()=>{if(CIRCUIT.run.active)return;previewOrigin='home';homeScreen.classList.add('hide');circuitPregame();};
  const homeReady=()=>typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready;
  bindTap(document.getElementById('homeCircuit'),()=>{if(homeReady())openCircuit();});
  bindTap(document.getElementById('homeQuick'),()=>{if(homeReady())openQuick();});
  if(typeof window!=='undefined'&&window.WGNEarlyHome)window.WGNEarlyHome.finish=()=>{const state=window.WGNEarlyHome,action=state.pending;state.pending=null;state.ready=true;const status=homeScreen.querySelector('.home-load-status');if(status)status.remove();for(const id of ['homeCircuit','homeQuick']){const b=document.getElementById(id);b.removeAttribute('aria-busy');b.classList.remove('home-pending');}if(action==='circuit')openCircuit();else if(action==='quick')openQuick();};
  bindTap(document.getElementById('mapBack'),()=>showHomeMap('home'));
  bindTap(document.getElementById('enterPark'),()=>{if(CIRCUIT.run.active&&CIRCUIT.run.where!=='park')return;mapScreen.classList.add('hide');previewOrigin='map';parkNext();});
  bindTap(document.getElementById('enterRec'),()=>{if(!PROGRESS.unlocked('rec')||(CIRCUIT.run.active&&CIRCUIT.run.where!=='rec'))return;mapScreen.classList.add('hide');previewOrigin='map';if(CIRCUIT.run.active)recNext();else showScout('rec');});   // an active Rec attempt resumes at its chooser / offer / result
  bindTap(document.getElementById('matchupBack'),()=>{const r=CIRCUIT.run;if(r.active&&!r.over&&!r.inGame){if(r.where==='rec')recNext();else parkNext();return;}showHomeMap(r.active?'map':previewOrigin);});   // The Rec: Back returns to its board
}
