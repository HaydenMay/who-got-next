'use strict';
// ============================================================================================
// COURT GEOMETRY (court units, 410 x 400). The sim, the 2D fallback and the 3D court texture all read this.
// Changing it changes gameplay distances, so treat it like tuning (presets may override it under "court").
// ============================================================================================
WGN.court={
  W:410, H:400,                      // court size; the canvas is drawn at this resolution
  hoop:{x:205,y:65},                 // rim center
  arc:170,                           // 2-point arc radius around the rim
  clearPad:4,                        // past arc + this = cleared (after a defensive rebound / steal)
  spots:[{x:205,y:285},{x:62,y:165},{x:348,y:175}],  // home spots for player 1/2/3 of each team (top, left wing, right wing)
  bounds:{minX:19,maxX:391,minY:53,maxY:376},          // where player centers may go
  lines:{outer:[10,33,390,355],lane:[151,33,108,132],ft:{x:205,y:165,r:41},board:[180,230,52],rimR:11},  // painted lines (x,y,w,h) / circle / backboard x0,x1,y
};
