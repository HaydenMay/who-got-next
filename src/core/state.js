'use strict';
// Runtime state. g = the whole game state (positions, possession, shot, flight...). Everything else is input/loop bookkeeping.
// Court aliases (W, H, h = hoop, arc, bases, BND) are read-only views of COURT from src/config/court.js.
const W=COURT.W,H=COURT.H,h=COURT.hoop,arc=COURT.arc,bases=COURT.spots,BND=COURT.bounds;
let blueFiveHair='brown'; // preview-only presentation state
let GL=null; // set by the 3D presentation layer when Three.js + WebGL are up; null = 2D rendering
const g={}; let prev=0,ptr=null,shotPointer=null;const taps=new Map(),held=new Set();
let simTS={t:null,scale:1};   // last sim step: frame timestamp + sim/real time ratio (shot timing, see game/shot.js)
let PAUSED=false,winAt=0;
const MANUAL=typeof location!=='undefined'&&location.hash==='#test'; // test hook: freeze sim, draw only
