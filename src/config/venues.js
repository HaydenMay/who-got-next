'use strict';
// ============================================================================================
// VENUE LOOKS (3D only, render-only). The Rec is an indoor community gym. Nothing here is read by the sim, the court
// geometry, input or the 2D fallback: court lines are still drawn from COURT.lines and the rim stays at the same world
// point. The Park keeps its look from colors.js. Units: court units (screen y for floor art; world height for the wall).
// A wall height h covers h*cos(pitch) = h/2 screen units.
// ============================================================================================
WGN.venues={
  rec:{
    floor:{maple:'#d6b07e', mapleVar:.05,             // honey maple and the +- per-board tone variation
      boardW:4.2, boardMin:30, boardMax:140,          // staggered strips running down the court (screen units)
      seam:'#7d5a35', seamA:.26, endA:.40,            // long seams / butt joints
      grain:'#9c7144', grainA:.08, grainPerBoard:3,   // a few soft grain streaks per board
      sheen:'#fff7ea', sheenA:.13, sheenW:.46,        // satin 1: one soft lengthwise band down the middle (sheenW x court width) plus a lift under the hoop
      reflect:'#22344c', reflectA:.16, reflectLen:30},// satin 2: a faint reflection of the wall pads past the baseline
    paint:{key:'#3d6f57', keyA:.94, border:'#2c5848', borderA:.94, line:'#f7f3ea', lineW:2.2},
    laneHash:{at:[56,76,97], len:6},                 // rebound-lane ticks: screen units below the baseline, outward length; same paint and weight as the lines
    wall:{y:24,                                       // wall face sits at this screen y (court baseline is at 33)
      h:120, block:'#d9d3c7', mortar:'#c6bfb1', blockW:16, blockH:8,
      lift:.34},                                      // vertical surfaces get little of the overhead light: emissive lift (0 = none)
    pads:{h:38, d:3.4, color:'#22344c', seam:'#101a2a', seamW:1.2, panelW:41, cap:'#3a5070', capH:2.2},
    hoop:{glass:'#d6e4ec', glassA:.34, frame:'#f3f3f1', frameW:1.6, square:'#f3f3f1', pad:'#22344c', steel:'#59606a',
      braces:[[70,28],[86,44]]},                      // wall braces: [height at the board, height at the wall], both ends in view
    light:{sky:'#ffffff', ground:'#8c6c4a', hemi:.60, sun:'#ffffff', sunI:.44, sunPos:[-140,620,240]},   // neutral overhead light
    shadow:'#4a3622', bg:'#3b4048', ball:'#dc5420',   // ball a step redder than the maple (The Park keeps colors.js ball)
    hudInk:'#f3efe6',                                 // court clock text over the pads (2D overlay, 3D Rec only)
  },
};
