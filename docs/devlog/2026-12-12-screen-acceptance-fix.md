# 2026-12-12 · Shared screen: acceptance follow-up

Branch `review/tagged-screen-play` on `36f2287`. It answers `2026-12-12-tagged-screen-acceptance.md`.

## Diagnosis (Blue Mixed seed 13, Cut)
- **What rejected the curl:** at the end of the plant, the cutter's own defender didn't (0.47 s vs 0.66 s, with the screen in his way). The lane check did. Red #24, the ball handler's on-ball defender, sat 14 px from the line to the curl catch spot (147,140), under the 22 px clear threshold.
- **Real coverage:** placing the cutter on that spot at that moment and making the real pass got it stolen by #24 (13.5 px lane against a 15 px steal radius).
- **A prediction error, not bad timing:** the planner had judged that lane at 48 px while #24 was still closing out after the catch. He sets about 0.3 s later.
- **Why it can't be tuned away:** the on-ball defender stands 29 px toward the rim, so he covers about ±49° (±31° even at the bare steal radius). Every catch spot at the rim lies within about 30° of the handler's rim line from anywhere on the floor, and there's no lob. So a catch at the rim is never credible against a set on-ball defender. The old "plan curl, then pop" was the right outcome, reached late.
- **Two more self-defeating parts:** the scorer penalised a curl for its route length (about 0.85 points, more than the 0.5 preference), and the screen spot was fixed from where the trailing defender stood at decision time, though he drifts to his cushion spot during the 1.5 s set.

## Correction (screen-local, plan.js plus tunables)
1. **Curl route:** around the screen and down the lane to a waypoint `scrCurlR` from the rim, then out to a catch angle on the ring (`scrCurlReach` 260, `scrCurlTurn` -0.2, no U-turn). Both legs must clear the screener and the cutter's defender. The race and the lane are judged at the catch angle.
2. **Planning predicts the defenders:** the handler's own defender is judged where he'll be when the cut starts (toward his on-ball spot, at on-ball speed), and the cutter's defender at his cushion spot (`offBallSpot`). The live checks still use real positions.
3. **Scoring:** uses the straight distance to the catch angle, and `scrPrefBonus` goes from 0.5 to 1, so a legal preferred read wins.
4. **Cut timer:** scales with the route length.

**Unchanged:** the single tagged entry, the draw, priorities, flags and rules, defense, Red decisions (no AI change), controls, and the human (no auto-pass).

## Outcomes (real loop, seeded, real stick and Pass taps)
**Matched Blue, seed 2 Mixed, ball on the left wing** (first pass aimed left with the real stick, cue "Pass #3"), handler still:
- **Space:** pops toward (289,268). A real pass at the start of the cut is stolen; the lane opens about 0.75 s in.
- **Cut to the Rim:** #11 curls from the right wing through the lane (about 95 px from the rim at the waypoint (205,160)) out to (158,238), ending "done" as a curl. A real pass at +0, +15, +30, +45, +60 or +75 frames into the cut is caught every time.

**Defended fallback, ball on the right wing** (neutral first pass), handler still:
- **Cut to the Rim:** plans a curl, gets covered at the plant, and re-reads to a pop at (115,220). It never reaches the lane.
- **Seed 13 (the original repro):** now plans the pop straight away, because no rim catch is credible.

**Second genuine shape, ball on the right wing, handler drives left for 0.67 s then lets go:** the Cut curl completes down the lane to (251,238). A pass during the curl is caught at every timing from 0 to 70 frames into the cut. Under Space, the same input triggers Space's own drive lift, which has priority, so there's no screen.

**Red** (hidden plan forced, Red's own AI decides; Mixed, Average and Shooters, seeds 1–24, both plans):
- **Activity:** 96 screens; 18 reached the cut; Red threw to the cutter 14 times, all caught. The acceptance replay recorded 0.
- **The reads:** all 14 came from Red's existing stall or reset reads. The arrive-read hook I first tried changed nothing, so I removed it; there is no AI change.
- **Example of a real choice:** Average Cut seed 3, where Red chose `pass3` (147) over `pass5` (123).
- **Better choice wins:** with the handler's man moved off, Red's own values rank `shot` (172) above the cutter (33).

**Clip:** `screen-acceptance-matched.mp4` (sent with the report, not committed). The real `--playtest` build in Chrome, seed 2 Mixed, with real pointer events for the stick aim and the Pass tap. Panels: Space with the ball on the left, Cut with the ball on the left, Cut with the ball on the right.

**Replay:**
1. Load `dist/who-got-next-player-roles.html#test`, built with `--preset player-roles --playtest`.
2. Seed `planRandom`, `redRandom` and `rebRandom` with LCG 48271 from `((7*1103515245+k*12345+2*977)%2147483647)||1` (k = 1, 2, 3), and `setDecSeed(2)`.
3. Run `setGamePlan({offense:'space'|'cut',defense:'balanced'}); applyLineups('mixed'); reset('game'); lineup(0)`.
4. Step until `g.ready` is 0, hold the fixed stick left (or neutral), tap Pass, release, then step about 5.5 s.

## Tests
`tests/offball-screen.test.cjs`, 18 cases. New:
- the matched Space pop vs Cut curl, with the human's pass caught during the curl;
- the defended fallback;
- the drive shape completing a curl;
- seed 13: no rim catch is planned;
- Red's unforced pass chosen among options and caught;
- a better immediate choice outranking the cutter.

The old shared-read curl test was replaced by the matched one. `npm test` passes 222/222 (217 on the base). The `--playtest` player-roles build passes.

## Caveats
- **Narrow conditions:** curls open only when the ball is on the left wing or when the handler's drive pulls his defender. From the default right-wing start with the handler still, the on-ball defender takes away every lane entry. That's real defense, not a bug.
- **Red's passes come from a few possession shapes** that repeat across seeds; 4 of the 18 cuts got no pass.
- **No full-match frequency estimate,** and no phone playtest.
- **Release pin:** the Pages workflow's `site/index.html` SHA pin must be updated at release.
