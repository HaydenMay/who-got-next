# 2026-12-11 · Aim Pass nearest fallback + preview off-ball cushion

Base: `review/blue-pass-catch-ramp` at `ae508d0f6d66dd62764bfbb81fec4034e86611c2`. Both changes are active only in the private stick-aim mode (`?passButtons=aim`). The default game and the two-button comparison are unchanged.

## 1. Pass falls back to the nearest teammate
When the stick is neutral, or no eligible teammate is inside the 48° aim cone, the single Pass button now targets the nearest eligible teammate. Ties go to the lower roster slot.
- **Positive aim always wins**, even over a nearer teammate.
- **The jersey cue matches**, and the target still snapshots on button-down.
- **A tap is still required:** no auto-pass.
- **Unchanged:** flight, interception, defenders and the check/clear rules.

**Tests** (`pass-buttons-preview.test.cjs`):
- neutral → nearest, with a tie going to the lower slot;
- nobody in the cone → nearest;
- aiming at the farther man → the farther man;
- trapped with a neutral stick, or with nobody eligible in the cone → nearest eligible, with no movement;
- the snapshot is kept when a teammate moves nearer after the press;
- a stale `deadTurn` or turn never passes;
- the two-button and default modes are unchanged.

## 2. Off-ball crowding: repro and change
**Repro:** preview build, seeded, real frames, real Aim taps. Red's hidden defensive plan latched No Threes in 8 of the 9 sample games. No Threes holds Blue's perimeter shooters at `planNoThreeGap` = 16 px, and it does so through the whole wait before the mandatory first pass. Outside No Threes, the existing cushion cuts the room for an in-range shooter beyond the arc by 70%. While a pass is in flight everyone freezes (unchanged), and the gap at the catch equals the gap at the throw.

**Change (preview only):**
- **`previewDenyGap` 40:** the base off-ball gap, up from 32. It fades back to `denyGap` near the rim or when the ball is deeper than the man, so paint and help coverage stay.
- **`previewShooterCut` 0.35:** down from 0.7.
- **`previewNoThreeGap` 24:** down from 16. No Threes is still tighter than Balanced and still doesn't help.

On the catch, the normal on-ball defense closes at `onBallSpeed`. There's no teleport, no pre-read of input, and no change to on-ball speed, ratings, contest math or the human defender.

## Evidence
Receiver-to-defender distance in px, averaged over seeds 1–3 × Mixed, Shooters and Bigs × Balanced and No Threes. Each row reads: when the pass is thrown, at the catch, then 250 ms and 500 ms after. The open count is the game's own `aiShotRead().open`.

| Case | Before (throw / catch / 250 ms / 500 ms) | After (throw / catch / 250 ms / 500 ms) | Open at catch → by 250 ms |
|---|---|---|---|
| Blue first pass, check lineup (n=18) | 20.7 / 20.7 / 29.4 / 29.0 | 28.2 / 28.2 / 29.8 / 29.0 | 0/18 → 0/18 both |
| Blue live, weak-side receiver (n=18) | 29.5 / 29.5 / 29.0 / 29.0 | 35.2 / 35.2 / 29.6 / 29.0 | 2 → 0 before, 8 → 0 after |
| Red first pass vs Blue Balanced (n=9) | 44.4 / 44.4 / 24.3 / 24.2 | 52.0 / 52.0 / 26.6 / 26.1 | |
| Red first pass vs Blue No Threes (n=9) | 34.9 / 34.9 / 20.9 / 24.0 | 37.1 / 37.1 / 22.8 / 25.2 | |

- **Single seeded case** (seed 1, Mixed): with Balanced Red, the weak-side receiver goes from 43.2 to 55.1 px. In the No Threes cases (one possession that repeats across lineups and seeds) it goes from 27.8 to 32.7 px. All are back to 29 px by 500 ms.
- **No blanket offense buff.** Red against Blue's AI defense, 60 possessions per plan:
  - Balanced: open threes 11 → 5, Red points 36 → 25 (different routes).
  - No Threes: 0 open threes either way, open twos 37 → 36, points 37 → 36.

**Tests:** `tests/preview-cushion.test.cjs`, 5 tests:
- only the preview reads the new values;
- the Blue first pass from the check lineup;
- a Blue live weak-side receiver against both Balanced and No Threes Red;
- the Red ball, with the human defender never moved;
- paint and help coverage, plus No Threes staying tighter.

The catch ramp, held-stick handoff, trap outlet and Red tests all pass. `npm test` passes 204/204, and the player-roles build passes.

## Limits
- This is a small seeded sample. Red's plan latch skews toward No Threes in these seeds.
- A shot at the exact frame of the catch can see a window (8 of 18 weak-side catches), but a shot is held and released and there are no open looks by 250 ms.
- Red's offense goes down against the new Blue spacing in this sample. Worth watching in a playtest.
- No phone playtest yet.
