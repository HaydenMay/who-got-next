# Shared screen: independent acceptance replay

Candidate `66cf72a`; current live baseline for this check `681f987`. The 217 tests passed and the aim build compiled. With screens disabled, 24 matched possessions (both teams, both plans, seeds 1–6) sampled every 20 frames had identical player positions, possession, carrier and pass state against the old main build.

## What the first live possession actually does

Engine-loop replays, Mixed lineup, seeds 1–36 for each team/plan (144 openings), 60 Hz, at most seven seconds or until the possession flips. Same RNG setup as the implementation devlog. Blue makes the real neutral check pass, then holds; Red uses its actual decisions, with the plan forced to isolate the comparison. The seeds vary draws, not Blue's starting geometry. This is not an estimate of full-match frequency.

| Offense | Started | Got to a moving pop | Got to a moving curl | Reached route target |
| --- | ---: | ---: | ---: | ---: |
| Blue Space | 21 | 21 | 0 | 21 |
| Blue Cut | 21 (all planned curls) | 21 | 0 | 21 (all pops) |
| Red Space | 21 | 4 | 0 | 4 |
| Red Cut | 21 (initial pop setup) | 0 | 4 | 2 (seeds 17, 34) |

Red did not throw to the screener's cutter while in the cut phase in these runs. Existing tests prove that an open cutter enters the list of pass options, not that the ball handler uses it in the game. The covered route should still be allowed to fail. The gap is a credible, repeatable example where the two plans produce different playable options and the AI sometimes converts a safe one.

## Next gameplay pass
- Reproduce Mixed seed 13 (Blue Cut picks curl, then pops before moving) and Red Cut seeds 17/34. Distinguish a lane genuinely taken away from route rejection caused by the setup losing its own timing or geometry. Add a second real possession shape rather than only varying seed.
- Keep one tagged play. Seek a Blue Cut possession that visibly gets down the lane while its matched Space version pops, plus a defended version that still falls back. If an adjustment is needed, keep it local to the screen's timing/reach/route prediction; don't weaken general defense.
- Prove Red can deliver an actual, legal pass to a cutter in an unforced replay, not merely offer the target. Preserve immediate clearly better passes and never force the screen pass or a wait through a trap or urgent clock.
- Add deterministic regression cases, run the whole suite, and capture the matched possessions or give exact replay instructions. Main and Pages stay as-is during this pass.
