'use strict';
// Single global namespace for configuration data. Every file in src/config/ adds one section to it;
// src/config/resolve.js merges the active preset over these defaults, validates, and exposes the
// resolved globals (CFG, COLORS, LAYOUT, COURT, ROSTER) that the game reads.
const WGN={};
// A number with documentation: default, unit, safe min/max (validated), what it does.
WGN.n=(v,unit,min,max,doc)=>({v,unit,min,max,doc});
// Any other value (array/object): default, unit description, validator (returns an error string or ''), doc.
WGN.x=(v,unit,check,doc)=>({v,unit,check,doc});
