'use strict';
const CameraStudio=(()=>{
 const defaults=WgnCameraPose.defaults;
 const enabled=typeof location!=='undefined'&&(/\/camera(?:\/index\.html)?\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('studio')==='1');
 if(!enabled)return {enabled,settings:defaults};
 const settings={...defaults};
 try{const saved=JSON.parse(localStorage.getItem('wgn-camera-studio-v1'));for(const [key,min,max] of [['tilt',-20,45],['height',32,75],['fov',55,100],['framing',0,100]])if(Number.isFinite(saved?.[key]))settings[key]=Math.max(min,Math.min(max,saved[key]));if(typeof saved?.follow==='boolean')settings.follow=saved.follow;}catch(_){}
 function save(){try{localStorage.setItem('wgn-camera-studio-v1',JSON.stringify(settings));}catch(_){}}
 const signed=n=>n===0?'0°':(n>0?'+':'')+n+'°';
 function sync(){ for(const [k,fmt] of Object.entries({tilt:signed,height:n=>n+' units',fov:n=>n+'°',framing:n=>n+'%'})){const e=document.getElementById('studio-'+k);e.value=settings[k];document.getElementById('studio-'+k+'-value').textContent=fmt(settings[k]);}document.getElementById('studio-follow').checked=settings.follow; }
 function set(o){Object.assign(settings,o);sync();save();}
 window.addEventListener('DOMContentLoaded',()=>{
  const panel=document.getElementById('cameraStudio');
  document.getElementById('studio-play').hidden=false;
  for(const k of ['tilt','height','fov','framing','follow']) document.getElementById('studio-'+k).addEventListener('input',e=>set({[k]:k==='follow'?e.target.checked:Number(e.target.value)}));
  panel.addEventListener('keydown',e=>e.stopPropagation());
  document.getElementById('studio-reset').onclick=()=>set({...defaults});
  document.getElementById('studio-floor').onclick=()=>set({...defaults,tilt:0,framing:0,follow:false,fov:68});
  document.getElementById('studio-play').onclick=()=>{
   if(!window.WGNEarlyHome?.ready)return;
   if(CIRCUIT.run.active)CIRCUIT.quit();
   if(CIRCUIT.start('rec')){
    homeScreen.classList.add('hide');mapScreen.classList.add('hide');previewOrigin='home';circuitPregame();
   }
  };
  sync();
 });
 return {enabled,settings};
})();
