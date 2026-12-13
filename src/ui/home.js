'use strict';
// Home and map do not mutate circuit state. Active runs remain in memory.
const homeScreen=document.getElementById('homeScreen'),mapScreen=document.getElementById('mapScreen');
let previewOrigin='home';
function showHomeMap(which){cancelMatchupAuto();matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.add('hide');PAUSED=true;homeScreen.classList.toggle('hide',which!=='home');mapScreen.classList.toggle('hide',which!=='map');const q=document.getElementById('homeQuick');q.disabled=!!CIRCUIT.run.active;}
if(homeScreen&&mapScreen){
  bindTap(document.getElementById('homeCircuit'),()=>showHomeMap('map'));
  bindTap(document.getElementById('homeQuick'),()=>{if(CIRCUIT.run.active)return;previewOrigin='home';homeScreen.classList.add('hide');circuitPregame();});
  bindTap(document.getElementById('mapBack'),()=>showHomeMap('home'));
  bindTap(document.getElementById('enterPark'),()=>{mapScreen.classList.add('hide');previewOrigin='map';if(CIRCUIT.run.active)circuitPregame();else showCircuit('scout');});
  bindTap(document.getElementById('matchupBack'),()=>showHomeMap(CIRCUIT.run.active?'map':previewOrigin));
}
