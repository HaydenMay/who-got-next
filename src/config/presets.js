'use strict';
// ============================================================================================
// PRESETS: named sets of overrides on top of the v0.17 defaults. A preset lists ONLY what it changes.
// Sections: match, shooting, movement, defense, rebounds, app (tuning groups), plus colors, layout, court, visuals, roster.
// Unknown names, wrong types and out-of-range values are rejected with a clear error (see resolve.js).
//
// Pick the active preset with ACTIVE below, or per page load with ?preset=name in the URL.
// Tests use the exact same mechanism: resolveConfig('v0.17', {shooting:{shotWinDeep:.06}}).
// ============================================================================================
// Quick Game appearance (render-only; v0.17 keeps the original looks). Both skin tones on each team and each of the six
// newer hairstyles once; hair style, hair color and skin tone are chosen independently, so no style is tied to a tone.
// hair indexes WGN.hairStyles: 6 sideSweep, 2 cornrows, 7 bun, 4 locs, 3 flatTop, 5 fauxHawk.
WGN.quickGameLooks={
  0:{hair:6,skin:1,look:'brown'},1:{hair:2,skin:0,look:'brown'},2:{hair:7,skin:1,look:'blond'},
  3:{hair:4,skin:0,look:'brown'},4:{hair:3,skin:1,look:'brown'},5:{hair:5,skin:0,look:'blond'},
};
WGN.presets={
  'v0.17':{},                                     // baseline: exact v0.17 behavior (locked by tests/parity.test.js)
  // Examples (not used by default):
  // Hayden's 3v3 possession rules (playtest Dec 2026): pass first after every check; only rim-hit defensive rebounds clear; airballs are rimless live balls.
  'possession-rules':{match:{passFirst:true},shooting:{airballs:true},rebounds:{rimClearOnly:true},roster:WGN.quickGameLooks},
  'tight-deep':{shooting:{shotWinDeep:.06}},                                   // smaller deep green (heave band starts from it)
  'high-contrast-meter':{colors:{meter:{track:'#000000',green:'#00ff66'}}},                    // theme-only change
};
// Player-roles playtest (experimental): possession rules (as ACTIVE) + ratings/roles on. Blue: Average / Shooter / Stopper; Red lineup set in the pause menu.
WGN.presets['player-roles']={match:{passFirst:true,winBy:2},shooting:{airballs:true,openJumperTrim:.15,deepContestFloor:.0087},rebounds:{rimClearOnly:true,outletCut:true,trapOutlet:true},defense:{redReads:true,redHelp:true,gamePlans:true,redReactTime:.25,redPlans:true,redDecide:true,offBallCushion:true},players:{playerRatings:true},movement:{stickMode:'fixed',stickAB:true},roster:WGN.quickGameLooks};
// player-roles with Red's decision selector (stalled-drive play + Cut plan; standard play only, drills unchanged). Kept as an alias.
WGN.presets['red-decide']=JSON.parse(JSON.stringify(WGN.presets['player-roles']));
// Mobile-input playtest: the possession rules (as ACTIVE) + the fixed bottom-left stick, with a Fixed/Floating A/B in the pause menu.
WGN.presets['mobile-input-playtest']={match:{passFirst:true},shooting:{airballs:true},rebounds:{rimClearOnly:true},movement:{stickMode:'fixed',stickAB:true},roster:WGN.quickGameLooks};
WGN.ACTIVE='possession-rules';   // Hayden's 3v3 possession rules on by default; ?preset=v0.17 = old rules (parity-locked)
