# 2026-12-13 · Shared player body v2: first proof (opt-in review, render-only)

**Branch and base.** Local branch `review/body-v2-proof`, on top of `966ef62` (the approved compact Rec plus lane hashes). That chain is `966ef62` → `6917efc` → `5abc02f` → `d38a2ae` (`review/rec-circuit`). Not pushed, merged or published; `main` untouched. The venue/court files are unchanged.

**Opt-in.** Add `?body=v2` to the URL. Without it the build behaves exactly as `966ef62`.

## What it is

**One shared body.** The mesh is authored in `tools/art/wgn_body_v2.py` (Blender/Python, reproducible) and exported to `src/render/body-v2-data.js`:
- Int16 positions and Uint16 indices, base64-encoded, about 126 KB, including the three approved heads.
- Body: about 2.2k triangles. Heads: crop 1.9k, curls 5.4k, bald 1.5k.

**Same rig and animation.** `dressBodyV2` parents the parts to the existing `buildPlayer` groups: hips, spine, head and hairSocket, hip/knee/ankle, shoulder/elbow.
- Side parts are authored once and mirrored for the other side.
- The legacy box meshes are only hidden. Every group and the hand anchors stay, so all existing animation, ball contact, markers and diagnostics read the same transforms.
- There is no new skeleton and no gameplay change.

**Head.** The approved round prototype head, unchanged: crop, curls or bald.
- Style comes from roster `hair` (0 crop, 1 curls) or the `bald` look.
- Hair color comes from the look. Hair sits in the existing `hairSocket`.
- Skin is the roster skin, independent of the outfit.

**Palette.** `src/config/body-v2.js` holds two data slots per team: primary (jersey, shorts, shoe uppers) and secondary (edging, side stripes, shoe panels and laces, jersey number).
- Team 0 is blue/white; team 1 is burgundy/gold.
- Socks and soles are neutral.
- No color is baked into the mesh data or the runtime.

## Evidence

Headless Chrome with SwiftShader WebGL, three.js r128 served locally, seeded, matched inputs.

**Gameplay unchanged.** Sim state and the rim/feet screen positions are identical across `966ef62`, the default body and v2, at 390×844 and 375×667.
- Live touch works with v2: double-tap pass, stick move, second pass, held and released shot.
- No scroll at either size.

**Default unchanged vs `966ef62`.**
- UI geometry is identical on six screens: home, map, Rec scout, pregame, Rec game, Park game.
- Draw calls (217) and meshes (228) are the same.
- Pixel differences are only the clock-driven ball spin.

**Six instances.**
- All six share 34 geometries; the rig group transforms are identical; no legacy mesh is visible.
- Each team gets only its own palette: blue `#2f63d6`/`#f3efe4` and burgundy `#9e2a3f`/`#efc05a`.
- Two skins, three head variants (curls, crop, bald), and brown and blond hair are all covered.

**Cost.** Draw calls 217 → 231 with v2. The bundle grows from 1227 KB to 1356 KB (the data file).

**Tests.** `npm test` 242/242 (3 new body-v2 tests). Both builds pass.

## Not verified / known limits

- Physical iPhone Safari, real-GPU colour, and on-device frame time are untested.
- The rig is rigid groups, not a skinned armature. Joints are covered by overlapping caps (deltoid, elbow, knee), not true deformation.
- Pregame portraits recolour the jersey through the existing team-material swap only where the primary equals `C.blue`.
- At the 60° gameplay camera, v2 bodies read slimmer than the boxes, and burgundy is darker than the current red.

## Independent critique (one scoped subagent pass, visual only) and what changed

**Applied:**
- a thicker, shorter-reading neck with higher traps;
- shorts down to the knee pivot, with a narrower stripe;
- more thigh and calf mass;
- a tighter jersey hem (it flared like a bell from behind);
- a lighter, more saturated burgundy and gold, because the first burgundy blended into the maple in play.

**Still open (honest):**
- The overall read is still more "stylized mannequin" than the reference athlete: arms are close to tubes, and the rigid-group joints show as faceted kinks at deep bends.
- The jersey armhole edging is mostly hidden at the sides; edging reads at the neckline and straps.
- With 12 segments, the shorts side stripe reads as a broad pale panel from behind.
- At the 60-degree gameplay camera, v2 bodies are slimmer than the boxes.
