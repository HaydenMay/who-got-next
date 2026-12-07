'use strict';
// ============================================================================================
// THEME: every color in the game, once. Any CSS color string works ('#rgb', '#rrggbb', '#rrggbbaa', rgba()).
// ui.*      page / HUD / menu. Fed to CSS as variables (--name), see src/ui/theme.js and src/styles.css.
// team2d    2D fallback player bodies.            court2d  2D fallback court + ball + HUD text.
// cues      on-court markers and labels.           meter    shot meter.      stick  floating joystick.
// scene     3D presentation (Three.js layer). skin is a list; roster.js picks an index.
// ============================================================================================
WGN.colors={
  ui:{page:'#131b25',text:'#fff',button:'#ffd672',buttonInk:'#0e1721',secondary:'#34465b',secondaryInk:'#fff',
    shootOn:'#ffcf4d',shootGlow:'rgba(255,214,114,.38)',shootShadow:'rgba(255,190,60,.35)',shootOff:'#4c5767',shootOffInk:'#d6dde6',
    overlay:'rgba(9,14,21,.74)',panel:'#1c2633',panelShadow:'#0008',menuSub:'#b8c6d6',howText:'#e0e8f3',tip:'#e0e8f3',diag:'#7d8fa3',
    subtitle:'#9fb0c4',scoreBlue:'#7bafff',scoreRed:'#ff8d8d',courtBg:'#edbe83',knobShadow:'#0007'},
  team2d:{blue:'#2365dd',red:'#d63745'},
  court2d:{floor:'#e9bb88',grain:'#f9e0bd',lines:'#60412d',board:'#fdf2d7',rim:'#973520',shadow:'#0002',ball:'#f27c32',ballLine:'#552b1c',hudText:'#1c1d23'},
  cues:{open:'#1f9d55',covered:'#8a7462',contest:'#c8323c',lane:'#122238',clear:'#ffd672',controlRing:'#fff8c2',targetRing:'#142238',
    qOpen:'#1f9d55',qCont:'#c98a12',qCut:'#c8323c',cueStroke:'#fff8',check:'#fff6d8',checkInk:'#1c1d23',cut:'#ffe14d',cutInk:'#1c1d23'},
  meter:{frame:'#182331',track:'#3a4656',trackHard:'#5a2e35',green:'#79f397',tick:'#ffe9a8',marker:'#fff',labelStroke:'#182331'},
  stick:{ring:'rgba(255,248,194,.95)',fill:'rgba(255,248,194,.14)',knob:'#fff8c2',zone:'rgba(255,248,194,.10)',zoneText:'rgba(60,40,25,.55)'},
  scene:{asphalt:'#7f8a80',asphaltWarm:'#8a8a7c',speck:'#6c766c',patch:'#727d73',crack:'#4c544d',paint:'#8a6a5c',line:'#efe6cf',walk:'#a9a597',walkJoint:'#8d8a7d',grass:'#6f7f52',
    fence:'#9aa1a6',fenceWire:'rgba(210,215,220,.85)',post:'#5b6166',lamp:'#3d4247',blue:'#2f63d6',red:'#d23f35',sole:'#f2e9d8',sock:'#f3ecdc',
    skin:['#b07448','#7a4a2c'],hair:'#2a211d',num:'#f6efe0',eye:'#1d1715',nose:'#c25a35',rim:'#e0602a',net:'#f3efe6',board:'#f4f1ea',boardLine:'#cf5b33',pole:'#3b4148',
    ball:'#e8792f',seam:'#3a2216',halo:'#fff4d6',control:'#fff1a0',target:'#142238',shadow:'#22301f',light:'#ffcf98',sky:'#cdd6e3',ground:'#5f6a58'},
};
