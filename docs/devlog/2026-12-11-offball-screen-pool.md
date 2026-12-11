# 2026-12-11 · Off-ball screen: the first entry in an off-ball play pool

Base: `review/pass-default-and-closeouts` at `ebb9cd6116e5a9f7acdd5220608db27e4a0dae0f` (the private preview). It is active only in the stick-aim preview (`?passButtons=aim`) under the Space plan, and the flag is `defense.screenPlay`. The default game, the two-button comparison and Red's play selection are unchanged.

## Decision
I built `OFFBALL_POOL` in plan.js as a team-generic registry: each entry is named and has `eligible`, `plan`, `start`, `tick` and `target`, driven by a state holder `H`. Blue uses `g`, and Red can later use `g.rp`. The first entry is `screen`.

**When it runs**
- Once per possession (keyed by `g.turn`), as soon as an entry is eligible with a viable plan, one keyed `pool` draw picks between the screen (`scrWeight` 0.6) and no play (`scrNoneWeight` 0.4). The draw has its own stream, so Red's decision draws are untouched.
- It never re-rolls after a catch.
- It is ineligible while something more urgent is happening: before the mandatory first pass, while clearing, when the carrier is picked up, during a trap show or outlet, during a Space lift, under `scrMinClock`, or whenever the human doesn't control the ball.

**The play**
1. **Screener:** moves to a legal, reachable spot on the trailing defender's route, then plants for `scrPlantTime`.
2. **Cutter:** then curls to a reachable passing angle, either on the ring or at his own depth. The cut must lead away from his defender, the lane must be clear, and the cutter's own path must clear the screener.
3. **Back out to ordinary spacing** when:
   - a pass or shot is thrown, or the ball turns over;
   - either role becomes the ball handler;
   - an urgent action starts;
   - the screener can't plant within `scrSetTime`;
   - the cut is covered: his defender would reach his deny spot first. The screen's detour counts only while it's in his way.
4. **The human:** is never moved, passed for or switched.

**Routing:** only the trailing defender's own step is re-routed, and only when it would cross the planted screener.
- **Approaching:** a straight step toward the tangent point on a circle of radius `scrBody` (26 px).
- **At the body:** an arc whose chord is never longer than his step.
- **Unchanged:** his speed, ratings and contest are as before.
- **Already past the screen:** a defender whose path doesn't cross the screen takes the cut away normally.
- **Tail:** after the play, the same pair keeps that routing for `scrTail` (1 s), so they don't walk through each other while both reset.

There is no stun, teleport, global collision or switching.

## Measurements (real loop, seeded; the human holds the ball after the first pass)
- **Draw outcome over 24 games** (seeds 1–8 × three Red lineups): screen in 15, none in 9. Every screen ran set (about 1 s), then plant (0.3 s), then cut, and ended "done".
- **Matched separation at 1.9 s after the catch**, screen on vs off, same seed:
  - Balanced Red (seed 13): 50.5 → 70.5 px, lane 31.0 → 27.0 px (still clear; the clear threshold is 22 px).
  - No Threes Red (seed 2): 24.0 → 31.8 px, but the lane drops from 20.1 to 4.6 px. The defender's route around the screener carries him into the passing lane, so a pass at that moment is stolen, while the same pass without the screen is caught. The defense wins that one.
- **Routing:**
  - top speed during the play is exactly `denySpeed` (88 px/s);
  - closest to the screener during the play is 26.0 px (`scrBody`);
  - during the tail it's at least 19 px (`bodyRadius`, no overlap).
- **Clip:** `offball-screen-possession.mp4` (sent with the report, not committed). Real player-roles build in Chrome with `?passButtons=aim#test`, seed 13, Mixed, Balanced Red, a real pointer tap on Pass. The left side has the pool disabled.

  **Replay:**
  1. Seed `planRandom`, `redRandom` and `rebRandom` with LCG 48271 from `((7*1103515245+k*12345+13*977)%2147483647)||1` (k = 1, 2, 3), and `setDecSeed(13)`.
  2. Run `setGamePlan({offense:'space',defense:'balanced'}); applyLineups('mixed'); reset('game'); lineup(0)`.
  3. Step until `g.ready` reaches 0, tap Pass with a neutral stick, then step about 3 s.

## Tests
`tests/offball-screen.test.cjs`, 5 tests:
- **Normal:** set → plant → cut, a visible plant, a routed defender at bounded speed, around the screener and not through him (play and tail), and at least +15 px separation.
- **Defense beats it:** No Threes recovery and a stolen pass at the peak (caught without the screen).
- **Cancel:** a pass ends the play with no second attempt after the catch; a turnover clears it; a new possession can decide again.
- **Viable but "none":** frame-identical to the flag off.
- **Flag off and other modes:** no pool, no draw.

`npm test`: 209/209 (204 on the base, plus 5). The player-roles build passes.

## Caveats
- Only one possession shape was exercised. The Blue start is the same across Red lineups, so with a fixed seed the same screen recurs when it's picked. Variety comes from the draw and from live positions.
- With the screen on, the cutter's defender comes out of No Threes into the passing lane at the peak of the cut. A pass then is riskier than without the screen. That's honest coverage, not a guaranteed gain.
- Eligibility, the pool and the routing are Blue-only for now (`T===0` and `g.scr`). The entry itself is team-generic.
- Other players still pass through each other (no global collision, as asked).
- Planning uses a fixed detour allowance (`scrDetour`).
- No phone playtest.

## Release check: consecutive games
Independent QA found that opening possession zero in the next game could inherit the previous game's pool-decision marker. Fresh games now clear that marker and its debug state; catches still do not reroll the play. A two-game test reproduced the failure and now passes. The Pages playtest build opts into stick aim so the screen is reachable at the regular URL. The separate preview files are unchanged.
