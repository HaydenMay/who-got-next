'use strict';
// ============================================================================================
// LAYOUT: sizes and offsets for everything drawn on the 2D canvas layer (overlays, labels, meter, and the
// 2D fallback court/players). Units are court px unless noted. Presentation only: never affects gameplay.
// ============================================================================================
WGN.layout={
  fonts:{small:'bold 10px system-ui',medium:'bold 11px system-ui',hud:'bold 13px system-ui',check:'800 12px system-ui',cut:'900 18px system-ui'},
  court:{grainStep:24,lineW:2,clearLineW:5,boardLineW:5,rimLineW:3},
  zoneText:{x:16,bottom:16},
  hudText:{x:17,y:21},
  corner:{r:20,lineW:2.5,dash:[5,4],labelDx:10,labelDy:33},
  passLane:{lineW:3,dash:[7,4],stopShort:19,head:12,headAngle:.42},
  windup:{ringDy:-2,lineW:2,dash:[4,4],arcR:24,arcDy:-4,arcW:4,labelDy:-34,labelClamp:40},
  aiShot:{r:23,dy:-4,lineW:3,labelDy:31,labelClamp:40},
  player:{shadowDy:9,shadowRx:16,shadowRy:5,ringR:20,ringDy:-4,ringW:3,bodyW:18,bodyH:16,bodyDy:-4,headDy:-12,headR:8},
  ball:{r:5.7,outlineW:1.5,pickedDist:14,pickedDy:2},
  check:{lead:10,arc:14,labelDx:46,labelClampX:52,labelDy:-10,labelMinY:40,labelBottom:10,fadeTo:.6,stroke:3},
  // shot meter: w x h track above the shooter; total green px = 2 * w * half-width
  meter:{w:90,h:9,dx:-45,dy:-40,minX:12,rightPad:102,minY:36,bottomPad:16,frame:2,markerW:3,tickW:1.2,tickH:3,tickGap:.2,hardMinPx:8,labelDy:-6,labelStroke:3},
  cue:{dy:30,clampX:40,stroke:3},
  cutFx:{rise:30,ringR:14,ringGrow:22,lineW:3,clampX:52,minY:48,bottom:10,fade:2.2,stroke:4},
};
