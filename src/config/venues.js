'use strict';
// ============================================================================================
// VENUE LOOKS (3D only, render-only). The Rec is an indoor community gym. Nothing here is read by the sim, the court
// geometry, input or the 2D fallback: court lines are still drawn from COURT.lines and the rim stays at the same world
// point. The Park keeps its look from colors.js. Units: court units (screen y for floor art; world height for the wall).
// A wall height h covers h*cos(pitch) = h/2 screen units.
// ============================================================================================
WGN.venues={
  rec:{
    floor:{maple:'#d7a476',mapleVar:.076,boardW:3.55,boardMin:46,boardMax:122,
      seam:'#724326',seamA:.39,endA:.57,grain:'#834c2c',grainA:.103,grainPerBoard:5,
      sheen:'#fff5da',reflect:'#392f32',reflectLen:38},
    paint:{key:'#284a51',keyA:.92,border:'#704226',borderA:.28,line:'#f7f3ea',lineW:2.2},
    laneHash:{at:[56,76,97],len:6},
    wall:{y:24,h:180,block:'#e5d8c6',mortar:'#b9aa9b',blockW:14,blockH:7},
    lowPitch:47,
    light:{sky:'#fff7eb',ground:'#99735a',hemi:.68,sun:'#fff2dc',sunI:.55,sunPos:[-31,144,24]},
    // Boss reveal stage (UI only): camera near the free-throw line looking at the trio under the hoop. spots: [x, z, yaw] in court units.
    bossStage:{fov:31, cam:[205,64,330], look:[205,58,118], spots:[[168,118,.3],[205,132,0],[243,120,-.3]],
      dribbleHz:1.6, shiftHz:.35, glanceHz:.12, stillAt:.6,
  fold:{sh:[-.5,-1.2,.15], el:-1.9, stack:.12}},   // folded arms: shoulder [fwd, twist, out] per side, elbow bend, second-arm offset
    shadow:'#4a3622', bg:'#3b4048', ball:'#dc5420',   // ball a step redder than the maple (The Park keeps colors.js ball)
    hudInk:'#f3efe6',                                 // court clock text over the pads (2D overlay, 3D Rec only)
  },
};
