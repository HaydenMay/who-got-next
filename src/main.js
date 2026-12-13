'use strict';
// Frame loop + boot. Loaded last.
function tick(t){if(!MANUAL&&!PAUSED){const rd=(t-prev)/1000,sd=Math.min(CFG.maxStep,rd);update(sd);simTS={t,scale:rd>0?sd/rd:1};}prev=t;syncStick();syncPassButtons();draw();if(GL)GL.frame(PAUSED||MANUAL);renderCarrierId();winMenu(t);requestAnimationFrame(tick);}
applyTheme();applyText();
styleStick();fresh();requestAnimationFrame(tick);
if(homeScreen)showHomeMap('home');else openMenu();
