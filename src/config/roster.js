'use strict';
// ============================================================================================
// ROSTER: the six players. Index 0-2 = Blue (you), 3-5 = Red. Index 0 and 3 start with the ball.
// jersey  number printed on the 3D jersey.   hair  0 short crop, 1 curls.   skin  index into colors.scene.skin.
// ratings RESERVED for per-player attributes (future). Must stay null for now: nothing reads it yet, and the
//         sim treats every player the same. Planned shape (0-100 each), documented in docs/TUNING.md:
//           { three: 50, inside: 50, finishing: 50, defense: 50 }
// ============================================================================================
WGN.roster=[
  {name:'Blue 1',jersey:5, hair:1,skin:0,ratings:null},
  {name:'Blue 2',jersey:3, hair:0,skin:1,ratings:null},
  {name:'Blue 3',jersey:11,hair:0,skin:0,ratings:null},
  {name:'Red 1', jersey:12,hair:0,skin:1,ratings:null},
  {name:'Red 2', jersey:8, hair:1,skin:0,ratings:null},
  {name:'Red 3', jersey:24,hair:0,skin:1,ratings:null},
];
WGN.ratingKeys=['three','inside','finishing','defense'];   // the future rating slot's allowed keys
