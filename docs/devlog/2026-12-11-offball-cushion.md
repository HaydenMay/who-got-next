# 2026-12-11 · Off-ball cushion for both teams' AI defenders

Base: origin/main `76d684b` (includes the Blue rebound trap outlet). Flag: `defense.offBallCushion`. It is on in player-roles (the Pages build) and off in every other preset.

## Problem
On the plain off-ball deny path, every AI defender of both colors stood a fixed `denyGap` (32 px) toward the rim from his man, wherever the ball was. Hayden saw this as hip-hugging: no cushion with the ball two passes away, and no difference between a man drifting at the wing and a man near the rim.

## Repro and measurement (real loop)
Measured on the production player-roles build, before vs after, with matched seeds and nothing else changed.

**Blue ball, vs AI Red defenders:**
- The human handler is driven by the fixed stick (real pointer events), changing direction every 40 frames.
- He swings the ball with real two-tap `pick()` passes every 100 frames.
- Setups: seeds 1–3 × Mixed, Shooters and Bigs × three game-plan combinations.

**Red ball, vs AI Blue defenders:**
- Red's own AI runs the offense against the same setups.
- The human's man-to-man body is excluded from the numbers.

**Metrics:**
- the off-ball gap to the man (all frames, and split by ball distance over/under 170 px);
- direction reversals per defender-minute, and rapid flip-flops (two reversals within 0.2 s);
- at each catch, `contestOf(catcher)` at the catch and 0.25 s and 0.5 s later.

| | Before | After |
|---|---|---|
| **AI Red defenders (Blue ball):** gap | 29.1 px | 34.2 px |
| ...gap with the ball far | 29.8 px | 35.1 px |
| ...gap with the ball near | 20.2 px | 21.5 px |
| Contest at catch / +0.25 s / +0.5 s | 0.72 / 0.85 / 0.85 | 0.53 / 0.83 / 0.85 |
| Steals (scripted passer) | 24 | 24 |
| Rapid flip-flops per min | 1.06 | 1.33 |
| **AI Blue defenders (Red ball):** gap | 41.8 px | 43.9 px |
| Contest at catch / +0.25 s / +0.5 s | 0.32 / 0.56 / 0.62 | 0.30 / 0.55 / 0.62 |
| Rapid flip-flops per min | 1.99 | 0.49 |

The scripted passer's 24 steals are always by the receiver's own man, and the count is the same before and after: that comes from the script's timing, not the cushion. Red's AI movement already drags Blue defenders off their spots, so the Blue gap changes less.

**Game plans (Red ball vs AI Blue defense):** 5 Red lineups × 4 Red turns × 3 seeds = 60 possessions per plan, each played to a shot.

| | Balanced before | Balanced after | No Threes before | No Threes after |
|---|---|---|---|---|
| Distinct possessions | 29 | 28 | 23 | 23 |
| Threes (open) | 14 (9) | 16 (11) | 3 (0) | 3 (0) |
| Open twos | 24 | 22 | 39 | 37 |
| Red points | 36 | 36 | 39 | 37 |

**Rebound trap outlet:** the same sweep as its devlog (8 setups × seeds 1 and 4 × 32 directions × 3 start delays), with the trap on in both builds.

| | Before | After |
|---|---|---|
| Cut-offs | 178 | 194 |
| Caught | 158 (89%) | 171 (88%) |
| Covered | 10 | 10 |
| Stolen | 10 (5.6%) | 13 (6.7%) |

## Approach
`offBallSpot(man)` is a pure function of the frame. It only replaces the plain deny target. Help, nail, No Threes stay-home, the Red reaction lag, on-ball defense and the human-controlled player are untouched.

**Gap:** `denyGap` plus `cushionPerPx` × (ball distance from his man − `cushionNear`), up to `cushionMax`. The gap points from the man toward the rim, leaning `cushionBallBias` toward the ball.

**Danger: the cushion shrinks back to `denyGap` when**
- his man is near the rim (`cushionDangerIn` to `cushionDangerOut`);
- his man is beyond the arc and inside his own shooting range (`aiShotRead`). This takes `cushionShooterCut` off and is blended over `cushionBlend` px, so there's no flicker at the arc;
- the ball is deeper than his man (`cushionInsideFade`). The defender denies the kick-out instead of sitting in its lane.

**Closing out:** everyone holds while a pass is in the air (unchanged). On the catch, the normal on-ball defense closes at `onBallSpeed`. There's no speed boost and no reading of the passer's selection.

## Why
- **Ball distance:** the sag grows as the ball gets farther from the man, the standard rule for how far a defender can give.
- **Danger cases:** without them the cushion handed out free cuts and spot-up threes.
- **Ball deeper than the man:** without this case, the rebound outlet dropped to 138 of 178 caught and 28 traps became covered. Defenders were parking in the outlet lanes.
- **Blending:** an on/off shooter cut tripled rapid flip-flops (to 3.5/min). Blending brought them back to 1.3.
- **No in-flight closeout:** I tried closing the defender to his man while the pass was in the air, but nothing moves during a pass in this game, so it never ran. I removed it.

## Tests
`tests/offball-cushion.test.cjs`:
- off in other presets, on in player-roles;
- hugging before vs real cushion after, on matched Blue possessions;
- mirrored geometry for both colors;
- danger tightening (near the rim, in-range shooter, ball deeper);
- a matched catch: more room at the catch, the same contest by 0.5 s, never faster than on-ball speed;
- the first live frame identical for the on-ball defender and the human;
- no added rapid flip-flops;
- No Threes stay-home gap unchanged.

**Existing tests adjusted:**
- `red-help`: the beaten defender is checked against his off-ball spot instead of within 45 px of his man.
- `red-twoplay` fixtures: the cushion is pinned off because they pin exact read times.
- `trap-outlet` follow-up: no longer requires that the second show be a different teammate. With the cushion, that fixture re-shows the same best spot 2.1 s later, still after the cooldown and still capped at two shows.

## Limits
- The scripted Blue handler isn't a real player. The steal count is a property of the script, and only matched before/after differences are meaningful.
- Balanced gives up slightly more threes here (+2 attempts, +2 open, same points) on about 28 distinct possessions. That's within noise but worth watching.
- No Threes is essentially unchanged. It still trades open twos for zero open threes, which is the existing plan tradeoff.
- The top-to-corner kick (help leaves the corner, closeout at `aiCloseoutSpeed`) is unchanged and was left alone on purpose. In a narrower sample (8 seeds × 4 lineups), the cushion changed Red's route into that play more often (2 → 5 open threes). That disappears in the wider sample.
- Trap-outlet steals rose from 5.6% to 6.7%. It's still useful and still not guaranteed.
- No UI, rules, character or human-control changes.
