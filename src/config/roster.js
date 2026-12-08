'use strict';
// ============================================================================================
// ROSTER: the six players. Index 0-2 = Blue (you), 3-5 = Red. Index 0 and 3 start with the ball.
// jersey  number printed on the 3D jersey.   hair  0 short crop, 1 curls.   skin  index into colors.scene.skin.
// ratings RESERVED for per-player attributes; this isolated playtest reads rebounding and the
//         other ratings remain unused. Planned shape (0-100 each), documented in docs/TUNING.md:
//           { three: 50, inside: 50, finishing: 50, defense: 50 }
// ============================================================================================
WGN.roster=[
  {name:'Blue 1',jersey:5, hair:1,skin:0,ratings:null,role:null},
  {name:'Blue 2',jersey:3, hair:0,skin:1,ratings:null,role:null},
  {name:'Blue 3',jersey:11,hair:0,skin:0,ratings:null,role:null},
  {name:'Red 1', jersey:12,hair:0,skin:1,ratings:null,role:null},
  {name:'Red 2', jersey:8, hair:1,skin:0,ratings:null,role:null},
  {name:'Red 3', jersey:24,hair:0,skin:1,ratings:null,role:null},
];
// role (experimental, CFG.playerRatings): null | 'shooter' (relocates to the most open arc spot) | 'stretch' (stands at a deep slot,
// drawing his defender out) | 'stopper' (defensive specialist: no tendency off the ball; with the ball he passes rather than force a long shot).
// look (optional): 'brown'|'blond'|'bald' hair. Missing = the slot's default (brown/blond/bald in jersey order), as before.
WGN.roles=[null,'shooter','stretch','stopper'];
// Experimental role archetypes (ratings 0-100) and Red lineups for the playtest; Blue is fixed so shots compare like for like.
WGN.archetypes={average:{role:null,ratings:{three:60,defense:55,rebounding:50}},shooter:{role:'shooter',ratings:{three:90,defense:45,rebounding:45}},
  stretch:{role:'stretch',ratings:{three:65,defense:55,rebounding:80}},stopper:{role:'stopper',ratings:{three:35,defense:90,rebounding:55}}};
WGN.lineups={blue:['average','shooter','stopper'],mixed:['shooter','stretch','stopper'],shooters:['shooter','shooter','shooter'],bigs:['stretch','stretch','stretch'],stoppers:['stopper','stopper','stopper'],average:['average','average','average']};
WGN.ratingKeys=['three','inside','finishing','defense','rebounding'];   // the future rating slot's allowed keys
