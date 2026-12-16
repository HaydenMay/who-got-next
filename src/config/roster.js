'use strict';
// ============================================================================================
// ROSTER: the six players. Index 0-2 = Blue (you), 3-5 = Red. Index 0 and 3 start with the ball.
// jersey  number printed on the 3D jersey.   hair  index into WGN.hairStyles below.   skin  index into colors.scene.skin.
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

// Append only. Numeric IDs 0/1 and the explicit look 'bald' remain valid.
// The color belongs to the player. A bald head has no hair color to permute.
WGN.hairStyles=Object.freeze(['crop','curls','cornrows','flatTop','locs','fauxHawk','sideSweep','bun',
  null, // Reserved. Moss and Bolt use 8 in existing runs and have always rendered with the crop fallback.
  'waves','curtains','brushback','modernMullet','texturedSpikes','layeredShag',
  'roundedAfro','highPuff','spongeTwists','twoStrandTwists','boxBraidBob','tiedBackLocs']);
WGN.hairStyle=(id,look)=>look==='bald'?'bald':(Number.isInteger(id)&&WGN.hairStyles[id])||'crop';
WGN.appearancePool=function(skins=WGN.colors.scene.skin,styles=WGN.hairStyles){
  const pool=[];
  skins.forEach((_,skin)=>{
    for(const look of ['brown','blond']){
      styles.forEach((style,hair)=>{if(style)pool.push({skin,hair,look});});
    }
    pool.push({skin,hair:0,look:'bald'});
  });
  return pool;
};
// Indexed generation is repeatable and consumes no simulation random numbers.
// Take successive appearances, preserving all non-visual roster fields.
WGN.generateRoster=function(start){
  if(!Number.isSafeInteger(start)||start<0)throw new RangeError('Invalid appearance index');
  // Keep every legacy ?looks=N lineup, including wraps. New IDs are explicit selections.
  const pool=WGN.appearancePool(undefined,WGN.hairStyles.slice(0,8));
  return WGN.roster.map((p,i)=>({...p,...pool[(start%pool.length+i)%pool.length]}));
};
