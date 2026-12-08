'use strict';
// ============================================================================================
// 3D PRESENTATION (Three.js layer). Read-only view of the game: nothing here changes gameplay.
// Colors are in colors.js (scene), players' looks in roster.js. Mesh part dimensions live with the model
// in src/render/gl3d.js (they are model geometry, like a mesh file).
// ============================================================================================
WGN.visuals={
  pitchDeg:60,                       // camera pitch down from horizontal
  threeURL:'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', loadTimeout:9000,   // ms before falling back to 2D
  rimH:66, maxPixelRatio:2,
  dribbleHz:2.3, strideRad:.12, crouch:.72, scale:1.2,   // body scale: ~32px tall on a 410px-wide court; feet stay registered
  torsoTurn:.55, headTurn:.85, offBallDrift:50,          // off-ball look-at limits (rad) / drift speed under which off-ball players square up
  layupRange:80, layupMinSpeed:45, layupDot:.55,         // visual layup selector for Red (Blue uses the shot class)
  airballEndH:18,                                         // 3D: an airball ends this high, airballShort before the rim (rim is at rimH 66): it never reaches the rim
  faceMinDist:14, lookMinDist:16, settle:5,              // never face/look at a target closer than this; neutral settle rate
};
