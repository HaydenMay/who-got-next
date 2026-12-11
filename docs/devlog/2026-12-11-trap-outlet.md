# 2026-12-11 · Trap outlet: a cut-off Blue rebounder gets one real angle

Base: origin/main `1f40765`. Flag: `rebounds.trapOutlet`. It is on in player-roles (the Pages build) and off in every other preset and in drills.

## Problem
After a Blue defensive board, the human rebounder still has to clear the arc. If Red cuts him off, he is "picked up: pass or shoot" and can't dribble any more. The existing outlet cut (`outletCut`) is planned once, at the moment of the board, and lasts about 1.5 s. When it is used up or never fired, no teammate moves to help. The default Space plan only lifts on drives, and Cut-plan shows are blocked while the ball is picked up. In those cases the rebounder has nothing safe: he throws a turnover or takes a forced shot.

## Repro (production loop, real input)
I ran the player-roles build with real Red possessions, a miss forced at release, real rebounds and a real Blue board. The human holds the fixed stick (real pointer events) until Red cuts him off.

**Sweep:**
- 8 lineup/turn setups (Mixed t0 rim and air, Shooters t0 rim and t1 air, Bigs t1 air, Average t0, Mixed t2, Stoppers t0)
- seeds 1 and 4
- 32 stick directions
- start delays of 0, 0.33 and 0.75 s

That gives 178 cut-offs.

**Reactive human:** the first frame any teammate's lane reaches `outletLaneMin` (24 px; steals happen at 15 px), select him and confirm 0.25 s later with real `pick()` taps.

**Baseline (origin/main):** 130 caught, 5 stolen, and **43 traps with no safe lane at all for 5 s**.

**Smallest case:** seed 1, Shooters, turn 0. The rebounder waits 0.75 s, then holds the stick toward d27/32 and is cut off at once. On origin/main no lane opens in 5 s.

## Approach
- **Trigger:** the human-controlled rebounder (from a Blue board) is picked up, no outlet cut is running, and no teammate has a safe lane, held for `trapRead` (0.15 s). The trigger needs a pickup, so ordinary dribbling can never set it off.
- **The show:** one AI teammate runs to the spot from the existing outlet look-ahead (`outletPlan`), with two trap-only rules:
  - every other Red where he stands now must also stay off the line, not just the cutter's guard;
  - the predicted window must be at least `trapMinWindow` (0.6 s, enough for a human read plus the throw).

  The show runs like an outlet cut (`outletSpeed`, `outletHold`). For its whole length the other teammate is held to normal spacing, with no game-plan moves.
- **Follow-up:** if the show ends with the trap still on, the game waits `trapCooldown` (0.5 s) and looks again, up to `trapMaxShows` (2) per pickup. There is no per-frame re-planning and no role switching while a show is running.
- **No spot = no move.** Covered lanes stay covered.
- **Unchanged:** the human is never moved, switched or passed for. Red gets no reaction delay and steals are not touched. Clear and check rules are the same.

**Why reuse the outlet look-ahead:**
- It already models the guard chasing at full deny speed, reachability and spacing, and it has been tested against real taps.
- A new geometry would be a second system to tune.
- A 0.3 s window (the outlet cut's) produced late, closing lanes. At 0.8 s almost nothing qualifies. 0.6 s gave the best split.

## Evidence
**Matched sweep:** same 178 cut-offs, trap off vs on, nothing else different.

| Outcome | Count |
|---|---|
| caught → caught | 130 |
| stolen → stolen | 5 |
| **trap → caught** | **28** |
| trap → still covered (no one moves) | 10 |
| trap → stolen | 5 |

The 5 new steals come from the reactive human throwing just as the guard recovers onto the first angle. The baseline's own 5 steals on non-trap plays fail the same way.

**Regression tests** (`tests/trap-outlet.test.cjs`, all through the real loop):
- before: no lane; after: one show with a reachable spot, the other mate spaced, no auto-pass, the human never moved, and the outlet caught;
- follow-up: a different angle after the cooldown, exactly 2 shows, a handful of state changes over 7 s;
- defense covers: a late throw is stolen, and a fully covered trap is identical to trap-off;
- dribbling without a pickup is frame-identical to trap-off;
- a possession change clears the state, and the next board starts fresh;
- off in baseline presets and drills.

**Matched game-only clip:** the smallest repro, origin/main vs candidate, rendered in Chrome from the real builds. It is not committed; replay steps are below.

## Replay (seeded, #test page hash)
1. Load `dist/who-got-next-player-roles.html#test`. With `#test` the sim is frozen and the page still draws.
2. Seed the draws: `planRandom`/`redRandom` = LCG 48271 seeded at `((7*1103515245+k*12345+977)%2147483647)||1` for k = 1, 2, and `setDecSeed(1)`.
3. Run `applyLineups('shooters'); reset('game'); rebRandom=()=>0.999; lineup(1); g.turn=0`, and wrap `aiRelease` so the shot misses off the rim.
4. Step `update(1/60)` until it's Blue ball (Red misses, Blue boards).
5. Wait 45 frames. Press the fixed stick at its base (70,520) and hold it toward 27/32 of a turn. Release on "CUT OFF".
6. **Before:** no teammate gets a lane in 5 s. **After:** #5 shows past the arc on the wing, and `pick(0)` twice, 0.25 s apart, is caught.

## Limits
- Only a rebounder that is cut off counts. A rebounder who keeps his dribble but is boxed in is left alone, on purpose: he can still create his own angle.
- Lane safety uses the same 24 px rule as the outlet cut. A human who reads slowly can still throw into a closing lane, and that's the intended risk.
- About a quarter of traps stay fully covered (10 of 43 here). Sound defense wins those.
- Sample: 8 lineup/turn setups × 2 seeds × 32 directions × 3 delays. Real human timing varies more than this.
- No visual cue for the show. Visuals were deliberately left alone.
