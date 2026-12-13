'use strict';
// Home and map do not mutate circuit state. Active runs remain in memory.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen');
let previewOrigin='home';
function showHomeMap(which){cancelMatchupAuto();matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');const q=document.getElementById('homeQuick');q.disabled=!!CIRCUIT.run.active;}
if(homeScreen&&mapScreen){
  const openCircuit=()=>showHomeMap('map');
  const openQuick=()=>{if(CIRCUIT.run.active)return;previewOrigin='home';homeScreen.classList.add('hide');circuitPregame();};
  const homeReady=()=>typeof window==='undefined'||!window.WGNEarlyHome||window.WGNEarlyHome.ready;
  bindTap(document.getElementById('homeCircuit'),()=>{if(homeReady())openCircuit();});
  bindTap(document.getElementById('homeQuick'),()=>{if(homeReady())openQuick();});
  if(typeof window!=='undefined'&&window.WGNEarlyHome)window.WGNEarlyHome.finish=()=>{const state=window.WGNEarlyHome,action=state.pending;state.pending=null;state.ready=true;const status=homeScreen.querySelector('.home-load-status');if(status)status.remove();for(const id of ['homeCircuit','homeQuick']){const b=document.getElementById(id);b.removeAttribute('aria-busy');b.classList.remove('home-pending');}if(action==='circuit')openCircuit();else if(action==='quick')openQuick();};
  bindTap(document.getElementById('mapBack'),()=>showHomeMap('home'));
  bindTap(document.getElementById('enterPark'),()=>{mapScreen.classList.add('hide');previewOrigin='map';if(CIRCUIT.run.active)circuitPregame();else showCircuit('scout');});
  bindTap(document.getElementById('matchupBack'),()=>showHomeMap(CIRCUIT.run.active?'map':previewOrigin));
}
