# 2026-12-12 · One tagged off-ball screen for Space and Cut to the Rim, both teams

Branch `review/tagged-screen-play`, built on `0b6b9d7` (docs-only, from main `681f987`). Spec: `docs/superpowers/specs/2026-12-12-tagged-offball-screen-design.md`.

## What changed
**Registry.** `OFFBALL_POOL` still holds exactly one entry, `screen`, now with explicit frozen `tags: ['space','cut']`.
- `poolMatches(entry, tag)` checks the team's selected offense plan: Blue's `g.plan` or Red's hidden `g.redPlan`.
- A matching tag makes the screen eligible, never mandatory.
- The optional seeded `pool` draw (screen 0.6 / none 0.4) happens once per team and possession, keyed by `g.turn` on that team's state. It survives catches, and a fresh match resets it.
- No other random stream gets new draws.

**Reads.** Both are scored over legal, credible routes only (bounds, reach, spacing, the cutter's path clear of the screener and of his defender, a clear passing lane, his defender not there first).
- Space prefers a wing pop: the ring, or the cutter's own depth.
- Cut to the Rim prefers a tight curl `scrCurlR` (95 px) from the rim.
- The preference is a score bonus (`scrPrefBonus`) applied after legality, so live geometry still decides.
- If the read is covered (his defender gets there first, or a defender shuts the lane to the angle), the play takes one other credible angle (`alt`), otherwise it resets to ordinary spacing.

**Both teams.** One state machine runs on the ball team's holder: `g` for Blue, `g.rp` for Red.
- Red runs it from `redPlanTick`, and its movement goes through `redPlanOffTarget`.
- While a screen runs, neither team starts a Cut-plan move, Red's handler doesn't ask for an angle, and a Space lift or Cut move cancels the screen.
- The bounded defender routing follows the team with the ball. The human Blue defender is never routed, because the defender loop skips him.
- Red needs no extra logic to use the screen: its existing selector (`decBallCands`) offers the open cutter as an ordinary pass option and drops him when a defender is in the lane. There's no forced pass.
- Blue never passes, moves or switches for the human.

**Gates kept.** The aim preview plus `screenPlay`, check-pass-first, clear, pickup, trap and outlet, the Space lift, `scrMinClock`, the windup, possession and restart cleanup. No new UI, controls or visuals.

## Evidence (real loop, seeded)
**Blue, seed 13, Mixed, Balanced Red, real Pass tap** (`tagged-screen-space-vs-cut.mp4`, not committed). This is the actual `--playtest` player-roles build in Chrome.
- **Space:** a wing pop to (120, 268), ending "done". The defender was routed for 54 frames.
- **Cut to the Rim:** starts as a rim curl (test 8). Red covered it, so the cutter re-read to a pop at (115, 220), ending "done" with `alt: true` and the defender routed for 28 frames.

**Red** (Red AI against Blue AI defense; hidden plan forced with `setRedPlanOverride`): screens start in most seeds.
- **Seed 9, Mixed, Cut plan:** a rim curl reaches the cut at 2.92 s, and Red's own read offers the open cutter.
- **Seeds 2 and 3, Average:** a pop reaches the cut, with the same result.
- **Usually Red passes first:** in most of these possessions Red's own decisions pass the ball during the set phase, which correctly ends the screen.

**Replay** (Blue):
1. Load `dist/who-got-next-player-roles.html#test`, built with `--preset player-roles --playtest`.
2. Seed `planRandom`, `redRandom` and `rebRandom` with LCG 48271 from `((7*1103515245+k*12345+13*977)%2147483647)||1` (k = 1, 2, 3), and `setDecSeed(13)`.
3. Run `setGamePlan({offense:'space'|'cut',defense:'balanced'}); applyLineups('mixed'); reset('game'); lineup(0)`.
4. Step until `g.ready` is 0, tap Pass with a neutral stick, then step about 4 s.

## Tests
`tests/offball-screen.test.cjs`: 7 new cases, written first and failing, now green.
- one entry with both tags, ineligible for an unrelated tag or with plans off;
- a legal pop vs a legal curl;
- a covered read takes another angle, or resets cleanly when everything is covered;
- Red offers the open read and skips a denied one;
- Blue never auto-passes;
- no re-roll after a catch, and a fresh match draws again, for both teams;
- flag-off Red parity.

The six earlier screen tests still pass. `npm test`: 217/217 (210 on the base). `node tools/build.mjs --preset player-roles --playtest` builds (858.4 KB, SHA-256 `2526aefd…aa811`).

## Caveats
- The Pages workflow pins the SHA-256 of `site/index.html`. Any behavior change, this one included, needs that pin updated at release. I didn't touch it.
- Red usually passes during the set phase, so Red screens reach the cut in only a few possessions.
- Curls often get covered by the cushioned defense and fall back to a pop or a reset. That's honest coverage, not a guaranteed opening.
- The "every angle covered" test hand-places defenders to deny everything. The other cases run untouched.
- Only `space` and `cut` exist as offense plans, so "unrelated plan" is tested through the tag matcher and with plans off.
- No phone playtest.
