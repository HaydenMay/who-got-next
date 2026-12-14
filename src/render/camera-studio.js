'use strict';
const CameraStudio=(()=>{
 const defaults=WgnCameraPose.defaults;
 const enabled=typeof location!=='undefined'&&(/\/camera(?:\/index\.html)?\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('studio')==='1');
 if(!enabled)return {enabled,settings:defaults};
 const settings={...defaults};
 try{const saved=JSON.parse(localStorage.getItem('wgn-camera-studio-v2'));for(const [key,min,max] of [['tilt',-28,12],['height',46,155],['fov',40,68],['distance',200,440]])if(Number.isFinite(saved?.[key]))settings[key]=Math.max(min,Math.min(max,saved[key]));if(typeof saved?.follow==='boolean')settings.follow=saved.follow;}catch(_){}
 function save(){try{localStorage.setItem('wgn-camera-studio-v2',JSON.stringify(settings));}catch(_){}}
 const signed=n=>n===0?'0°':(n>0?'+':'')+n+'°';
 function sync(){ for(const [k,fmt] of Object.entries({tilt:signed,height:n=>n+' units',fov:n=>n+'°',distance:n=>n+' units'})){const e=document.getElementById('studio-'+k);e.value=settings[k];document.getElementById('studio-'+k+'-value').textContent=fmt(settings[k]);}document.getElementById('studio-follow').checked=settings.follow; }
 function set(o){Object.assign(settings,o);sync();save();}
 window.addEventListener('DOMContentLoaded',()=>{
  const panel=document.getElementById('cameraStudio');
  document.getElementById('studio-play').hidden=false;
  for(const k of ['tilt','height','fov','distance','follow']) document.getElementById('studio-'+k).addEventListener('input',e=>set({[k]:k==='follow'?e.target.checked:Number(e.target.value)}));
  panel.addEventListener('keydown',e=>e.stopPropagation());
  document.getElementById('studio-reset').onclick=()=>set({...defaults});
  document.getElementById('studio-floor').onclick=()=>set({...defaults,tilt:-3,height:46,follow:false,fov:62});
  document.getElementById('studio-play').onclick=()=>{
   if(!window.WGNEarlyHome?.ready)return;
   if(CIRCUIT.run.active)CIRCUIT.quit();
   if(CIRCUIT.start('rec')&&CIRCUIT.choose(0)){
    homeScreen.classList.add('hide');mapScreen.classList.add('hide');previewOrigin='home';circuitPregame();
   }
  };
  sync();
 });
 return {enabled,settings};
})();
