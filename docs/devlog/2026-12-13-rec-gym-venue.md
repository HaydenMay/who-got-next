# 2026-12-13 · The Rec gym venue: compact-only review revision (render-only)

**Branch and base.** Local branch `review/rec-gym-compact`, on top of `5abc02f` (`review/rec-gym-venue`), which is based on `review/rec-circuit` `d38a2ae`. Not pushed, merged or published; `main` is untouched.

**Why this revision.** Hayden rejected the tall-wall experiment. This revision removes:
- the opt-in `?frame=tall` framing;
- the large wall reveal;
- all lettering;
- the ceiling line and painted wall band.

The camera, stage, UI and control geometry are the originals on every screen. `fit`/`toCss` in gl3d.js are byte-identical to `d38a2ae`, and `src/ui/hud.js` matches `d38a2ae` exactly.

## What remains (The Rec only, 3D only)

**Floor**
- Staggered maple strips with soft grain.
- Satin: a soft lengthwise band, a lift under the hoop, and a faint pad reflection past the baseline.
- A painted key and a darker out-of-bounds band.
- Lines drawn from `COURT.lines`, exactly like The Park.

**Hoop**
- A glass backboard with frame, shooter's square and bottom pad.
- Braced to the wall.
- The rim and net are shared with The Park, so the rim world point is unchanged.

**Wall**
- Navy wall pads with seams and a cap, plus the plain block wall behind them.
- Only the strip the original camera naturally sees.

**Lighting and colour**
- Neutral light from the same two lights, so the light count never changes.
- A Rec ball tone and blob-shadow tint.
- The court clock uses light ink over the pads (3D Rec only; the 2D fallback is unchanged).

**Venue source.** The venue is derived every frame from the run (`CIRCUIT.run.active && where==='rec'`). It is never stored and never read by the sim. `?venue=rec|park` forces a look for screenshots only.

**Tunables.** All values live in `src/config/venues.js`, which is outside `resolveConfig`, so the golden configs are unchanged.

## Evidence

Headless Chrome with SwiftShader WebGL, three.js r128 served locally, seeded `Math.random`, matched inputs.

**Geometry**
- Element rectangles (header, main, stage, court/GL canvases, Shoot, Pass, menu, Home/map/scout/pregame controls, carrier label) are identical to `d38a2ae` on six screens: home, map, Rec scout, Rec pregame, Rec game, Park game.
- Checked at 390×844 and 375×667.
- No screen scrolls (scrollHeight equals innerHeight; no horizontal overflow).

**Park**
- The Park game stage is pixel-identical except 29 of 1.18M pixels on the ball (its wall-clock spin).

**Rec gameplay**
- Sim state, `rimCss` and `feetCss` are identical to the base.
- Live touch works: double-tap pass, stick move, second pass, held and released shot.
- The venue is `rec` in play and `park` after Quit Run.
- Draw calls: 214 → 217.

**2D fallback.** With three.js blocked, a Rec run plays in 2D with no errors (checked on the previous revision; the 2D path is unchanged in this one).

**Tests and builds.** `npm test` 238/238. Default and player-roles playtest builds pass.

## Not verified

- Physical iPhone Safari.
- Real-GPU colour.
- Performance on device.
- Context-loss restore with the venue.

A full 3D gym revealed by a different ("2K-style") camera is a separate, unauthorized option and was not built.
