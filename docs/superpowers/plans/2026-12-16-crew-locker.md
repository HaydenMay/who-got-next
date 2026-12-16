# Crew Locker v1.4: implementation plan and verification (2026-12-16)

**Status:** Implemented for review on `review/circuit-locker`. Base: art main `f337b67`, merged with tested carry-your-crew `5b5355d` (merge commit `5809372`). Main, live Pages and the other branches are untouched. Design: `docs/superpowers/specs/2026-12-16-crew-locker-design.md`.

## Slices (test-first, in order)

1. **Integrate.** Merge `5b5355d` into `f337b67`. Both art passes and the carry-crew run are kept, and the full suite was green before any locker code went in.
2. **Match ledger** (`src/game/ledger.js`; one-line hooks in `flow.js`, `update.js`, `shot.js`, `ai.js`).
   - One ledger per match, kept off `g`, so game-state snapshots and parity tests are unchanged. Per-flight data lives in a WeakMap, not on the flight object.
   - Records: points per Blue player, Blue outside attempts, Blue live-ball turnovers, Red offensive rebounds, and Extra Pass makes.
   - Tests: `tests/match-ledger.test.cjs`. They cover near misses (3.1 s late, one pass, the mandatory check pass, a miss, a relay shooter), the reset on an offensive rebound, an interception, a stale flight from the previous match, and a new match getting a clean ledger.
3. **Catalog and rules** (`src/config/locker.js`, `src/core/locker.js`).
   - The 30 kits exactly as approved, with tunable thresholds.
   - Pure rule functions `matchUnlocks` and `runUnlocks`.
   - Tests: the exact catalog, every threshold edge (strict "above" vs "at least", tie priority, 85, 60, 3), and malformed evidence.
4. **Store and credits.** The locker store has a version, revision, owned kits, counters, a bounded list of credited keys and the equipped kit. Credits are idempotent by durable key, and failed writes go to an outbox. An unreadable store is set aside first, and a newer build's store is never written.
5. **Circuit hooks** (`src/ui/circuit.js`).
   - Each win writes its evidence into the run: the crew growth log entry gets `k, opp, boss, s, rec, ev`; a Classic run gets a `wl` win list in the checkpoint.
   - Credits are applied after the checkpoint holding that evidence succeeds, and only while this tab owns the save.
   - A resumed run reconciles. A loss credits earlier wins, then ends the run.
   - Full clear: rewards first (saved or queued), then the permanent clear, then the checkpoint is retired. If both writes fail, the clear waits and the result screen offers a retry.
6. **Look.**
   - `circuitKit()` feeds `bodyV2Palette` for the Blue side in Circuit runs only. The Red clash rule applies.
   - The portrait cache is keyed by palette.
   - `GL.kitPreview` renders one studio figure.
7. **Home Locker** (`src/ui/locker.js`, markup in `index.html`, styles in `src/styles.css`).
   - Swatch grid, 3D preview, requirement text, locked preview vs Equip, and an unlock line on the result screens.
   - Read-only `?showcase=1`.
8. **Docs.** This plan, the design file, and the roadmap status in `2026-12-14-rec-campaign-design.md`.

## Verification record

- `npm test`: **430 / 430** pass (411 before this work). New files: `tests/match-ledger.test.cjs` and `tests/locker.test.cjs`.
  - Persistence and reopen.
  - Loss semantics.
  - No duplicates under a repeated game-over callback, a mid-run reload, a stale tab's win, and a stale tab's loss.
  - Locker-only write failure (queued, drained later) and locker + outbox failure (clear waits, retry completes it once).
  - Malformed and future locker stores, and corrupted evidence in a saved run.
  - A Classic save written by main resumes and counts as a Circuit win only. Quick Game writes nothing.
  - The first full clear unlocks Night Shift and Founders in the same result, and the result line names them.
  - The final trio's ratings equal the saved pre-Deadbolt ratings.
  - The equipped kit persists, applies to Classic and carry-crew Circuit, and does not apply to Quick Game. An unearned kit can't be equipped.
  - The clash rule holds for all 31 kits.
  - The showcase never writes.
- **Mixed Bag and Two-Way are achievable** with the game's own offers, recruits and growth. Each is played start to finish through the real Circuit entry point in `tests/locker.test.cjs`, with seed `387276924` (Mixed Bag) and seed `1013904233` (Two-Way). Calibration sim over 400 seeds, with targeted picks and every game won:
  - Mixed Bag: 34.5%. The limit is All-Around availability: an All-Around is reachable at all in 35% of runs.
  - Two-Way at 60: 36.8%.
- **3D renders** (headless Chrome, SwiftShader, from the real build):
  - Locker at 390x844, 360x640, 320x568 and 844x390: no scrolling (`scrollHeight == clientHeight`). Swatches are 40 / 36 / 32 / 47 px.
  - The showcase leaves `localStorage` byte-identical after taps on Equip.
  - Real Circuit games at The Park, The Rec and The Underpass with Night Shift, Away Game, Shutout, Asphalt, Clean Glass, Late Pickup, Franchise and Box Out. Red switches to white for Night Shift and Away Game, and the teams read apart in all three venues.
  - The recruit screen with an unlock line adds no height. The line sits beside the map button.

## Not verified / known limits

- No real phone or touch hardware. All visuals come from headless Chrome with software WebGL.
- The feats that depend on live play (Share the Rock, Extra Pass, Clean Hands, Box Out, Inside Job, Clamps) are verified against scripted sim events and forced final scores. They have not been checked in a human playthrough.
- The 2D fallback renderer and `?body=legacy` keep the default team colors, and the HUD still says Blue/Red.
- Dark kits (Asphalt, Box Out, Franchise) on the dark Underpass floor read mainly by their trim and skin. They pass the Red-contrast rule, but they are the lowest-contrast case against the court.
- If the locker and its outbox both refuse writes at the moment a run is **lost**, the earlier wins' credits are lost with the run. A loss still ends the run, so it can't be replayed. Wins are normally credited as they happen, so this needs a storage failure for the whole run.
- `localStorage` has no cross-tab atomic write. Two tabs crediting in the same instant could, in principle, interleave. Ownership checks keep a stale tab from crediting at all.
- At 320x568 the existing recruit-compare screen can already exceed the screen height when the growth line wraps. That is pre-existing and not changed here. The unlock line adds no height.
