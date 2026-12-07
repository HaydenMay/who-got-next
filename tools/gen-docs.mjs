// Generates docs/TUNING.md from the tuning schema (src/config/tuning.js): every knob, its unit, safe range, v0.17 default, and
// for shot windows the total in milliseconds. Run: npm run docs
import fs from 'node:fs';import path from 'node:path';import {ROOT,loadConfig} from './config-node.mjs';
const WGN=loadConfig(),c=WGN.resolveConfig('v0.17',null).CFG,ms=v=>Math.round(2*v*c.meterTime*1000)+' ms';
let md=`# Tuning reference (generated)\n\nGenerated from \`src/config/tuning.js\` by \`npm run docs\`. Do not edit by hand.\n\n`+
`Defaults are the **v0.17 baseline**. To change the game, add a preset in \`src/config/presets.js\` listing only what changes. `+
`Values outside the safe range, wrong types, unknown names and broken relationships are rejected when the game loads, in the build, and in the tests.\n\n`+
`**Units.** \`px\` = court units (court is 410 x 400, a player is ~19 units in radius). \`px/s\` = court units per second. \`css px\` = screen pixels. `+
`\`meter½\` = HALF-width of a green window as a fraction of the shot meter. **Total window ms = 2 x value x meterTime x 1000** (shown in the last column).\n`;
for(const [gname,group] of Object.entries(WGN.tuning)){md+=`\n## ${gname}\n\n| name | v0.17 | unit | safe range | what it does |\n|---|---|---|---|---|\n`;
  for(const [k,s] of Object.entries(group)){const v=JSON.stringify(s.v).replace(/\|/g,'\\|'),range=s.check?'validated':`${s.min} .. ${s.max}`;
    md+=`| \`${k}\` | ${v}${s.unit==='meter½'?` (${ms(s.v)} total)`:''} | ${s.unit} | ${range} | ${s.doc.replace(/\|/g,'\\|')} |\n`;}}
md+=`\n## Relationship rules\n\n`+WGN.tuningRules.map(([m])=>'- '+m).join('\n')+'\n';
md+=`\n## Roster ratings (reserved)\n\nEach player in \`src/config/roster.js\` has \`ratings: null\`. The slot accepts \`{${WGN.ratingKeys.join(', ')}}\` (0..100 each) and validates it, `+
`but **nothing in the sim reads it yet**: all players play identically. A test fails if \`src/game/\` starts reading ratings, so adding them is a deliberate, tested change.\n`;
fs.writeFileSync(path.join(ROOT,'docs/TUNING.md'),md);console.log('wrote docs/TUNING.md');
