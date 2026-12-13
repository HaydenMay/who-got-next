# 2026-12-13 · The Rec: first playable review candidate

Branch `review/rec-circuit`, based on origin/main `003c308`. Checklist: `docs/superpowers/plans/2026-12-13-rec-circuit-checklist.md`.

## What it does
- **Unlock.** A verified Park clear unlocks The Rec on this device only: three counted wins, each started from the Circuit pregame.
  - Saved as `localStorage['wgn-progress'] = {"v":1,"unlocked":["rec"]}`.
  - Reads are validated: a malformed save, another version or an unknown place all read as locked.
  - Writes are checked by reading back. On failure the clear screen says so honestly, and The Rec stays open only until the page is closed or reloaded.
  - There's no active-run save, no account and no currency.
  - A Park loss, an abandon, Quick Game or a Rec clear never unlocks anything. Night Court stays locked.
- **Rec run.** It reuses The Park's Circuit flow and screens, and always starts the original trio.
  - Three Rec trios: Downtown Cutters, Arc Spacers and The Wall (the last shown at the scout).
  - First to 7, win by 2; Blue starts; a loss ends the run; recruit or keep after wins 1 and 2.
  - One run at a time; leaving restores the quick-play roster.
  - A swap that would put a duplicate stable identity (`name`) on your team is refused.
- **Tendencies.** These are hidden, bounded multipliers (`CFG.recLeanMin` 0.25 to `recLeanMax` 4) on Red's existing hidden plan weights and on the shared tagged pool's screen and none weights, Red only.
  - The plays are the same legal reads with one draw per possession. Nothing is scripted or forced, and the plan is never shown.
  - Rec trio rating means (62.9, 63.1, 66.7) sit inside The Park's range (59.3 to 68.0).
- **Map.** The Rec's label comes from saved progress. One "Enter The Rec" button sits above "Enter The Park" and is shown only when unlocked; while a run is active, the other place's button is disabled. The art is unchanged, and the CSS is one rule block plus two media tweaks, all scoped to `#enterRec`.

## Evidence
**Tests.** `tests/rec-circuit.test.cjs` has 7 cases, written first and failing, now green:
- the unlock survives a reload and doesn't save a run;
- a loss, an abandon, Quick Game, bad saves or a Rec clear never unlock anything;
- a failed write is reported;
- the Rec run, its rules and recruiting;
- no roster leakage;
- no duplicate identity;
- tendencies are bounded and hidden, with no rating inflation.

The harness gained an opt-in `storage` option (a reload on the same device, or failing writes); the default behavior is unchanged. `npm test`: 234/234. The `--preset player-roles --playtest` build passes.

**Real browser** (Chrome, playtest build, 390×844 touch): fresh map shows Locked. A Park clear (rapid fixture through the real Play handler) gives `unlock: saved` and stores `{"v":1,"unlocked":["rec"]}`. After a reload: Available, Enter The Rec shown, no active run, Night Court locked. Tapping Enter The Rec opens The Rec's scout, then Start gives "THE REC · CIRCUIT · GAME 1 OF 3", Downtown Cutters and the original #5, #3 and #11. At 390×844, 320×538 and 844×390 the map has no scroll and the button is in view.

**Matched seeded game loop** (aim build, The Rec unlocked, the real Rec run advanced to each trio). Seeds 1–20: in each game, 4 Red possessions from a check, plus one scripted Blue drive and swing.

| Opponent | Hidden plan picks | Screens per Red possession | Passes per possession | Kick-outs | Threes / shots | No Threes defenders staying home (avg per frame) |
|---|---|---|---|---|---|---|
| Park: Rec Center (reference) | mostly Cut/No Threes | 0.65 | 2.39 | 5 | 1/108 | 1.39 |
| Downtown Cutters | Cut 20/20 | **0.91** | 3.24 | 17 | 17/80 | 0.90 |
| Arc Spacers | Space 20/20 | 0.51 | 2.55 | 27 | **28/83** | 1.04 |
| The Wall | No Threes 19/20 | **0.26** | 3.10 | 38 | 38/106 | **1.67** |

**Replay** (phone review):
1. Build `node tools/build.mjs --preset player-roles --playtest`.
2. Open `dist/who-got-next-player-roles.html`. Home → Circuit (the map shows The Rec Locked) → Enter The Park.
3. Win three games (or, in the console: `CIRCUIT.start('park')`, then finish three games with the test fixture). The clear screen reads "The Rec is unlocked on this device."
4. Reload → Circuit: The Rec Available → Enter The Rec → Start Circuit.

## Not verified
- Full hand-played Rec games on a phone, iPhone Safari, assistive technology.
- `localStorage` blocked in private modes (that's simulated in tests only).
- The Wall's "concede some inside help" shows indirectly, as more defenders staying home. My help-event measure saturated (every trio helped on every scripted drive).
- The screen and its pool only run in the aim build (`previewScreen`), as before.
- The Wall's offense also landed on Cut 20/20. Its offense lean is neutral, and Red's rating-based base weights decided that.

## Integration handoff (Codex navigation/postgame candidate)
- **API:**
  - `CIRCUIT.start(where='park'|'rec')` returns false when locked; `CIRCUIT.run.where`; `CIRCUIT.place(w)`; `CIRCUIT.final(w)`.
  - `PROGRESS.unlocked(id)` and `PROGRESS.unlock(id)`, the latter returning saved, failed or already.
  - `circuitUnlockNote()` gives the clear screen's line; `circuitTendency()` is read by plan.js.
  - `showScout(place)` opens the scout for a place.
- **DOM:**
  - `#mapRec` / `#mapRecState` (the label), `#enterRec` (new).
  - `#enterPark` may be disabled during a Rec run.
  - The map is synced by `syncMap()` in home.js whenever `showHomeMap('map')` runs.
- **Screens:** the clear screen adds the place name (Rec) and the unlock note. Pregame shows "THE REC · " plus the stage. Park text is unchanged.
- No Home, postgame or animation code was replaced.
