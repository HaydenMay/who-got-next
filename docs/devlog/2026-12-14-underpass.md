# The Underpass · December 14, 2026

Local review from `12e04d40d374897ad508ad6811c7c5f351c9b02c`. Home → Circuit → The Rec → win two distinct local games → beat The Board Room → Circuit map → Enter The Underpass. Two different local wins here reveal Deadbolt. The optional third flyer stays available. Losing the boss game ends the current attempt. Each new zone starts from the original trio.

The Rec unlock remains the only entry in the strict v1 list. The new gate lives at `wgn-underpass-v1` and requires an existing Rec unlock. Reloading remembers open venues only. The downloaded deployed HTML and the original playtest build matched byte for byte. In a single emulated browser origin, we loaded that build with Rec open, beat the Rec boss in the candidate, reloaded, lost in The Underpass, entered Rec in the older build, then entered The Underpass again in the candidate. Score fixtures accelerated game endings. Blocking the new write produced a session-only notice and left Rec open on reload.

## Rebuild the art

From the repository root with Node and Blender 4.3.2 on PATH, run

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/art/underpass.py -- /tmp/The-Underpass.blend
npm test
node tools/build.mjs --preset player-roles --playtest
```

The Python source reads court coordinates, builds 104 Blender objects with linked meshes, and writes `src/render/underpass-data.js`. Edit the generator for repeatable geometry changes. `src/render/underpass.js` draws the mural, fence and court finishes once on entry, using a dedicated seed. The browser renders the Blender paint triangles into the asphalt map. The Blender file in the review package includes those maps for Material Preview. To pack them on rebuild, append a directory containing `slab.png`, `wall.png` and `weave.png` after the output path. The engine recreates the finishes without those files.

The existing follow and warm-up cameras render the same scene and venue meshes. Only the stage actors and lights are temporary. The first beam carries the near-wall lights, and the raised rear beams leave the wing view open. The venue uses seven material batches and a 55,601-byte mesh export. A six-player frame reported 218 draw calls and 37,310 triangles including players and game objects. These counts do not predict phone frame rate.

Chromium with SwiftShader, touch emulation at 390×844 and 375×667. Checked the home map, flyer tear, local game, touch pass, retry, warm-up, boss game and venue switches. Both sizes kept the document within the viewport. No physical phone, device GPU profiling or full-length balance playthrough.
