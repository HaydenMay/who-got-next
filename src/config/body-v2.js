'use strict';
// ============================================================================================
// SHARED PLAYER BODY v2: the default player model. ?body=legacy keeps the old box body (?body=v2 still accepted).
// One body mesh for all six players on the existing rig. Outfit colors are two data slots per team:
//   primary   = jersey + shorts fabric + shoe uppers      secondary = edging, side stripes, shoe panels + laces + number
// Skin and hair stay independent per player (roster skin / hair / look). No color is baked into the mesh data.
// ============================================================================================
WGN.bodyV2={
  teams:['blueWhite','burgundyGold'],                 // palette per team slot (0 = Blue side, 1 = Red side)
  palettes:{
    blueWhite:{primary:'#2f63d6',secondary:'#f3efe4'},
    burgundyGold:{primary:'#9e2a3f',secondary:'#efc05a'},
  },
  sock:'#f3ecdc', sole:'#f2e9d8',                     // neutral parts (not team colors)
  eye:'#1d1715', sclera:'#efe6da', skinShade:.88, mouthShade:.55, browShade:.62, baldBrow:'#2e211a',
  hairColors:{brown:'#2a211d', blond:'#d6ae58'},
  numberFont:'900 44px system-ui,Arial',
};
