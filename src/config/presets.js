'use strict';
// ============================================================================================
// PRESETS: named sets of overrides on top of the v0.17 defaults. A preset lists ONLY what it changes.
// Sections: match, shooting, movement, defense, rebounds, app (tuning groups), plus colors, layout, court, visuals, roster.
// Unknown names, wrong types and out-of-range values are rejected with a clear error (see resolve.js).
//
// Pick the active preset with ACTIVE below, or per page load with ?preset=name in the URL.
// Tests use the exact same mechanism: resolveConfig('v0.17', {shooting:{shotWinDeep:.06}}).
// ============================================================================================
WGN.presets={
  'v0.17':{},                                     // baseline: exact v0.17 behavior (locked by tests/parity.test.js)
  // Examples (not used by default):
  'tight-deep':{shooting:{shotWinDeep:.06}},                                   // smaller deep green (heave band starts from it)
  'high-contrast-meter':{colors:{meter:{track:'#000000',green:'#00ff66'}}},                    // theme-only change
};
WGN.ACTIVE='v0.17';
